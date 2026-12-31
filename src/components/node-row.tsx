import { useEffect, useRef, useState } from "react";
import { Alert, Image, View } from "react-native";
import { useTranslation } from "react-i18next";
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ActivityIndicator, Icon, IconButton, List, useTheme } from "react-native-paper";

import { thumbnailSource } from "@/api/keep";
import type { Server } from "@/api/server";
import { fileIcon, folderIcon, formatDate, formatSize, hasThumbnail, isFolder, type Node } from "@/api/tree";
import { PressableScale } from "@/components/pressable-scale";

const SIZE = 40;

type Props = {
  server: Server;
  node: Node;
  subtitle?: string;
  busy: boolean;
  onPress: () => void;
  onMore: () => void;
  onCancel: () => void;
  index: number;
  backedUp: boolean;
  onRename: () => void;
  onDelete: () => void;
};

function Thumbnail({ server, node }: { server: Server; node: Node }) {
  const theme = useTheme();
  const [source, setSource] = useState<{ uri: string; headers: Record<string, string> } | null>(null);
  const [broken, setBroken] = useState(false);
  const wanted = !isFolder(node) && hasThumbnail(node);

  useEffect(() => {
    if (!wanted) return;
    let active = true;
    thumbnailSource(server, node.id)
      .then((next) => active && setSource(next))
      .catch(() => active && setBroken(true));
    return () => {
      active = false;
    };
  }, [server, node.id, wanted]);

  if (wanted && source && !broken) {
    return (
      <Image source={source} onError={() => setBroken(true)} style={{ width: SIZE, height: SIZE, borderRadius: 8 }} />
    );
  }
  const color = isFolder(node) ? (node.metadata.folderColor ?? theme.colors.primary) : theme.colors.onSurfaceVariant;
  const icon = isFolder(node) ? folderIcon(node.metadata.folderIcon) : fileIcon(node.metadata.contentType);
  return <Icon source={icon} size={SIZE} color={color} />;
}

type ActionProps = {
  icon: string;
  label: string;
  background: string;
  color: string;
  onPress: () => void;
};

function SwipeAction({ icon, label, background, color, onPress }: ActionProps) {
  return (
    <View style={{ width: 80, borderRadius: 16, backgroundColor: background, marginBottom: 8, marginHorizontal: 8 }}>
      <PressableScale
        accessibilityLabel={label}
        onPress={onPress}
        containerStyle={{ flex: 1 }}
        style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
      >
        <Icon source={icon} size={24} color={color} />
      </PressableScale>
    </View>
  );
}

export function NodeRow(props: Props) {
  const { server, node, subtitle, busy, index, backedUp, onPress, onMore, onCancel, onRename, onDelete } = props;
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const details = isFolder(node)
    ? t("browser.items", { count: node.children?.length ?? 0 })
    : [formatDate(node.metadata.lastModified, i18n.language), formatSize(node.metadata.size)]
        .filter(Boolean)
        .join(" · ");

  const row = (
    <List.Item
      style={{ marginHorizontal: 16, marginBottom: 8, borderRadius: 16, backgroundColor: theme.colors.surfaceVariant }}
      title={node.name}
      titleNumberOfLines={2}
      description={subtitle ?? details}
      left={({ style }) => (
        <List.Icon style={style} icon={() => <Thumbnail key={node.id} server={server} node={node} />} />
      )}
      right={() => {
        if (busy) {
          return (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <ActivityIndicator accessibilityLabel={node.name} />
              <IconButton
                icon="close"
                accessibilityLabel={t("browser.cancelDownload")}
                onPress={onCancel}
                style={{ margin: 0 }}
              />
            </View>
          );
        }
        return (
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {backedUp && (
              <View accessible accessibilityLabel={t("browser.backedUp")}>
                <Icon source="cloud-check-outline" size={18} color={theme.colors.primary} />
              </View>
            )}
            {node.metadata.favorite && <Icon source="star" size={16} />}
            <IconButton
              icon="dots-vertical"
              accessibilityLabel={t("browser.actions", { name: node.name })}
              onPress={onMore}
              style={{ margin: 0 }}
            />
          </View>
        );
      }}
    />
  );

  const swipeable = useRef<SwipeableMethods>(null);

  const rename = () => {
    swipeable.current?.close();
    onRename();
  };

  const confirmDelete = () =>
    Alert.alert(
      t("browser.deleteTitle", { name: node.name }),
      undefined,
      [
        { text: t("browser.cancel"), style: "cancel", onPress: () => swipeable.current?.close() },
        {
          text: t("browser.delete"),
          style: "destructive",
          onPress: () => {
            swipeable.current?.close();
            onDelete();
          },
        },
      ],
      { cancelable: true, onDismiss: () => swipeable.current?.close() },
    );

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50).duration(300)}>
      <ReanimatedSwipeable
        ref={swipeable}
        friction={1.8}
        leftThreshold={40}
        rightThreshold={40}
        onSwipeableOpen={(direction) => (direction === SwipeDirection.RIGHT ? rename() : confirmDelete())}
        overshootLeft={false}
        overshootRight={false}
        renderLeftActions={() => (
          <SwipeAction
            icon="pencil"
            label={t("browser.rename")}
            background={theme.colors.secondaryContainer}
            color={theme.colors.onSurface}
            onPress={rename}
          />
        )}
        renderRightActions={() => (
          <SwipeAction
            icon="delete"
            label={t("browser.delete")}
            background={theme.colors.error}
            color={theme.colors.onError}
            onPress={confirmDelete}
          />
        )}
      >
        <PressableScale subtle hitSlop={0} onPress={onPress} onLongPress={onMore} accessibilityLabel={backedUp ? `${node.name}, ${t("browser.backedUp")}` : node.name}>
          {row}
        </PressableScale>
      </ReanimatedSwipeable>
    </Animated.View>
  );
}
