import { Directory, File } from "expo-file-system";
import * as Network from "expo-network";

import { HttpError } from "@/api/errors";
import { createFolder, getTree, uploadFile } from "@/api/keep";
import { loadServer, type Server } from "@/api/server";
import { hasSession } from "@/api/session";
import { isFolder, type Node } from "@/api/tree";
import { allowedOn, deviceName, flatten, folderCounts, pending, rejectionReason, rejections, removable, serverName, unsupported, type LocalEntry } from "@/backup/plan";
import {
  loadBackupConfig,
  loadLedger,
  loadSummary,
  saveLedger,
  saveSummary,
  type BackupConfig,
} from "@/backup/store";

export type BackupStatus = { running: boolean; done: number; total: number; waiting: boolean };

let status: BackupStatus = { running: false, done: 0, total: 0, waiting: false };
let controller: AbortController | null = null;
const listeners = new Set<() => void>();

const publish = (change: Partial<BackupStatus>) => {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener());
};

export const backupStatus = () => status;

export const refreshBackup = () => publish({});

export const cancelBackup = () => controller?.abort();

export function subscribeBackup(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const targetOf = (server: Server, config: BackupConfig) => `${server.url}|${config.workspaceId}|${config.folderUri}`;

function scan(directory: Directory, folders: string[] = []): LocalEntry[] {
  return directory.list().flatMap((item) => {
    const name = deviceName(item.name);
    if (name.startsWith(".")) return [];
    if (item instanceof Directory) return scan(item, [...folders, name]);
    return [{ uri: item.uri, name, size: item.size ?? 0, modified: item.lastModified ?? 0, folders }];
  });
}

const childFolder = (nodes: Node[], name: string) => nodes.find((node) => isFolder(node) && node.name === name);

async function ensureFolder(server: Server, workspaceId: number, names: string[]) {
  let tree = await getTree(server, workspaceId);
  let parentId: string | null = null;
  let nodes = tree;
  for (const name of names) {
    let next = childFolder(nodes, name);
    if (!next) {
      await createFolder(server, workspaceId, parentId, name);
      tree = await getTree(server, workspaceId);
      const siblings = parentId === null ? tree : (flatten(tree).find((n) => n.id === parentId)?.children ?? []);
      next = childFolder(siblings, name);
    }
    if (!next) throw new Error(`Could not create folder ${name}`);
    parentId = next.id;
    nodes = next.children ?? [];
  }
  return parentId;
}

async function upload(server: Server, config: BackupConfig, retry: boolean, signal: AbortSignal) {
  const target = targetOf(server, config);
  const ledger = await loadLedger(target);
  const known = retry ? Object.fromEntries(Object.entries(ledger).filter(([, entry]) => entry.id)) : ledger;
  const files = scan(new Directory(config.folderUri));
  const queue = pending(files, known);
  const folderIds = new Map<string, string | null>();
  publish({ total: queue.length, done: 0 });

  for (const file of queue) {
    if (signal.aborted || !(await loadBackupConfig())?.enabled) break;
    if (!allowedOn((await Network.getNetworkStateAsync()).type, config.wifiOnly)) {
      publish({ waiting: true });
      break;
    }
    const record = (entry: { id?: string; duplicate?: boolean; reason?: string }) => {
      ledger[file.uri] = { size: file.size, modified: file.modified, ...entry };
      saveLedger(target, ledger);
    };
    if (unsupported(file.name)) {
      record({ reason: "type" });
      continue;
    }
    const names = [config.folderName, ...file.folders];
    const key = names.join("/");
    if (!folderIds.has(key)) folderIds.set(key, await ensureFolder(server, config.workspaceId, names));
    try {
      const id = await uploadFile(
        server,
        { uri: file.uri, name: file.name },
        config.workspaceId,
        folderIds.get(key) ?? null,
        { signal, onProgress: () => {} },
      );
      record({ id });
      publish({ done: status.done + 1 });
    } catch (error) {
      if (signal.aborted) break;
      if (!(error instanceof HttpError) || error.status >= 500 || error.status === 403) throw error;
      if (error.status === 409) {
        const twin = flatten(await getTree(server, config.workspaceId)).find(
          (node) => node.name === serverName(file.name) && node.metadata.size === file.size,
        );
        record({ id: twin?.id, duplicate: true });
        publish({ done: status.done + 1 });
      } else {
        record({ reason: rejectionReason(error.status, error.detail) });
      }
    }
  }
  const previous = await loadSummary();
  saveSummary({
    at: Date.now(),
    uploaded: status.done || (previous?.uploaded ?? 0),
    rejected: rejections(files, ledger),
    failed: false,
  });
}

export async function runBackup({ retry = false } = {}) {
  if (status.running) return;
  publish({ running: true, waiting: false });
  controller = new AbortController();
  try {
    const [config, server, signedIn] = await Promise.all([loadBackupConfig(), loadServer(), hasSession()]);
    if (config?.enabled && server?.url === config.serverUrl && signedIn) await upload(server, config, retry, controller.signal);
  } catch (error) {
    const previous = await loadSummary();
    saveSummary({ at: Date.now(), uploaded: status.done, rejected: previous?.rejected ?? [], failed: true });
    throw error;
  } finally {
    controller = null;
    publish({ running: false });
  }
}

export async function uploadedIds(server: string) {
  const config = await loadBackupConfig();
  if (config?.serverUrl !== server) return new Set<string>();
  const ledger = await loadLedger(`${server}|${config.workspaceId}|${config.folderUri}`);
  return new Set(Object.values(ledger).flatMap((entry) => (entry.id ? [entry.id] : [])));
}

export async function countFolder(config: BackupConfig) {
  const ledger = await loadLedger(`${config.serverUrl}|${config.workspaceId}|${config.folderUri}`);
  return folderCounts(scan(new Directory(config.folderUri)), ledger);
}

export async function findRemovable(server: Server) {
  const config = await loadBackupConfig();
  if (config?.serverUrl !== server.url) return [];
  const [ledger, tree] = await Promise.all([
    loadLedger(targetOf(server, config)),
    getTree(server, config.workspaceId),
  ]);
  return removable(scan(new Directory(config.folderUri)), ledger, tree);
}

export function freeUpSpace(files: LocalEntry[]) {
  let freed = 0;
  for (const file of files) {
    const local = new File(file.uri);
    if (!local.exists || (local.size ?? 0) !== file.size) continue;
    local.delete();
    freed += file.size;
  }
  return freed;
}
