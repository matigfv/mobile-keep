import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState, type ReactNode } from "react";
import { Dimensions, Platform, Pressable, ScrollView, StyleSheet, useColorScheme, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Text, useTheme } from "react-native-paper";

import type { Workspace } from "@/api/keep";
import { PressableScale } from "@/components/pressable-scale";
import { Avatar } from "@/components/screen-header";
import { useThemeMode } from "@/theme-mode";

const PANEL_WIDTH = Math.min(300, Dimensions.get("window").width * 0.8);
const TRACK_WIDTH = 64;
const TRACK_HEIGHT = 32;
const THUMB_SIZE = 24;
const THUMB_INSET = (TRACK_HEIGHT - THUMB_SIZE) / 2;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE - THUMB_INSET * 2;
const EDGE_WIDTH = Platform.select({ android: 56, default: 28 });
const OPEN = { duration: 220 };
const CLOSE = { duration: 200 };
const BOLD = { fontFamily: "Nunito_700Bold" };

type Props = {
  visible: boolean;
  name: string;
  host: string;
  workspaces: Workspace[];
  workspaceId: number | null;
  children: ReactNode;
  onOpen: () => void;
  onDrag: (dragging: boolean) => void;
  onClose: () => void;
  onSelectWorkspace: (id: number) => void;
  onSettings: () => void;
  onSignOut: () => void;
};

function ThemeSwitch() {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = useColorScheme() === "dark";
  const { setMode } = useThemeMode();
  const progress = useSharedValue(isDark ? 0 : 1);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: progress.value * THUMB_TRAVEL }] }));

  useEffect(() => {
    progress.value = withTiming(isDark ? 0 : 1, { duration: 200 });
  }, [isDark, progress]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={t("panel.darkMode")}
      accessibilityState={{ checked: isDark }}
      hitSlop={8}
      onPress={(e) => setMode(isDark ? "light" : "dark", { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })}
      style={[styles.track, { backgroundColor: theme.colors.secondaryContainer }]}
    >
      <Animated.View style={[styles.thumb, thumb, { backgroundColor: theme.colors.primary }]} />
      <View style={styles.zone}>
        <Ionicons name="moon-outline" size={14} color={isDark ? theme.colors.onPrimary : theme.colors.onSurfaceVariant} />
      </View>
      <View style={styles.zone}>
        <Ionicons name="sunny-outline" size={14} color={isDark ? theme.colors.onSurfaceVariant : theme.colors.onPrimary} />
      </View>
    </Pressable>
  );
}

function Card({ children, onPress, compact }: { children: ReactNode; onPress?: () => void; compact?: boolean }) {
  const theme = useTheme();

  return (
    <PressableScale
      subtle
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "none"}
      onPress={onPress}
      style={[styles.card, compact && { paddingVertical: 8 }, { backgroundColor: theme.colors.surfaceVariant }]}
    >
      {children}
    </PressableScale>
  );
}

