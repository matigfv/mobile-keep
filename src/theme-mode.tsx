import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance, StyleSheet, useColorScheme, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { loadPreferences, savePreferences } from "@/api/preferences";
import { darkTheme, lightTheme } from "@/theme";

export type ThemeMode = "light" | "dark" | "system";
export type Point = { x: number; y: number };

type ThemeModeValue = { mode: ThemeMode; setMode: (next: ThemeMode, origin?: Point) => void };

const ThemeModeContext = createContext<ThemeModeValue | null>(null);

const apply = (mode: ThemeMode) => Appearance.setColorScheme(mode === "system" ? "unspecified" : mode);

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [ink, setInk] = useState({ x: 0, y: 0, color: lightTheme.colors.background });
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    void loadPreferences().then(({ theme }) => {
      if (!theme) return;
      setModeState(theme);
      apply(theme);
    });
  }, []);

  const value = useMemo(
    () => ({
      mode,
      setMode: (next: ThemeMode, origin?: Point) => {
        const target = next === "system" ? null : next;
        setModeState(next);
        void savePreferences({ theme: next });
        if (!reduceMotion && target !== scheme) {
          const color = (target === "dark" ? darkTheme : lightTheme).colors.background;
          setInk({ ...(origin ?? { x: width, y: 0 }), color });
          progress.set(0);
          opacity.set(0.9);
          progress.set(withTiming(1, { duration: 450, easing: Easing.bezier(0.77, 0, 0.175, 1) }));
          opacity.set(withTiming(0, { duration: 450, easing: Easing.in(Easing.quad) }));
        }
        apply(next);
      },
    }),
    [mode, scheme, reduceMotion, width, progress, opacity],
  );

  const radius = Math.hypot(Math.max(ink.x, width - ink.x), Math.max(ink.y, height - ink.y));
  const inkStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: Math.max(progress.get(), 0.001) }],
  }));

  return (
    <ThemeModeContext.Provider value={value}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ink,
          {
            backgroundColor: ink.color,
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            left: ink.x - radius,
            top: ink.y - radius,
          },
          inkStyle,
        ]}
      />
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error("ThemeModeProvider is missing");
  return context;
}

const styles = StyleSheet.create({ ink: { position: "absolute" } });
