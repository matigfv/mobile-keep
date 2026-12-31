import { useState } from "react";
import { Image, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useTranslation } from "react-i18next";
import { HelperText, Text } from "react-native-paper";

import { SquishButton as Button } from "@/components/squish-button";

import type { Server } from "@/api/server";
import { signIn } from "@/api/session";

WebBrowser.maybeCompleteAuthSession();

type Props = { server: Server; onSignedIn: () => void; onChangeServer: () => void };

export function Login({ server, onSignedIn, onChangeServer }: Props) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const login = async () => {
    setBusy(true);
    setFailed(false);
    try {
      if (await signIn(server)) onSignedIn();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 12 }}>
      <Image source={require("@/assets/adaptive-icon.png")} style={{ width: 160, height: 160 }} />
      <Text variant="displaySmall">Keep</Text>
      <Text variant="bodyMedium">{server.url.replace(/^https?:\/\//, "")}</Text>
      {failed && <HelperText type="error">{t("login.failed")}</HelperText>}
      <Button mode="contained" onPress={login} loading={busy} disabled={busy}>
        {t("login.action")}
      </Button>
      <Button onPress={onChangeServer}>{t("login.changeServer")}</Button>
    </View>
  );
}
