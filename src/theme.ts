import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";

const fonts = configureFonts({
  config: Object.fromEntries(
    Object.keys(MD3LightTheme.fonts).map((variant) => [
      variant,
      {
        fontFamily: /^(display|headline|title)/.test(variant) ? "Nunito_700Bold" : "Nunito_500Medium",
        fontWeight: "normal",
      },
    ]),
  ),
});

// Paper sizes dialog corners at 7 * roundness, which turns them into blobs.
export const dialogShape = { borderRadius: 28 };

type Palette = {
  text: string;
  background: string;
  backgroundElement: string;
  backgroundSelected: string;
  textSecondary: string;
  accent: string;
};

const themed = (base: MD3Theme, palette: Palette): MD3Theme => ({
  ...base,
  fonts,
  roundness: 14,
  colors: {
    ...base.colors,
    primary: palette.accent,
    onPrimary: palette.background,
    primaryContainer: palette.accent,
    onPrimaryContainer: palette.background,
    secondaryContainer: palette.backgroundSelected,
    onSecondaryContainer: palette.text,
    background: palette.background,
    surface: palette.background,
    onBackground: palette.text,
    onSurface: palette.text,
    surfaceVariant: palette.backgroundElement,
    onSurfaceVariant: palette.textSecondary,
    outline: palette.textSecondary,
    outlineVariant: palette.backgroundSelected,
    elevation: {
      level0: "transparent",
      level1: palette.backgroundElement,
      level2: palette.backgroundElement,
      level3: palette.backgroundElement,
      level4: palette.backgroundElement,
      level5: palette.backgroundElement,
    },
  },
});

export const lightTheme = themed(MD3LightTheme, {
  text: "#000000",
  background: "#ffffff",
  backgroundElement: "#F0F0F3",
  backgroundSelected: "#E0E1E6",
  textSecondary: "#60646C",
  accent: "#12294B",
});

export const darkTheme = themed(MD3DarkTheme, {
  text: "#ffffff",
  background: "#000000",
  backgroundElement: "#212225",
  backgroundSelected: "#2E3135",
  textSecondary: "#B0B4BA",
  accent: "#8FD1F5",
});
