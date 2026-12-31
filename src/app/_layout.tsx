import { Nunito_500Medium, Nunito_700Bold } from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { StatusBar, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SessionProvider } from "@/components/session-provider";
import "@/i18n";
import { darkTheme, lightTheme } from "@/theme";
import { ThemeModeProvider } from "@/theme-mode";

export default function RootLayout() {
  const dark = useColorScheme() === "dark";
  const [fontsLoaded, fontError] = useFonts({ Nunito_500Medium, Nunito_700Bold });
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeModeProvider>
          <PaperProvider theme={dark ? darkTheme : lightTheme}>
            <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
            <SessionProvider>
              <Slot />
            </SessionProvider>
          </PaperProvider>
        </ThemeModeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
