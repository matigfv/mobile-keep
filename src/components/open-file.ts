import { getContentUriAsync } from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

const GRANT_READ_URI_PERMISSION = 1;

export const shareLocalFile = (uri: string, mimeType: string | null) =>
  Sharing.shareAsync(uri, { mimeType: mimeType ?? undefined });

export async function openLocalFile(uri: string, mimeType: string | null) {
  if (Platform.OS !== "android") return shareLocalFile(uri, mimeType);
  try {
    await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
      data: await getContentUriAsync(uri),
      type: mimeType ?? "*/*",
      flags: GRANT_READ_URI_PERMISSION,
    });
  } catch {
    await shareLocalFile(uri, mimeType);
  }
}
