import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "react-native-paper";

export function SkeletonList({ label, rows = 4 }: { label: string; rows?: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.45);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    if (reduceMotion) return;
    opacity.set(withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }), -1, true));
  }, [opacity, reduceMotion]);

  return (
    <Animated.View accessible accessibilityLabel={label} style={[{ flex: 1, paddingHorizontal: 16, gap: 8 }, animated]}>
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          style={{ height: 72, borderRadius: 16, backgroundColor: theme.colors.surfaceVariant }}
        />
      ))}
    </Animated.View>
  );
}
