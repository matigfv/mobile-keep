import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";
import { Text, useTheme } from "react-native-paper";

import { PressableScale } from "@/components/pressable-scale";

type IconName = ComponentProps<typeof Ionicons>["name"];

type ButtonProps = { icon: IconName; label: string; onPress: () => void };

export function HeaderButton({ icon, label, onPress }: ButtonProps) {
  const theme = useTheme();

  return (
    <PressableScale
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={{
        width: 40,
        height: 40,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.colors.surfaceVariant,
      }}
    >
      <Ionicons name={icon} size={18} color={theme.colors.onSurfaceVariant} />
    </PressableScale>
  );
}

export function Avatar({ name }: { name: string }) {
  const theme = useTheme();

  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.colors.primary,
      }}
    >
      <Text style={{ fontFamily: "Nunito_700Bold", fontSize: 18, color: theme.colors.onPrimary }}>
        {name.trim().charAt(0).toUpperCase() || "?"}
      </Text>
    </View>
  );
}

type Props = { leading: ReactNode; title: string; subtitle?: string; children?: ReactNode };

export function ScreenHeader({ leading, title, subtitle, children }: Props) {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16, paddingVertical: 12 }}>
      {leading}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={2} style={{ fontFamily: "Nunito_700Bold", fontSize: 20, lineHeight: 26 }}>
          {title}
        </Text>
        {subtitle && (
          <Text numberOfLines={2} style={{ fontSize: 14, color: theme.colors.onSurfaceVariant }}>
            {subtitle}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>{children}</View>
    </View>
  );
}
