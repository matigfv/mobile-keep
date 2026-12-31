export type Language = "es" | "en";

export function resolveLanguage(stored: Language | undefined, device: string | null | undefined): Language {
  if (stored) return stored;
  return device === "es" ? "es" : "en";
}

type LockInput = { signedIn: boolean; available: boolean; enabled?: boolean };

export function shouldLock({ signedIn, available, enabled = true }: LockInput): boolean {
  return signedIn && available && enabled;
}
