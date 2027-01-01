import { useEffect, useRef, useState } from "react";
import { AppState, BackHandler, FlatList, Linking, Platform, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useShareIntent } from "expo-share-intent";
import { useTranslation } from "react-i18next";
import {
  Banner,
  BottomNavigation,
  Dialog,
  FAB,
  Icon,
  Menu,
  Portal,
  ProgressBar,
  Searchbar,
  Snackbar,
  Text,
  useTheme,
} from "react-native-paper";

import { errorKey, SessionExpiredError } from "@/api/errors";
import { createFolder, deleteNode, renameNode, restoreNode, setFavorite, shareFolder, unshareFolder, type LocalFile } from "@/api/keep";
import { loadPreferences, savePreferences } from "@/api/preferences";
import { userName } from "@/api/session";
import type { Server } from "@/api/server";
import { backupStatus, runBackup, subscribeBackup } from "@/backup/run";
import { findNode, isFolder, pathTo, sortNodes, type Node, type SortOrder } from "@/api/tree";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ImageViewer } from "@/components/image-viewer";
import { ItemActions } from "@/components/item-actions";
import { NameDialog } from "@/components/name-dialog";
import { NodeRow } from "@/components/node-row";
import { PressableScale } from "@/components/pressable-scale";
import { openLocalFile, shareLocalFile } from "@/components/open-file";
import { Avatar, HeaderButton, ScreenHeader } from "@/components/screen-header";
import { SettingsScreen } from "@/components/settings-screen";
import { SidePanel } from "@/components/side-panel";
import { SkeletonList } from "@/components/skeleton-list";
import { SquishButton as Button } from "@/components/squish-button";
import { useBackup } from "@/components/use-backup";
import { useListing, type Section } from "@/components/use-listing";
import { useSearch } from "@/components/use-search";
import { useTransfers } from "@/components/use-transfers";
import { dialogShape } from "@/theme";

type Props = { server: Server; onSignOut: () => void };

type Row = { node: Node; subtitle?: string };

type Preview = { uri: string; name: string; mimeType: string | null };

type Notice = { text: string; action?: { label: string; onPress: () => void } };

type Naming = { node: Node | null };

const BAR_HEIGHT = 80;

const SECTIONS = [
  { key: "files", icon: "folder" },
  { key: "recent", icon: "clock-outline" },
  { key: "favorites", icon: "star" },
] as const;

