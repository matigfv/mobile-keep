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

export function useSquish(subtle?: boolean) {
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: scaleX.get() }, { scaleY: scaleY.get() }] }));

  const onPressIn = () => {
    if (reduceMotion) return;
    scaleX.set(withTiming(subtle ? 1.03 : 1.12, { duration: 90 }));
    scaleY.set(withTiming(subtle ? 0.95 : 0.86, { duration: 90 }));
  };

  const onPressOut = () => {
    if (reduceMotion) return;
    scaleX.set(withSpring(1, SPRING));
    scaleY.set(withSpring(1, SPRING));
  };

  return { style, onPressIn, onPressOut };
}

export function PressableScale({ style, containerStyle, subtle, children, hitSlop = 8, ...props }: Props) {
  const squish = useSquish(subtle);

  return (
    <Animated.View style={[containerStyle, squish.style]}>
      <Pressable
        accessibilityRole="button"
        {...props}
        hitSlop={hitSlop}
        style={style}
        onPressIn={squish.onPressIn}
        onPressOut={squish.onPressOut}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
