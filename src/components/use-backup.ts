import { useEffect, useState, useSyncExternalStore } from "react";

import { backupStatus, subscribeBackup, uploadedIds } from "@/backup/run";
import { loadBackupConfig, loadSummary, type BackupConfig, type BackupSummary } from "@/backup/store";

export function useBackup(serverUrl: string) {
  const status = useSyncExternalStore(subscribeBackup, backupStatus);
  const [config, setConfig] = useState<BackupConfig | null>(null);
  const [summary, setSummary] = useState<BackupSummary | null>(null);

  const [uploaded, setUploaded] = useState(new Set<string>());

  useEffect(() => {
    let active = true;
    void Promise.all([loadBackupConfig(), loadSummary(), uploadedIds(serverUrl)]).then(([saved, last, ids]) => {
      if (!active) return;
      setConfig(saved?.serverUrl === serverUrl ? saved : null);
      setSummary(last);
      setUploaded(ids);
    });
    return () => {
      active = false;
    };
  }, [serverUrl, status]);

  return { status, config, summary, uploaded };
}
