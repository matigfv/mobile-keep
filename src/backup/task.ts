import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { runBackup } from "@/backup/run";

const TASK = "keep-backup";

TaskManager.defineTask(TASK, async () => {
  try {
    await runBackup();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function scheduleBackup(enabled: boolean) {
  if (enabled) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
  else if (await TaskManager.isTaskRegisteredAsync(TASK)) await BackgroundTask.unregisterTaskAsync(TASK);
}
