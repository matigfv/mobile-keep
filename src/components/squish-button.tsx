import type { ComponentProps } from "react";
import Animated from "react-native-reanimated";
import { Button } from "react-native-paper";

import { useSquish } from "@/components/pressable-scale";

export function SquishButton(props: ComponentProps<typeof Button>) {
  const { style, onPressIn, onPressOut } = useSquish();

  return (
    <Animated.View style={style}>
      <Button {...props} onPressIn={onPressIn} onPressOut={onPressOut} />
    </Animated.View>
  );
}
