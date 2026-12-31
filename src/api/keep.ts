import { Directory, File, Paths, UploadType } from "expo-file-system";

import type { Server } from "@/api/server";
import { getAccessToken } from "@/api/session";
import { safeFileName, type Node } from "@/api/tree";

export class SessionExpiredError extends Error {}

export type Workspace = { workspaceId: number; workspaceName: string; metadata: { isDefault: boolean } };

export type LocalFile = { uri: string; name: string; mimeType?: string };

async function authorization(server: Server, forceRefresh = false) {
  const token = await getAccessToken(server, forceRefresh);
  if (!token) throw new SessionExpiredError();
  return { Authorization: `Bearer ${token}` };
}

async function get<T>(server: Server, path: string): Promise<T> {
  let response = await fetch(`${server.url}/v1${path}`, { headers: await authorization(server) });
  if (response.status === 401) {
    response = await fetch(`${server.url}/v1${path}`, { headers: await authorization(server, true) });
  }
  if (response.status === 401) throw new SessionExpiredError();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

export const getWorkspaces = (server: Server) => get<Workspace[]>(server, "/workspace");

export async function getTree(server: Server, workspaceId: number) {
  const root = await get<Node>(server, `/folders/tree?workspaceId=${workspaceId}`);
  return root.children ?? [];
}

function stage(folder: string, name: string) {
  const directory = new Directory(Paths.cache, folder);
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, safeFileName(name));
  if (file.exists) file.delete();
  return file;
}

export async function uploadFile(server: Server, local: LocalFile, workspaceId: number, parentId: string | null) {
  const staged = stage("upload", local.name);
  await new File(local.uri).copy(staged);
  try {
    const result = await staged.upload(`${server.url}/v1/folders/upload`, {
      uploadType: UploadType.MULTIPART,
      fieldName: "file",
      mimeType: local.mimeType,
      parameters: { workspaceId: String(workspaceId), ...(parentId ? { parentId } : {}) },
      headers: await authorization(server),
    });
    if (result.status === 401) throw new SessionExpiredError();
    if (result.status >= 300) throw new Error(`HTTP ${result.status}`);
  } finally {
    staged.delete();
  }
}

export async function downloadFile(server: Server, node: Node) {
  const destination = stage(`download/${node.id}`, node.name);
  return File.downloadFileAsync(`${server.url}/v1/folders/${node.id}/download`, destination, {
    headers: await authorization(server),
    idempotent: true,
  });
}
