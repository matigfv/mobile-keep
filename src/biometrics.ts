import * as LocalAuthentication from "expo-local-authentication";

export async function isBiometricAvailable() {
  const [hardware, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  return hardware && enrolled;
}

export async function authenticate(promptMessage: string, cancelLabel: string) {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel });
  return result.success;
}
