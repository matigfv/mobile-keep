import { useEffect, useState, type ReactNode } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Dialog, Portal, Switch, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Workspace } from "@/api/keep";
import { loadPreferences, savePreferences } from "@/api/preferences";
import type { Language } from "@/api/settings-logic";
import type { Server } from "@/api/server";
import { formatSize } from "@/api/tree";
import type { LocalEntry } from "@/backup/plan";
import { findRemovable, freeUpSpace } from "@/backup/run";
import { isBiometricAvailable } from "@/biometrics";
import { BackupScreen } from "@/components/backup-screen";
import { PressableScale } from "@/components/pressable-scale";
import { SquishButton as Button } from "@/components/squish-button";
import { useBackup } from "@/components/use-backup";
import { Avatar, HeaderButton } from "@/components/screen-header";
import { setLanguage } from "@/i18n";
import { useThemeMode, type ThemeMode } from "@/theme-mode";
import { dialogShape } from "@/theme";

type Props = {
  name: string;
  host: string;
  server: Server;
  backupOpen: boolean;
  onBackupOpen: (open: boolean) => void;
  workspaces: Workspace[];
  workspaceId: number | null;
  onSelectWorkspace: (id: number) => void;
  onSignOut: () => void;
  onClose: () => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={{ gap: 4 }}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
        {title.toUpperCase()}
      </Text>
      <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>{children}</View>
    </View>
  );
}

function Label({ label, hint }: { label: string; hint?: string }) {
  const theme = useTheme();

  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text variant="bodyLarge">{label}</Text>
      {hint && (
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {hint}
        </Text>
      )}
    </View>
  );
}

type Choice<T> = { value: T; label: string };

