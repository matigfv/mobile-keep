import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Icon, Modal, Portal, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HttpError } from "@/api/errors";
import { getConnections, type Connection, type ConnectionPermission } from "@/api/keep";
import type { Server } from "@/api/server";
import { fileIcon, folderIcon, isFolder, type Node } from "@/api/tree";
import { PressableScale } from "@/components/pressable-scale";

type Props = {
  node: Node;
  onDismiss: () => void;
  onShare: () => void;
  onFavorite: () => void;
  onRename: () => void;
  onDelete: () => void;
  server: Server;
  workspaceId: number | null;
  onConnect: (connection: Connection, permission: ConnectionPermission) => void;
  onDisconnect: (connection: Connection) => void;
};

export function ItemActions({ node, onDismiss, onShare, onFavorite, onRename, onDelete, ...sharing }: Props) {
  const { server, workspaceId, onConnect, onDisconnect } = sharing;
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  // Connections only take folders.
  const shareable = isFolder(node) && workspaceId !== null;

  useEffect(() => {
    if (!shareable) return;
    let active = true;
    getConnections(server, workspaceId)
      .then((next) => active && setConnections(next))
      // 403 means the user is not an admin: no sharing section at all.
      .catch((error) => active && setLoadFailed(!(error instanceof HttpError && error.status === 403)));
    return () => {
      active = false;
    };
  }, [server, workspaceId, shareable]);

  const actions = [
    ...(isFolder(node) ? [] : [{ icon: "share-variant", label: t("browser.shareAction"), run: onShare }]),
    {
      icon: node.metadata.favorite ? "star-off" : "star-outline",
      label: t(node.metadata.favorite ? "browser.unfavorite" : "browser.favorite"),
      run: onFavorite,
    },
    { icon: "pencil-outline", label: t("browser.rename"), run: onRename },
    { icon: "trash-can-outline", label: t("browser.delete"), run: onDelete, color: theme.colors.error },
  ];

  return (
    <Portal>
      <Modal
        visible
        onDismiss={onDismiss}
        style={styles.anchor}
        contentContainerStyle={[
          styles.sheet,
          { backgroundColor: theme.colors.surfaceVariant, paddingBottom: insets.bottom + 8 },
        ]}
      >
        <View style={[styles.row, styles.header, { borderBottomColor: theme.colors.outlineVariant }]}>
          <Icon
            source={isFolder(node) ? folderIcon(node.metadata.folderIcon) : fileIcon(node.metadata.contentType)}
            size={24}
            color={theme.colors.onSurfaceVariant}
          />
          <Text variant="titleMedium" numberOfLines={3} style={styles.label}>
            {node.name}
          </Text>
        </View>
        <ScrollView>
          {actions.slice(0, -1).map((action) => (
            <Row key={action.icon} {...action} />
          ))}
          {connections.length > 0 && (
            <Text variant="labelLarge" style={[styles.section, { color: theme.colors.onSurfaceVariant }]}>
              {t("browser.shareWith")}
            </Text>
          )}
          {connections.map((connection) => {
            if (connection.folders.some((f) => String(f.folderId) === node.id)) {
              return (
                <Row
                  key={connection.id}
                  icon="link-off"
                  label={t("browser.unshareWith", { name: connection.name })}
                  run={() => onDisconnect(connection)}
                />
              );
            }
            const open = expanded === connection.id;
            return (
              <View key={connection.id}>
                <Row
                  icon="link-variant"
                  label={connection.name}
                  trailing={open ? "chevron-up" : "chevron-down"}
                  run={() => setExpanded(open ? null : connection.id)}
                />
                {open &&
                  (["READ", "READ_WRITE"] as const).map((permission) => (
                    <Row
                      key={permission}
                      icon={permission === "READ" ? "eye-outline" : "pencil-outline"}
                      label={t(`browser.permission.${permission}`)}
                      nested
                      run={() => onConnect(connection, permission)}
                    />
                  ))}
              </View>
            );
          })}
          {loadFailed && (
            <Text style={[styles.section, { color: theme.colors.error }]}>{t("browser.connectionsFailed")}</Text>
          )}
          <Row {...actions[actions.length - 1]} />
        </ScrollView>
      </Modal>
    </Portal>
  );
}

type RowProps = {
  icon: string;
  label: string;
  run: () => void;
  color?: string;
  trailing?: string;
  nested?: boolean;
};

function Row({ icon, label, run, color, trailing, nested }: RowProps) {
  const theme = useTheme();
  const tint = color ?? theme.colors.onSurface;
  return (
    <PressableScale
      subtle
      accessibilityRole="button"
      accessibilityState={trailing ? { expanded: trailing === "chevron-up" } : undefined}
      onPress={run}
      style={[styles.row, nested && styles.nested]}
    >
      <Icon source={icon} size={24} color={tint} />
      <Text variant="bodyLarge" style={[styles.label, { color: tint }]}>
        {label}
      </Text>
      {trailing && <Icon source={trailing} size={20} color={theme.colors.onSurfaceVariant} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  anchor: { justifyContent: "flex-end", marginBottom: 0 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 8, maxHeight: "90%" },
  row: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 56, paddingHorizontal: 24 },
  header: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  label: { flex: 1 },
  nested: { paddingLeft: 64 },
  section: { paddingHorizontal: 24, paddingVertical: 8 },
});
