import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { HelperText, Text, TextInput } from "react-native-paper";

import { SquishButton as Button } from "@/components/squish-button";

import { fetchServer, normalizeServerUrl, saveServer, type Server } from "@/api/server";

export function Connect({ onConnected }: { onConnected: (server: Server) => void }) {
  const { t } = useTranslation();
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const connect = async () => {
    const url = normalizeServerUrl(address);
    if (!url) {
      setError(t("connect.invalid"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const server = await fetchServer(url);
      await saveServer(server);
      onConnected(server);
    } catch (failure) {
      setError(t(failure instanceof TypeError ? "connect.unreachable" : "connect.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 12 }}>
      <Text variant="headlineSmall">{t("connect.title")}</Text>
      <Text variant="bodyMedium">{t("connect.help")}</Text>
      <TextInput
        mode="outlined"
        label={t("connect.label")}
        placeholder="keep.example.com"
        value={address}
        onChangeText={setAddress}
        onSubmitEditing={connect}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {error && <HelperText type="error">{error}</HelperText>}
      <Button mode="contained" onPress={connect} loading={busy} disabled={busy}>
        {t("connect.action")}
      </Button>
    </View>
  );
}