function Choices<T extends string | number>(props: {
  label: string;
  hint: string;
  options: Choice<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
}) {
  const theme = useTheme();

  return (
    <View style={{ gap: 8, paddingVertical: 16 }}>
      <Label label={props.label} hint={props.hint} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {props.options.map((option) => {
          const selected = option.value === props.selected;
          return (
            <PressableScale
              key={option.value}
              accessibilityState={{ selected }}
              onPress={() => props.onSelect(option.value)}
              style={[
                styles.chip,
                { backgroundColor: selected ? theme.colors.primary : theme.colors.secondaryContainer },
              ]}
            >
              <Text style={{ fontFamily: "Nunito_700Bold", color: selected ? theme.colors.onPrimary : theme.colors.onSurface }}>
                {option.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

export function SettingsScreen(props: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { mode, setMode } = useThemeMode();
  const [biometrics, setBiometrics] = useState(false);
  const [lock, setLock] = useState(true);
  const [checking, setChecking] = useState(false);
  const [removable, setRemovable] = useState<LocalEntry[] | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);
  const backup = useBackup(props.server.url);
  const backupHint = !backup.config?.enabled
    ? t("backup.rowHint")
    : backup.status.running
      ? t("backup.running", { done: backup.status.done, total: backup.status.total })
      : backup.summary?.failed
        ? t("backup.bannerFailed")
        : t("backup.on", { folder: backup.config.folderName });

  const check = async () => {
    setChecking(true);
    setOutcome(null);
    try {
      const files = await findRemovable(props.server);
      if (files.length === 0) setOutcome(t("backup.nothing"));
      else setRemovable(files);
    } catch {
      setOutcome(t("backup.checkFailed"));
    } finally {
      setChecking(false);
    }
  };

  const free = (files: LocalEntry[]) => {
    setRemovable(null);
    try {
      setOutcome(t("backup.freed", { size: formatSize(freeUpSpace(files)) }));
    } catch {
      setOutcome(t("backup.deleteFailed"));
    }
  };

  useEffect(() => {
    void isBiometricAvailable().then(setBiometrics, () => setBiometrics(false));
    void loadPreferences().then((preferences) => setLock(preferences.lock ?? true));
  }, []);

  return (
    <Portal>
      <Animated.View
        entering={SlideInDown.duration(300)}
        exiting={SlideOutDown.duration(200)}
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{t("settings.title")}</Text>
          <HeaderButton icon="close" label={t("browser.close")} onPress={props.onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
          <Section title={t("settings.account")}>
            <View style={styles.row}>
              <Avatar name={props.name || props.host} />
              <Label label={props.name || props.host} hint={props.host} />
            </View>
          </Section>

          <Section title={t("settings.preferences")}>
            <Choices<ThemeMode>
              label={t("settings.appearance")}
              hint={t("settings.appearanceHint")}
              options={(["light", "dark", "system"] as const).map((value) => ({ value, label: t(`settings.${value}`) }))}
              selected={mode}
              onSelect={(value) => setMode(value)}
            />
            <Choices<Language>
              label={t("settings.language")}
              hint=""
              options={[
                { value: "es", label: "Español" },
                { value: "en", label: "English" },
              ]}
              selected={i18n.language === "es" ? "es" : "en"}
              onSelect={setLanguage}
            />
            {biometrics && (
              <View style={styles.row}>
                <Label label={t("settings.lock")} hint={t("settings.lockHint")} />
                <Switch
                  accessibilityLabel={t("settings.lock")}
                  value={lock}
                  onValueChange={(next) => {
                    setLock(next);
                    void savePreferences({ lock: next });
                  }}
                />
              </View>
            )}
          </Section>

          {Platform.OS === "android" && (
            <Section title={t("backup.title")}>
              <PressableScale subtle onPress={() => props.onBackupOpen(true)} style={styles.row}>
                <Label label={t("backup.title")} hint={backupHint} />
                <Ionicons name="chevron-forward" size={18} color={theme.colors.onSurfaceVariant} />
              </PressableScale>
              <PressableScale subtle disabled={checking} onPress={() => void check()} style={styles.row}>
                <Label
                  label={t("backup.free")}
                  hint={checking ? t("backup.checking") : (outcome ?? t("backup.freeHint"))}
                />
                <Ionicons name="chevron-forward" size={18} color={theme.colors.onSurfaceVariant} />
              </PressableScale>
            </Section>
          )}

          {props.workspaces.length > 0 && (
            <Section title={t("settings.workspace")}>
              <Choices<number>
                label={t("settings.defaultWorkspace")}
                hint={t("settings.workspaceHint")}
                options={props.workspaces.map((w) => ({ value: w.workspaceId, label: w.workspaceName }))}
                selected={props.workspaceId}
                onSelect={props.onSelectWorkspace}
              />
            </Section>
          )}

          <PressableScale
            subtle
            onPress={props.onSignOut}
            style={[styles.card, styles.row, { backgroundColor: theme.colors.surfaceVariant }]}
          >
            <Text variant="bodyLarge" style={{ color: theme.colors.error }}>
              {t("browser.logout")}
            </Text>
          </PressableScale>
        </ScrollView>
      </Animated.View>

      {props.backupOpen && (
        <BackupScreen
          serverUrl={props.server.url}
          workspaces={props.workspaces}
          workspaceId={props.workspaceId}
          onClose={() => props.onBackupOpen(false)}
        />
      )}

      {removable && (
        <Portal>
          <Dialog style={dialogShape} visible onDismiss={() => setRemovable(null)}>
            <Dialog.Title>{t("backup.freeTitle")}</Dialog.Title>
            <Dialog.Content>
              <Text>
                {t("backup.freeBody", {
                  count: removable.length,
                  size: formatSize(removable.reduce((sum, file) => sum + file.size, 0)),
                })}
              </Text>
            </Dialog.Content>
            <Dialog.ScrollArea style={{ maxHeight: 220 }}>
              <ScrollView>
                {removable.map((file) => (
                  <Text key={file.uri} variant="bodySmall" style={{ paddingVertical: 4 }}>
                    {[...file.folders, file.name].join(" / ")} · {formatSize(file.size)}
                  </Text>
                ))}
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <Button onPress={() => setRemovable(null)}>{t("browser.cancel")}</Button>
              <Button textColor={theme.colors.error} onPress={() => free(removable)}>
                {t("backup.freeConfirm")}
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      )}
    </Portal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontFamily: "Nunito_700Bold", fontSize: 32, lineHeight: 44 },
  sectionTitle: { marginLeft: 8, fontSize: 12, letterSpacing: 0.5 },
  card: { borderRadius: 18, paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 16 },
  chip: { paddingVertical: 4, paddingHorizontal: 16, borderRadius: 12 },
});
