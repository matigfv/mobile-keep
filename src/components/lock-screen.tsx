import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { Text, useTheme } from "react-native-paper";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { authenticate } from "@/biometrics";
import { PressableScale } from "@/components/pressable-scale";

type Props = { onUnlock: () => void; onUseAnotherAccount: () => void };

export function LockScreen({ onUnlock, onUseAnotherAccount }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const prompted = useRef(false);
  const pulse = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.get() }] }));

  const unlock = async () => {
    setFailed(false);
    if (await authenticate(t("lock.prompt"), t("browser.cancel"))) onUnlock();
    else setFailed(true);
  };

  useEffect(() => {
    if (prompted.current) return;
    prompted.current = true;
    void authenticate(t("lock.prompt"), t("browser.cancel")).then((ok) => (ok ? onUnlock() : setFailed(true)));
  }, [onUnlock, t]);

  useEffect(() => {
    if (reduceMotion) return;
    const half = { duration: 900, easing: Easing.inOut(Easing.ease) };
    pulse.set(withRepeat(withSequence(withTiming(1.08, half), withTiming(1, half)), -1, true));
  }, [pulse, reduceMotion]);

  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.container}>
      <Text variant="headlineSmall">{t("lock.title")}</Text>
      <Text style={{ color: theme.colors.onSurfaceVariant }}>{t("lock.hint")}</Text>
      <PressableScale onPress={() => void unlock()} hitSlop={16} accessibilityLabel={t("lock.prompt")}>
        <Animated.View style={[styles.circle, pulseStyle, { backgroundColor: theme.colors.primary }]}>
          <Ionicons name="finger-print" size={40} color={theme.colors.onPrimary} />
        </Animated.View>
      </PressableScale>
      {failed && <Text style={{ color: theme.colors.error }}>{t("lock.failed")}</Text>}
      <PressableScale onPress={onUseAnotherAccount}>
        <Text style={{ color: theme.colors.onSurfaceVariant }}>{t("lock.otherAccount")}</Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  circle: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center", marginVertical: 16 },
});