export function SidePanel(props: Props) {
  const { visible, name, host, workspaces, workspaceId, children } = props;
  const { onOpen, onDrag, onClose, onSelectWorkspace, onSettings, onSignOut } = props;
  const { t } = useTranslation();
  const theme = useTheme();
  const translateX = useSharedValue(-PANEL_WIDTH);
  const [expanded, setExpanded] = useState(false);
  const active = workspaces.find((w) => w.workspaceId === workspaceId);
  const secondary = theme.colors.onSurfaceVariant;

  useEffect(() => {
    translateX.set(visible ? withTiming(0, OPEN) : withTiming(-PANEL_WIDTH, CLOSE));
  }, [visible, translateX]);

  const settle = (open: boolean) => {
    "worklet";
    translateX.set(open ? withTiming(0, OPEN) : withTiming(-PANEL_WIDTH, CLOSE));
    runOnJS(open ? onOpen : onClose)();
  };

  const openPan = Gesture.Pan()
    .enabled(!visible)
    .hitSlop({ left: 0, width: EDGE_WIDTH })
    .activeOffsetX(15)
    .failOffsetY([-25, 25])
    .onStart(() => {
      runOnJS(onDrag)(true);
    })
    .onUpdate((e) => {
      translateX.set(Math.min(0, Math.max(-PANEL_WIDTH, e.translationX - PANEL_WIDTH)));
    })
    .onEnd((e) => {
      settle(translateX.get() > -PANEL_WIDTH * 0.6 || e.velocityX > 600);
    })
    .onFinalize(() => {
      runOnJS(onDrag)(false);
    });

  const closePan = Gesture.Pan()
    .activeOffsetX(-10)
    .failOffsetY([-15, 15])
    .onUpdate((e) => {
      translateX.set(Math.min(0, Math.max(-PANEL_WIDTH, e.translationX)));
    })
    .onEnd((e) => {
      settle(!(translateX.get() < -PANEL_WIDTH * 0.4 || e.velocityX < -600));
    });

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [-PANEL_WIDTH, 0], [0, 1]),
  }));

  return (
    <GestureDetector gesture={openPan}>
      <View style={{ flex: 1 }} collapsable={false}>
        {children}

        <Animated.View pointerEvents={visible ? "auto" : "none"} style={[styles.backdrop, backdropStyle]}>
          <Pressable
            accessible={visible}
            accessibilityRole="button"
            accessibilityLabel={t("browser.close")}
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <GestureDetector gesture={closePan}>
          <Animated.View
            accessibilityElementsHidden={!visible}
            importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
            style={[styles.panel, panelStyle, { backgroundColor: theme.colors.background }]}
          >
          <View style={styles.identity}>
            <Avatar name={name || host} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={BOLD}>
                {name}
              </Text>
              <Text numberOfLines={1} variant="bodySmall" style={{ color: secondary }}>
                {host}
              </Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ gap: 24 }}>
            {workspaces.length > 0 && (
              <View style={{ gap: 4 }}>
                <View style={styles.labelRow}>
                  <Ionicons name="business-outline" size={13} color={secondary} />
                  <Text variant="bodySmall" style={{ color: secondary }}>
                    {t("panel.workspace")}
                  </Text>
                </View>
                <Card compact onPress={workspaces.length > 1 ? () => setExpanded(!expanded) : undefined}>
                  <View style={[styles.bubble, { backgroundColor: `${theme.colors.primary}1F` }]}>
                    <Text style={[BOLD, { color: theme.colors.primary }]}>
                      {(active?.workspaceName ?? "?").trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text numberOfLines={1} variant="bodyLarge" style={{ flex: 1 }}>
                    {active?.workspaceName}
                  </Text>
                  {workspaces.length > 1 && (
                    <Ionicons name={expanded ? "chevron-down" : "chevron-forward"} size={16} color={secondary} />
                  )}
                </Card>
                {expanded && (
                  <View style={[styles.list, { backgroundColor: theme.colors.surfaceVariant }]}>
                    {workspaces.map((w, index) => {
                      const selected = w.workspaceId === workspaceId;
                      return (
                        <PressableScale
                          subtle
                          key={w.workspaceId}
                          accessibilityState={{ selected }}
                          onPress={() => {
                            setExpanded(false);
                            onSelectWorkspace(w.workspaceId);
                          }}
                          containerStyle={index > 0 && styles.divider}
                          style={styles.option}
                        >
                          <Text
                            numberOfLines={1}
                            variant="bodyLarge"
                            style={[{ flex: 1 }, selected && { ...BOLD, color: theme.colors.primary }]}
                          >
                            {w.workspaceName}
                          </Text>
                          {selected && <Ionicons name="checkmark" size={16} color={theme.colors.primary} />}
                        </PressableScale>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            <View style={{ gap: 8 }}>
              <Card>
                <Text variant="bodyLarge" style={{ flex: 1 }}>
                  {t("panel.appearance")}
                </Text>
                <ThemeSwitch />
              </Card>
              <Card onPress={onSettings}>
                <Ionicons name="settings-outline" size={18} color={secondary} />
                <Text variant="bodyLarge">{t("settings.title")}</Text>
              </Card>
              <Card onPress={onSignOut}>
                <Ionicons name="log-out-outline" size={18} color={secondary} />
                <Text variant="bodyLarge">{t("browser.logout")}</Text>
              </Card>
            </View>
          </ScrollView>
          </Animated.View>
        </GestureDetector>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#000000aa", elevation: 11 },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: PANEL_WIDTH,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 24,
    elevation: 12,
  },
  identity: { flexDirection: "row", alignItems: "center", gap: 16 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 2 },
  card: { flexDirection: "row", alignItems: "center", gap: 16, padding: 16, borderRadius: 14 },
  bubble: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  list: { borderRadius: 14, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#80808033" },
  track: { flexDirection: "row", width: TRACK_WIDTH, height: TRACK_HEIGHT, borderRadius: TRACK_HEIGHT / 2 },
  zone: { width: TRACK_WIDTH / 2, height: "100%", alignItems: "center", justifyContent: "center" },
  thumb: {
    position: "absolute",
    top: THUMB_INSET,
    left: THUMB_INSET,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
  },
});