export function Browser({ server, onSignOut }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [section, setSection] = useState<Section>("files");
  const [path, setPath] = useState<string[]>([]);
  const [query, setQuery] = useState<string | null>(null);
  const [sort, setSort] = useState<SortOrder>("name");
  const [selected, setSelected] = useState<Node | null>(null);
  const [naming, setNaming] = useState<Naming | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [menu, setMenu] = useState<"add" | "sort" | null>(null);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [draggingPanel, setDraggingPanel] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fabHiddenAt, setFabHiddenAt] = useState<string | null>(null);
  const scrollOffset = useRef(0);
  const [backupOpen, setBackupOpen] = useState(false);
  const backup = useBackup(server.url);
  const backupNotice = !backup.config?.enabled
    ? null
    : backup.status.running
      ? t("backup.bannerRunning", { done: backup.status.done, total: backup.status.total })
      : backup.status.waiting
        ? t("backup.waiting")
        : backup.summary?.failed
          ? t("backup.bannerFailed")
          : backup.summary?.rejected.length
            ? t("backup.bannerRejected", { count: backup.summary.rejected.length })
            : null;
  const [name, setName] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();
  const listing = useListing(server, section, onSignOut);
  const search = useSearch(server, listing.workspaceId, query ?? "", onSignOut);
  const { tree, workspaces, workspaceId } = listing;

  const searching = query !== null && query.trim() !== "";
  const openId = path.at(-1);
  const folder = openId ? findNode(tree, openId) : null;
  const shownWorkspaces = workspaces.map((w) =>
    w.workspaceName === "DEFAULT" ? { ...w, workspaceName: t("panel.defaultWorkspace") } : w,
  );
  const workspace = shownWorkspaces.find((w) => w.workspaceId === workspaceId);
  const busy = searching ? search.searching : listing.loading;
  const listKey = `${section}/${openId ?? ""}`;
  const failure = searching ? search.error : listing.error;

  const rows: Row[] = searching
    ? search.results.flatMap((result) => {
        const node = findNode(tree, result.id);
        return node ? [{ node, subtitle: result.path.join(" / ") || undefined }] : [];
      })
    : folder
      ? sortNodes(folder.children ?? [], sort).map((node) => ({ node }))
      : section === "files"
        ? sortNodes(tree, sort).map((node) => ({ node }))
        : listing.extraNodes.map((node) => ({ node: findNode(tree, node.id) ?? node }));

  const shared: LocalFile[] = (hasShareIntent ? (shareIntent.files ?? []) : []).map((file) => ({
    uri: file.path.startsWith("/") ? `file://${file.path}` : file.path,
    name: file.fileName,
    mimeType: file.mimeType,
  }));

  const folderName = folder?.name ?? workspace?.workspaceName ?? "Keep";
  const stale = failure !== null && rows.length > 0;

  useEffect(() => {
    void loadPreferences().then((preferences) => preferences.sort && setSort(preferences.sort));
  }, []);

  useEffect(() => {
    void userName().then(setName);
  }, []);

  const today = new Date().toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" });
  const greeting = name ? t("browser.greeting", { name: name.split(" ")[0] }) : "Keep";

  const emptyMessage = () => {
    if (workspaces.length === 0) return "browser.noWorkspace";
    if (searching) return "browser.noResults";
    if (!folder && section === "recent") return "browser.noRecent";
    if (!folder && section === "favorites") return "browser.noFavorites";
    return "browser.empty";
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (backupOpen) setBackupOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (panelOpen) setPanelOpen(false);
      else if (query !== null) setQuery(null);
      else if (path.length > 0) setPath((current) => current.slice(0, -1));
      else if (section !== "files") setSection("files");
      else return false;
      return true;
    });
    return () => subscription.remove();
  }, [backupOpen, settingsOpen, panelOpen, path, query, section]);

  const { reload } = listing;

  useEffect(() => {
    const sync = () => void runBackup().catch(() => {});
    sync();
    const subscription = AppState.addEventListener("change", (state) => state === "active" && sync());
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let wasRunning = backupStatus().running;
    return subscribeBackup(() => {
      const { running, done } = backupStatus();
      if (wasRunning && !running && done > 0) reload();
      wasRunning = running;
    });
  }, [reload]);

  const report = (error: unknown, fallback?: string) => {
    if (error instanceof SessionExpiredError) onSignOut();
    else setNotice({ text: fallback ? `${fallback}. ${t(errorKey(error))}` : t(errorKey(error)) });
  };

  const transfers = useTransfers(
    server,
    (destination) => setNotice({ text: t("browser.uploadedTo", { folder: destination }) }),
    (error, name) => report(error, t("browser.uploadFailed", { name })),
    (error) => report(error, t("browser.openFailed")),
    listing.reload,
  );
  const { upload, openingId, failed: failedUpload } = transfers;

  const send = async (files: LocalFile[]) => {
    if (!workspaceId) return;
    await transfers.send(files, { workspaceId, folderId: folder?.id ?? null, folder: folderName });
  };

  const change = async (run: () => Promise<unknown>, done?: Notice) => {
    setSelected(null);
    setNaming(null);
    try {
      await run();
      if (done) setNotice(done);
    } catch (error) {
      report(error);
    } finally {
      listing.reload();
    }
  };

  const remove = (node: Node) =>
    change(() => deleteNode(server, node.id), {
      text: t("browser.deleted", { name: node.name }),
      action: { label: t("browser.undo"), onPress: () => void change(() => restoreNode(server, node.id)) },
    });

  const saveName = (name: string) => {
    const node = naming?.node;
    if (node) void change(() => renameNode(server, node.id, name));
    else if (workspaceId) void change(() => createFolder(server, workspaceId, folder?.id ?? null, name));
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (!result.canceled) await send(result.assets.map((a) => ({ uri: a.uri, name: a.name, mimeType: a.mimeType })));
  };

  const pickImage = async (source: "camera" | "gallery") => {
    if (source === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return;
    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({ quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images", "videos"], allowsMultipleSelection: true });
    if (result.canceled) return;
    await send(
      result.assets.map((a) => ({
        uri: a.uri,
        name: a.fileName ?? a.uri.split("/").at(-1) ?? "photo.jpg",
        mimeType: a.mimeType,
      })),
    );
  };

  const addActions = [
    { icon: "file-upload-outline", label: t("browser.file"), onPress: () => void pickDocument() },
    { icon: "image-outline", label: t("browser.gallery"), onPress: () => void pickImage("gallery") },
    { icon: "camera-outline", label: t("browser.camera"), onPress: () => void pickImage("camera") },
    { icon: "folder-plus-outline", label: t("browser.newFolder"), onPress: () => setNaming({ node: null }) },
  ];

  const open = (node: Node) => {
    if (isFolder(node)) {
      setPath(pathTo(tree, node.id));
      setQuery(null);
      return;
    }
    const mimeType = node.metadata.contentType;
    void transfers.download(node, (uri) =>
      mimeType?.startsWith("image/") ? setPreview({ uri, name: node.name, mimeType }) : openLocalFile(uri, mimeType),
    );
  };

  return (
    <SidePanel
      visible={panelOpen}
      onOpen={() => setPanelOpen(true)}
      onDrag={setDraggingPanel}
      name={name}
      host={server.url.replace(/^https?:\/\//, "")}
      workspaces={shownWorkspaces}
      workspaceId={workspaceId}
      onClose={() => setPanelOpen(false)}
      onSelectWorkspace={(id) => {
        setPanelOpen(false);
        setPath([]);
        listing.selectWorkspace(id);
      }}
      onSettings={() => {
        setPanelOpen(false);
        setSettingsOpen(true);
      }}
      onSignOut={() => {
        setPanelOpen(false);
        setConfirmingSignOut(true);
      }}
    >
      {query !== null ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}>
          <HeaderButton icon="arrow-back" label={t("browser.closeSearch")} onPress={() => setQuery(null)} />
          <Searchbar
            autoFocus
            placeholder={t("browser.search")}
            value={query}
            onChangeText={setQuery}
            style={{ flex: 1 }}
          />
        </View>
      ) : (
        <Animated.View entering={FadeInDown.duration(400)}>
          <ScreenHeader
            title={folder?.name ?? greeting}
            subtitle={folder ? undefined : today.charAt(0).toUpperCase() + today.slice(1)}
            leading={
              folder ? (
                <HeaderButton icon="arrow-back" label={t("browser.back")} onPress={() => setPath(path.slice(0, -1))} />
              ) : (
                <PressableScale accessibilityLabel={t("panel.open")} onPress={() => setPanelOpen(true)}>
                  <Avatar name={name || "Keep"} />
                </PressableScale>
              )
            }
          >
            <HeaderButton icon="search-outline" label={t("browser.search")} onPress={() => setQuery("")} />
            <HeaderButton icon="settings-outline" label={t("settings.title")} onPress={() => setSettingsOpen(true)} />
            {Platform.OS === "ios" && (
              <Menu
                visible={menu === "add"}
                onDismiss={() => setMenu(null)}
                anchor={<HeaderButton icon="add" label={t("browser.upload")} onPress={() => setMenu("add")} />}
              >
                {addActions.map((action) => (
                  <Menu.Item
                    key={action.icon}
                    leadingIcon={action.icon}
                    title={action.label}
                    onPress={() => {
                      setMenu(null);
                      action.onPress();
                    }}
                  />
                ))}
              </Menu>
            )}
          </ScreenHeader>
        </Animated.View>
      )}

      {query === null && folder && (
        <Breadcrumbs
          root={workspace?.workspaceName ?? "Keep"}
          names={path.map((id) => findNode(tree, id)?.name ?? "")}
          onJump={(depth) => setPath(path.slice(0, depth))}
        />
      )}

      {backupNotice && query === null && (
        <PressableScale
          subtle
          onPress={() => {
            setSettingsOpen(true);
            setBackupOpen(true);
          }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginHorizontal: 16,
            marginBottom: 8,
            padding: 12,
            borderRadius: 14,
            backgroundColor: theme.colors.surfaceVariant,
          }}
        >
          <Icon source="cloud-upload-outline" size={20} />
          <Text style={{ flex: 1 }}>{backupNotice}</Text>
          <Icon source="chevron-right" size={20} />
        </PressableScale>
      )}

      {query === null && rows.length > 1 && (
        <View style={{ alignItems: "flex-end", paddingHorizontal: 8 }}>
          <Menu
            visible={menu === "sort"}
            onDismiss={() => setMenu(null)}
            anchor={
              <Button icon="swap-vertical" compact onPress={() => setMenu("sort")}>
                {t(`browser.sortBy.${sort}`)}
              </Button>
            }
          >
            {(["name", "date", "size"] as const).map((order) => (
              <Menu.Item
                key={order}
                leadingIcon={sort === order ? "check" : undefined}
                title={t(`browser.sortBy.${order}`)}
                onPress={() => {
                  setMenu(null);
                  setSort(order);
                  void savePreferences({ sort: order });
                }}
              />
            ))}
          </Menu>
        </View>
      )}

      {shared.length > 0 && (
        <Banner
          visible
          actions={[
            { label: t("browser.cancel"), onPress: () => resetShareIntent() },
            {
              label: t("browser.uploadHere"),
              disabled: upload !== null || !workspaceId,
              onPress: () => void send(shared).then(() => resetShareIntent()),
            },
          ]}
        >
          {t("browser.shared", { count: shared.length, folder: folderName })}
        </Banner>
      )}

      {upload && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 8, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text numberOfLines={2} style={{ flex: 1 }}>
              {t("browser.uploadingFile", upload)}
            </Text>
            <Button compact onPress={transfers.cancelUpload}>
              {t("browser.cancel")}
            </Button>
          </View>
          <ProgressBar progress={(upload.current - 1 + upload.fraction) / upload.total} />
        </View>
      )}

      {failedUpload && (
        <Banner
          visible
          icon="upload-off"
          actions={[
            { label: t("browser.discard"), onPress: transfers.dismissFailed },
            { label: t("browser.retry"), onPress: () => transfers.retry() },
          ]}
        >
          {t("browser.pending", { count: failedUpload.files.length, folder: failedUpload.destination.folder })}
        </Banner>
      )}

      {stale && (
        <Banner visible icon="cloud-alert" actions={[{ label: t("browser.retry"), onPress: listing.reload }]}>
          {t(failure)}
        </Banner>
      )}

      {failure && !stale ? (
        <View style={{ padding: 24, gap: 12, alignItems: "center" }}>
          <Icon source="cloud-alert" size={48} color={theme.colors.error} />
          <Text style={{ textAlign: "center" }}>{t(failure)}</Text>
          <Button mode="contained" onPress={listing.reload}>
            {t("browser.retry")}
          </Button>
        </View>
      ) : busy && rows.length === 0 ? (
        <SkeletonList label={t("browser.loading")} />
      ) : (
        <FlatList
          data={rows}
          onScroll={({ nativeEvent }) => {
            const offset = nativeEvent.contentOffset.y;
            const moved = offset - scrollOffset.current;
            scrollOffset.current = offset;
            if (moved > 8 && offset > 40) setFabHiddenAt(listKey);
            else if (moved < -8) setFabHiddenAt(null);
          }}
          keyExtractor={(row) => row.node.id}
          refreshing={busy}
          onRefresh={listing.reload}
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            busy ? null : (
              <View style={{ padding: 32, gap: 12, alignItems: "center" }}>
                <Icon source="folder-open-outline" size={64} color={theme.colors.outline} />
                <Text style={{ textAlign: "center" }}>{t(emptyMessage())}</Text>
                {workspaces.length === 0 && (
                  <Button mode="contained" icon="open-in-new" onPress={() => void Linking.openURL(server.url)}>
                    {t("browser.openWeb")}
                  </Button>
                )}
                {!searching && section === "files" && workspaceId !== null && (
                  <Button mode="contained-tonal" icon="upload" onPress={() => void pickDocument()}>
                    {t("browser.upload")}
                  </Button>
                )}
              </View>
            )
          }
          renderItem={({ item, index }) => (
            <NodeRow
              index={index}
              onRename={() => setNaming({ node: item.node })}
              onDelete={() => void remove(item.node)}
              server={server}
              node={item.node}
              subtitle={item.subtitle}
              busy={openingId === item.node.id}
              onPress={() => open(item.node)}
              onMore={() => setSelected(item.node)}
              onCancel={transfers.cancelDownload}
            />
          )}
        />
      )}

      {query === null && (
        <BottomNavigation.Bar
          navigationState={{
            index: SECTIONS.findIndex((item) => item.key === section),
            routes: SECTIONS.map((item) => ({ key: item.key, focusedIcon: item.icon, title: t(`browser.${item.key}`) })),
          }}
          safeAreaInsets={{ bottom: 0 }}
          style={{ backgroundColor: theme.colors.background }}
          activeColor={theme.colors.onSurface}
          inactiveColor={theme.colors.onSurfaceVariant}
          onTabPress={({ route }) => {
            setPath([]);
            setSection(route.key as Section);
          }}
        />
      )}

      {Platform.OS !== "ios" && workspaceId !== null && query === null && !panelOpen && !draggingPanel && !settingsOpen && (
        <Portal>
          <FAB.Group
            visible={fabHiddenAt !== listKey}
            open={addOpen}
            icon={addOpen ? "close" : "plus"}
            accessibilityLabel={t("browser.upload")}
            onStateChange={({ open: next }) => setAddOpen(next)}
            actions={addActions}
            style={{ paddingBottom: BAR_HEIGHT + insets.bottom }}
          />
        </Portal>
      )}

      {settingsOpen && (
        <SettingsScreen
          server={server}
          backupOpen={backupOpen}
          onBackupOpen={setBackupOpen}
          name={name}
          host={server.url.replace(/^https?:\/\//, "")}
          workspaces={shownWorkspaces}
          workspaceId={workspaceId}
          onSelectWorkspace={(id) => {
            setPath([]);
            listing.selectWorkspace(id);
          }}
          onSignOut={() => {
            setSettingsOpen(false);
            setConfirmingSignOut(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <ImageViewer
        image={preview}
        onClose={() => setPreview(null)}
        onShare={() => preview && void shareLocalFile(preview.uri, preview.mimeType)}
      />

      <Portal>
        <Dialog style={dialogShape} visible={confirmingSignOut} onDismiss={() => setConfirmingSignOut(false)}>
          <Dialog.Title>{t("browser.logoutTitle")}</Dialog.Title>
          <Dialog.Content>
            <Text>{t("browser.logoutBody")}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmingSignOut(false)}>{t("browser.cancel")}</Button>
            <Button onPress={onSignOut}>{t("browser.logout")}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {selected && (
        <ItemActions
          node={selected}
          onDismiss={() => setSelected(null)}
          onShare={() => {
            setSelected(null);
            void transfers.download(selected, (uri) => shareLocalFile(uri, selected.metadata.contentType));
          }}
          onFavorite={() => void change(() => setFavorite(server, selected.id, !selected.metadata.favorite))}
          onRename={() => {
            setSelected(null);
            setNaming({ node: selected });
          }}
          onDelete={() => void remove(selected)}
          server={server}
          workspaceId={workspaceId}
          onConnect={(connection, permission) =>
            workspaceId &&
            void change(() => shareFolder(server, workspaceId, connection.id, selected.id, permission), {
              text: t("browser.shared", { name: connection.name }),
            })
          }
          onDisconnect={(connection) =>
            workspaceId &&
            void change(() => unshareFolder(server, workspaceId, connection.id, selected.id), {
              text: t("browser.unshared", { name: connection.name }),
            })
          }
        />
      )}

      {naming && (
        <NameDialog
          title={t(naming.node ? "browser.rename" : "browser.newFolder")}
          initial={naming.node?.name ?? ""}
          onCancel={() => setNaming(null)}
          onSubmit={saveName}
        />
      )}

      <Snackbar
        visible={notice !== null}
        onDismiss={() => setNotice(null)}
        duration={6000}
        wrapperStyle={{ bottom: query === null ? BAR_HEIGHT : 0 }}
        action={notice?.action}
      >
        {notice?.text ?? ""}
      </Snackbar>
    </SidePanel>
  );
}
