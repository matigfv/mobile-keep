import * as SecureStore from "expo-secure-store";
import { Directory, File, Paths } from "expo-file-system";

import type { Ledger } from "@/backup/plan";

const CONFIG_KEY = "keep-backup";

export type BackupConfig = {
  serverUrl: string;
  folderUri: string;
  folderName: string;
  workspaceId: number;
  enabled: boolean;
  wifiOnly?: boolean;
};

export async function loadBackupConfig(): Promise<BackupConfig | null> {
  try {
    return JSON.parse((await SecureStore.getItemAsync(CONFIG_KEY)) ?? "null") as BackupConfig | null;
  } catch {
    return null;
  }
}

export async function saveBackupConfig(config: BackupConfig) {
  await SecureStore.setItemAsync(CONFIG_KEY, JSON.stringify(config));
}

const ledgerFile = () => new File(new Directory(Paths.document), "backup-ledger.json");

export async function loadLedger(target: string): Promise<Ledger> {
  try {
    const file = ledgerFile();
    if (!file.exists) return {};
    const saved = JSON.parse(await file.text()) as { target: string; entries: Ledger };
    return saved.target === target ? saved.entries : {};
  } catch {
    return {};
  }
}

export function saveLedger(target: string, entries: Ledger) {
  const file = ledgerFile();
  if (!file.exists) file.create();
  file.write(JSON.stringify({ target, entries }));
}

export type BackupSummary = { at: number; uploaded: number; rejected: { name: string; reason: string }[]; failed: boolean };

const summaryFile = () => new File(new Directory(Paths.document), "backup-summary.json");

export async function loadSummary(): Promise<BackupSummary | null> {
  try {
    const file = summaryFile();
    return file.exists ? (JSON.parse(await file.text()) as BackupSummary) : null;
  } catch {
    return null;
  }
}

export function saveSummary(summary: BackupSummary) {
  const file = summaryFile();
  if (!file.exists) file.create();
  file.write(JSON.stringify(summary));
}

export function clearSummary() {
  const file = summaryFile();
  if (file.exists) file.delete();
}
