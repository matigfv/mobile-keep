import { useCallback, useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActivityIndicator, useTheme } from "react-native-paper";

import { forgetServer, loadServer, type Server } from "@/api/server";
import { clearTokens, hasSession } from "@/api/session";
import { Browser } from "@/components/browser";
import { Connect } from "@/components/connect";
import { Login } from "@/components/login";

export default function Home() {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [server, setServer] = useState<Server | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        setServer(await loadServer());
        setSignedIn(await hasSession());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signOut = useCallback(async () => {
    await clearTokens();
    setSignedIn(false);
  }, []);

  const changeServer = async () => {
    await Promise.all([clearTokens(), forgetServer()]);
    setSignedIn(false);
    setServer(null);
  };

  const screen = () => {
    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
    if (!server) return <Connect onConnected={setServer} />;
    if (!signedIn) return <Login server={server} onSignedIn={() => setSignedIn(true)} onChangeServer={changeServer} />;
    return <Browser server={server} onSignOut={signOut} />;
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>{screen()}</SafeAreaView>;
}
