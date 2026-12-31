import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, { SlideInRight, SlideOutRight } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Directory } from "expo-file-system";
import { Icon, Portal, ProgressBar, Switch, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Workspace } from "@/api/keep";
import { deviceName, type folderCounts } from "@/backup/plan";
import { cancelBackup, countFolder, refreshBackup, runBackup } from "@/backup/run";
import { clearSummary, saveBackupConfig, type BackupConfig } from "@/backup/store";
import { scheduleBackup } from "@/backup/task";
import { PressableScale } from "@/components/pressable-scale";
import { HeaderButton } from "@/components/screen-header";
import { useBackup } from "@/components/use-backup";

type Props = { serverUrl: string; workspaces: Workspace[]; workspaceId: number | null; onClose: () => void };

export function BackupScreen({ serverUrl, workspaces, workspaceId, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { status, config, summary } = useBackup(serverUrl);
  const secondary = { color: theme.colors.onSurfaceVariant };
  const destination = workspaces.find((w) => w.workspaceId === (config?.workspaceId ?? workspaceId));

  const [counts, setCounts] = useState<ReturnType<typeof folderCounts> | null>(null);
  const [details, setDetails] = useState(false);

  useEffect(() => {
    if (!config) return;
    let active = true;
    void countFolder(config)
      .catch(() => null)
      .then((next) => active && setCounts(next));
    return () => {
      active = false;
    };
  }, [config, status]);

  const lastRun = () => {
    if (!summary) return t("backup.never");
    const when = new Date(summary.at).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
    return summary.failed ? t("backup.failed", { when }) : t("backup.idle", { when, count: summary.uploaded });
  };

  const save = async (next: BackupConfig) => {
    await saveBackupConfig(next);
    refreshBackup();
    await scheduleBackup(next.enabled);
    if (next.enabled) void runBackup().catch(() => {});
  };

  const select = async () => {
    const picked = await Directory.pickDirectoryAsync().catch(() => null);
    if (!picked || workspaceId === null) return;
    cancelBackup();
    clearSummary();
    await save({
      serverUrl,
      folderUri: picked.uri,
      folderName: deviceName(picked.name),
      workspaceId: config?.workspaceId ?? workspaceId,
      wifiOnly: config?.wifiOnly,
      enabled: config?.enabled ?? false,
    });
  };

  const button = (label: string, onPress: () => void) => (
    <PressableScale
      subtle
      onPress={onPress}
      style={{ alignItems: "center", padding: 16, borderRadius: 14, backgroundColor: theme.colors.secondaryContainer }}
    >
      <Text style={{ fontFamily: "Nunito_700Bold", color: theme.colors.onSurface }}>{label}</Text>
    </PressableScale>
  );

  const card = {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.outlineVariant,
    backgroundColor: theme.colors.surfaceVariant,
    overflow: "hidden" as const,
  };
  const heading = { fontFamily: "Nunito_700Bold", fontSize: 18, lineHeight: 26 };

  const stat = (title: string, description: string, value: number | undefined) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 16, padding: 20 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={heading}>{title}</Text>
        <Text style={secondary}>{description}</Text>
      </View>
      <View accessible style={{ alignItems: "center", minWidth: 56 }}>
        <Text style={{ fontFamily: "Nunito_700Bold", fontSize: 28, lineHeight: 36 }}>{value ?? "–"}</Text>
        <Text variant="bodySmall" style={secondary}>
          {t("backup.files", { count: value ?? 0 })}
        </Text>
      </View>
    </View>
  );

  const shown = config ? counts : null;

  return (
    <Portal>
      <Animated.View
        entering={SlideInRight.duration(250)}
        exiting={SlideOutRight.duration(200)}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: theme.colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 }}>
          <HeaderButton icon="arrow-back" label={t("browser.back")} onPress={onClose} />
          <Text style={{ flex: 1, textAlign: "center", fontFamily: "Nunito_700Bold", fontSize: 24, lineHeight: 32 }}>
            {t("backup.title")}
          </Text>
          <View style={{ width: 48 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
          <View style={{ ...card, padding: 20, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={heading}>{t("backup.folder")}</Text>
                <Text style={secondary}>{t("backup.folderHint")}</Text>
                <Text style={{ color: theme.colors.primary }}>
                  {config ? t("backup.selected", { folder: config.folderName }) : t("backup.none")}
                </Text>
              </View>
              <PressableScale
                disabled={workspaceId === null}
                accessibilityState={{ disabled: workspaceId === null }}
                onPress={() => void select()}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  borderRadius: 24,
                  backgroundColor: theme.colors.primary,
                }}
              >
                <Text style={{ fontFamily: "Nunito_700Bold", color: theme.colors.onPrimary }}>{t("backup.select")}</Text>
              </PressableScale>
            </View>
            {config && destination && (
              <Text variant="bodySmall" style={secondary}>
                {t("backup.destination", { workspace: destination.workspaceName, folder: config.folderName })}
              </Text>
            )}
            {config && workspaces.length > 1 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {workspaces.map((w) => {
                  const selected = w.workspaceId === config.workspaceId;
                  return (
                    <PressableScale
                      key={w.workspaceId}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        if (selected) return;
                        cancelBackup();
                        clearSummary();
                        void save({ ...config, workspaceId: w.workspaceId });
                      }}
                      style={{
                        paddingVertical: 8,
                        paddingHorizontal: 16,
                        borderRadius: 12,
                        backgroundColor: selected ? theme.colors.primary : theme.colors.secondaryContainer,
                      }}
                    >
                      <Text style={{ fontFamily: "Nunito_700Bold", color: selected ? theme.colors.onPrimary : theme.colors.onSurface }}>
                        {w.workspaceName}
                      </Text>
                    </PressableScale>
                  );
                })}
              </View>
            )}
          </View>

          <View style={card}>{stat(t("backup.total"), t("backup.totalHint"), shown?.total)}</View>
          <View style={card}>{stat(t("backup.done"), t("backup.doneHint"), shown?.uploaded)}</View>
          <View style={card}>
            {stat(t("backup.remaining"), t("backup.remainingHint"), shown?.remaining.length)}
            {!!shown?.remaining.length && (
              <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.outlineVariant }}>
                <PressableScale
                  subtle
                  hitSlop={0}
                  accessibilityState={{ expanded: details }}
                  onPress={() => setDetails(!details)}
                  style={{ flexDirection: "row", alignItems: "center", padding: 16, paddingHorizontal: 20 }}
                >
                  <Text style={{ flex: 1 }}>{t("backup.details")}</Text>
                  <Icon source={details ? "chevron-up" : "chevron-down"} size={22} />
                </PressableScale>
                {details &&
                  shown.remaining.map((file, index) => (
                    <View key={index} style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
                      <Text numberOfLines={1}>{file.name}</Text>
                      <Text variant="bodySmall" style={{ color: file.reason ? theme.colors.error : theme.colors.onSurfaceVariant }}>
                        {file.reason ? t(`backup.reason.${file.reason}`) : t("backup.pending")}
                      </Text>
                    </View>
                  ))}
              </View>
            )}
          </View>

          <View style={{ height: 1, marginVertical: 8, backgroundColor: theme.colors.outlineVariant }} />

          <View style={{ ...card, borderColor: config?.enabled ? theme.colors.primary : theme.colors.outlineVariant }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16, padding: 20 }}>
              <View style={{ padding: 10, borderRadius: 24, backgroundColor: theme.colors.secondaryContainer }}>
                <Icon source="cloud-upload-outline" size={24} color={theme.colors.primary} />
              </View>
              <Text style={{ ...heading, flex: 1 }}>{t("backup.enable")}</Text>
              <Switch
                accessibilityLabel={t("backup.enable")}
                disabled={!config}
                value={config?.enabled ?? false}
                onValueChange={(enabled) => {
                  if (config) void save({ ...config, enabled });
                }}
              />
            </View>
            {config && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 20, paddingBottom: 16 }}>
                <Text style={{ flex: 1 }}>{t("backup.wifiOnly")}</Text>
                <Switch
                  accessibilityLabel={t("backup.wifiOnly")}
                  value={config.wifiOnly ?? true}
                  onValueChange={(wifiOnly) => void save({ ...config, wifiOnly })}
                />
              </View>
            )}
          </View>

          {config?.enabled && (
            <View style={{ gap: 12, marginTop: 8 }}>
              {status.running && <ProgressBar progress={status.total ? status.done / status.total : 0} />}
              <Text style={{ textAlign: "center", ...secondary }} accessibilityLiveRegion="polite">
                {status.running
                  ? t("backup.running", { done: status.done, total: status.total })
                  : status.waiting
                    ? t("backup.waiting")
                    : lastRun()}
              </Text>
              {status.running
                ? button(t("browser.cancel"), cancelBackup)
                : button(t("backup.now"), () => void runBackup({ retry: true }).catch(() => {}))}
            </View>
          )}

          <Text variant="bodySmall" style={{ ...secondary, marginTop: 8 }}>
            {t("backup.hint")}
          </Text>
        </ScrollView>
      </Animated.View>
    </Portal>
  );
}
