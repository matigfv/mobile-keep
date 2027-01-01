import { useEffect, useState, useSyncExternalStore } from "react";

import { backupStatus, subscribeBackup } from "@/backup/run";
import { loadBackupConfig, loadSummary, type BackupConfig, type BackupSummary } from "@/backup/store";

export function useBackup(serverUrl: string) {
  const status = useSyncExternalStore(subscribeBackup, backupStatus);
  const [config, setConfig] = useState<BackupConfig | null>(null);
  const [summary, setSummary] = useState<BackupSummary | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadBackupConfig(), loadSummary()]).then(([saved, last]) => {
      if (!active) return;
      setConfig(saved?.serverUrl === serverUrl ? saved : null);
      setSummary(last);
    });
    return () => {
      active = false;
    };
  }, [serverUrl, status]);

  return { status, config, summary };
}
