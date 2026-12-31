import type { ReactNode } from "react";
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

const SPRING = { damping: 7, stiffness: 220, mass: 0.5 };

type Props = Omit<PressableProps, "style" | "children" | "onPress"> & {
  onPress?: (event: GestureResponderEvent) => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  subtle?: boolean;
  children: ReactNode;
};

export function PressableScale({ style, containerStyle, subtle, children, hitSlop = 8, ...props }: Props) {
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scaleX: scaleX.get() }, { scaleY: scaleY.get() }] }));

  return (
    <Animated.View style={[containerStyle, animated]}>
      <Pressable
        accessibilityRole="button"
        {...props}
        hitSlop={hitSlop}
        style={style}
        onPressIn={() => {
          if (reduceMotion) return;
          scaleX.set(withTiming(subtle ? 1.03 : 1.12, { duration: 90 }));
          scaleY.set(withTiming(subtle ? 0.95 : 0.86, { duration: 90 }));
        }}
        onPressOut={() => {
          if (reduceMotion) return;
          scaleX.set(withSpring(1, SPRING));
          scaleY.set(withSpring(1, SPRING));
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
