import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Portal, Switch, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Workspace } from "@/api/keep";
import { loadPreferences, savePreferences } from "@/api/preferences";
import type { Language } from "@/api/settings-logic";
import { isBiometricAvailable } from "@/biometrics";
import { PressableScale } from "@/components/pressable-scale";
import { Avatar, HeaderButton } from "@/components/screen-header";
import { setLanguage } from "@/i18n";
import { useThemeMode, type ThemeMode } from "@/theme-mode";

type Props = {
  name: string;
  host: string;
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

          {props.workspaces.length > 0 && (
            <Section title={t("settings.workspace")}>
              <Choices<number>
                label={t("settings.workspace")}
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
