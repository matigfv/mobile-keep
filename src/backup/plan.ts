import type { Node } from "@/api/tree";

export type LocalEntry = { uri: string; name: string; size: number; modified: number; folders: string[] };

export type LedgerEntry = { size: number; modified: number; id?: string; duplicate?: boolean; reason?: string };

export type Ledger = Record<string, LedgerEntry>;

const unchanged = (file: LocalEntry, entry?: LedgerEntry) =>
  entry !== undefined && entry.size === file.size && entry.modified === file.modified;

export const pending = (files: LocalEntry[], ledger: Ledger) =>
  files.filter((file) => !file.name.startsWith(".") && !unchanged(file, ledger[file.uri]));

export function flatten(nodes: Node[]): Node[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children ?? [])]);
}

export function removable(files: LocalEntry[], ledger: Ledger, tree: Node[]) {
  const sizes = new Map(flatten(tree).map((node) => [String(node.id), node.metadata.size]));
  return files.filter((file) => {
    const entry = ledger[file.uri];
    return unchanged(file, entry) && !entry.duplicate && entry.id !== undefined && sizes.get(entry.id) === file.size;
  });
}

export function serverName(name: string) {
  const lower = name.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export const deviceName = (name: string) => name.split(/[:/]/).filter(Boolean).at(-1) ?? name;

export const unsupported = (name: string) => /\.(mp4|mov|mkv|avi|webm|3gp|m4v|svg)$/i.test(name);

export const rejections = (files: LocalEntry[], ledger: Ledger) =>
  files.flatMap((file) => {
    const entry = ledger[file.uri];
    if (!unchanged(file, entry) || entry.id !== undefined || entry.duplicate) return [];
    return [{ name: file.name, reason: entry.reason ?? "unknown" }];
  });

export const allowedOn = (network: string | undefined, wifiOnly = true) =>
  network !== undefined && (!wifiOnly || network === "WIFI" || network === "ETHERNET");

export function rejectionReason(status: number, detail = "") {
  if (status === 413) return "size";
  if (detail.startsWith("Ya existe")) return "name";
  return "unknown";
}

export function folderCounts(files: LocalEntry[], ledger: Ledger) {
  const visible = files.filter((file) => !file.name.startsWith("."));
  const remaining = visible.flatMap((file): { name: string; reason?: string }[] => {
    const entry = ledger[file.uri];
    if (!unchanged(file, entry)) return [{ name: file.name }];
    if (entry.id !== undefined || entry.duplicate) return [];
    return [{ name: file.name, reason: entry.reason ?? "unknown" }];
  });
  return { total: visible.length, uploaded: visible.length - remaining.length, remaining };
}
