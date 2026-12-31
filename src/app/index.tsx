import { ActivityIndicator, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { Browser } from "@/components/browser";
import { Connect } from "@/components/connect";
import { LockScreen } from "@/components/lock-screen";
import { Login } from "@/components/login";
import { useSession } from "@/components/session-provider";

export default function Home() {
  const theme = useTheme();
  const { loading, server, signedIn, locked, unlock, connect, completeSignIn, signOut, changeServer } = useSession();

  const screen = () => {
    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
    if (!server) return <Connect onConnected={connect} />;
    if (!signedIn) return <Login server={server} onSignedIn={completeSignIn} onChangeServer={changeServer} />;
    if (locked) return <LockScreen onUnlock={unlock} onUseAnotherAccount={() => void signOut()} />;
    return <Browser server={server} onSignOut={signOut} />;
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>{screen()}</SafeAreaView>;
}
