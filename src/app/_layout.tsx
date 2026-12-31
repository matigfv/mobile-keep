import { Slot } from "expo-router";
import { useColorScheme } from "react-native";
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SessionProvider } from "@/components/session-provider";
import "@/i18n";

export default function RootLayout() {
  const dark = useColorScheme() === "dark";

  return (
    <SafeAreaProvider>
      <PaperProvider theme={dark ? MD3DarkTheme : MD3LightTheme}>
        <SessionProvider>
          <Slot />
        </SessionProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
