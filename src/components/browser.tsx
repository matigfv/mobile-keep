import { useCallback, useEffect, useState } from "react";
import { BackHandler, FlatList, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as Sharing from "expo-sharing";
import { useShareIntent } from "expo-share-intent";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Appbar, Banner, Button, FAB, List, Menu, Portal, Snackbar, Text } from "react-native-paper";

import {
  downloadFile,
  getTree,
  getWorkspaces,
  SessionExpiredError,
  uploadFile,
  type LocalFile,
  type Workspace,
} from "@/api/keep";
import type { Server } from "@/api/server";
import { findNode, formatSize, isFolder, sortNodes, type Node } from "@/api/tree";

type Props = { server: Server; onSignOut: () => void };

export function Browser({ server, onSignOut }: Props) {
  const { t } = useTranslation();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [workspaceId, setWorkspaceId] = useState<number | null>(null);
  const [tree, setTree] = useState<Node[]>([]);
  const [path, setPath] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();

  const openId = path.at(-1);
  const folder = openId ? findNode(tree, openId) : null;
  const nodes = sortNodes(folder ? (folder.children ?? []) : tree);
  const workspace = workspaces.find((w) => w.workspaceId === workspaceId);
  const shared: LocalFile[] = (hasShareIntent ? (shareIntent.files ?? []) : []).map((file) => ({
    uri: file.path.startsWith("/") ? `file://${file.path}` : file.path,
    name: file.fileName,
    mimeType: file.mimeType,
  }));

  const report = useCallback(
    (error: unknown, fallback: string) => {
      if (error instanceof SessionExpiredError) onSignOut();
      else setMessage(fallback);
    },
    [onSignOut],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const list = await getWorkspaces(server);
        const current =
          list.find((w) => w.workspaceId === selectedId) ?? list.find((w) => w.metadata.isDefault) ?? list[0];
        const nextTree = current ? await getTree(server, current.workspaceId) : [];
        if (!active) return;
        setWorkspaces(list);
        setWorkspaceId(current?.workspaceId ?? null);
        setTree(nextTree);
        setFailed(false);
      } catch (error) {
        if (!active) return;
        if (error instanceof SessionExpiredError) onSignOut();
        else setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [server, selectedId, version, onSignOut]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (path.length === 0) return false;
      setPath((current) => current.slice(0, -1));
      return true;
    });
    return () => subscription.remove();
  }, [path]);

  const reload = () => {
    setLoading(true);
    setVersion((current) => current + 1);
  };

  const upload = async (files: LocalFile[]) => {
    if (!workspaceId) return;
    setUploading(true);
    let current = "";
    try {
      for (const file of files) {
        current = file.name;
        await uploadFile(server, file, workspaceId, folder?.id ?? null);
      }
      setMessage(t("browser.uploaded"));
    } catch (error) {
      report(error, t("browser.uploadFailed", { name: current }));
    } finally {
      setUploading(false);
      reload();
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (!result.canceled) await upload(result.assets.map((a) => ({ uri: a.uri, name: a.name, mimeType: a.mimeType })));
  };

  const pickImage = async (source: "camera" | "gallery") => {
    if (source === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return;
    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({ quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images", "videos"], allowsMultipleSelection: true });
    if (result.canceled) return;
    await upload(
      result.assets.map((a) => ({
        uri: a.uri,
        name: a.fileName ?? a.uri.split("/").at(-1) ?? "photo.jpg",
        mimeType: a.mimeType,
      })),
    );
  };

  const open = async (node: Node) => {
    if (isFolder(node)) {
      setPath((current) => [...current, node.id]);
      return;
    }
    try {
      const file = await downloadFile(server, node);
      await Sharing.shareAsync(file.uri, { mimeType: node.metadata.contentType ?? undefined });
    } catch (error) {
      report(error, t("browser.openFailed"));
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header statusBarHeight={0}>
        {folder && (
          <Appbar.BackAction accessibilityLabel={t("browser.back")} onPress={() => setPath(path.slice(0, -1))} />
        )}
        <Appbar.Content title={folder?.name ?? workspace?.workspaceName ?? "Keep"} />
        <Menu
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          anchor={<Appbar.Action icon="dots-vertical" onPress={() => setMenuOpen(true)} />}
        >
          {workspaces.map((w) => (
            <Menu.Item
              key={w.workspaceId}
              leadingIcon={w.workspaceId === workspaceId ? "check" : "folder-account"}
              title={w.workspaceName}
              onPress={() => {
                setMenuOpen(false);
                setPath([]);
                setLoading(true);
                setSelectedId(w.workspaceId);
              }}
            />
          ))}
          <Menu.Item leadingIcon="logout" title={t("browser.logout")} onPress={onSignOut} />
        </Menu>
      </Appbar.Header>

      {shared.length > 0 && (
        <Banner
          visible
          actions={[
            { label: t("browser.cancel"), onPress: () => resetShareIntent() },
            {
              label: t("browser.uploadHere"),
              disabled: uploading || !workspaceId,
              onPress: () => void upload(shared).then(() => resetShareIntent()),
            },
          ]}
        >
          {t("browser.shared", { count: shared.length })}
        </Banner>
      )}

      {uploading && (
        <View style={{ flexDirection: "row", gap: 8, padding: 12 }}>
          <ActivityIndicator size="small" />
          <Text>{t("browser.uploading")}</Text>
        </View>
      )}

      {failed ? (
        <View style={{ padding: 24, gap: 12, alignItems: "center" }}>
          <Text>{t("browser.loadFailed")}</Text>
          <Button mode="contained" onPress={reload}>
            {t("browser.retry")}
          </Button>
        </View>
      ) : (
        <FlatList
          data={nodes}
          keyExtractor={(node) => node.id}
          refreshing={loading}
          onRefresh={reload}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            loading ? null : (
              <Text style={{ padding: 24, textAlign: "center" }}>
                {t(workspaces.length === 0 ? "browser.noWorkspace" : "browser.empty")}
              </Text>
            )
          }
          renderItem={({ item }) => (
            <List.Item
              title={item.name}
              titleNumberOfLines={2}
              description={isFolder(item) ? undefined : formatSize(item.metadata.size)}
              left={(props) => <List.Icon {...props} icon={isFolder(item) ? "folder" : "file-outline"} />}
              onPress={() => void open(item)}
            />
          )}
        />
      )}

      {workspaceId !== null && (
        <Portal>
          <FAB.Group
            visible
            open={addOpen}
            icon={addOpen ? "close" : "plus"}
            accessibilityLabel={t("browser.upload")}
            onStateChange={({ open: next }) => setAddOpen(next)}
            actions={[
              { icon: "file-upload-outline", label: t("browser.file"), onPress: () => void pickDocument() },
              { icon: "image-outline", label: t("browser.gallery"), onPress: () => void pickImage("gallery") },
              { icon: "camera-outline", label: t("browser.camera"), onPress: () => void pickImage("camera") },
            ]}
          />
        </Portal>
      )}

      <Snackbar visible={message !== ""} onDismiss={() => setMessage("")} duration={4000}>
        {message}
      </Snackbar>
    </View>
  );
}
