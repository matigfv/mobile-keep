import * as SecureStore from "expo-secure-store";

import type { Language } from "@/api/settings-logic";
import type { SortOrder } from "@/api/tree";

const KEY = "keep-preferences";

export type Preferences = {
  workspaceId?: number;
  sort?: SortOrder;
  theme?: "light" | "dark" | "system";
  language?: Language;
  lock?: boolean;
};

export async function loadPreferences(): Promise<Preferences> {
  try {
    return JSON.parse((await SecureStore.getItemAsync(KEY)) ?? "{}") as Preferences;
  } catch {
    return {};
  }
}

export async function savePreferences(change: Preferences) {
  await SecureStore.setItemAsync(KEY, JSON.stringify({ ...(await loadPreferences()), ...change }));
}
