import { Directory, File, Paths, UploadType } from "expo-file-system";

import { HttpError, SessionExpiredError } from "@/api/errors";
import type { Server } from "@/api/server";
import { getAccessToken } from "@/api/session";
import { safeFileName, type Node } from "@/api/tree";

export type Workspace = { workspaceId: number; workspaceName: string; metadata: { isDefault: boolean } };

export type LocalFile = { uri: string; name: string; mimeType?: string };

async function authorization(server: Server, forceRefresh = false) {
  const token = await getAccessToken(server, forceRefresh);
  if (!token) throw new SessionExpiredError();
  return { Authorization: `Bearer ${token}` };
}

async function request(server: Server, path: string, method = "GET", body?: object) {
  const send = async (forceRefresh: boolean) =>
    fetch(`${server.url}/v1${path}`, {
      method,
      headers: {
        ...(await authorization(server, forceRefresh)),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  let response = await send(false);
  if (response.status === 401) response = await send(true);
  if (response.status === 401) throw new SessionExpiredError();
  if (!response.ok) throw new HttpError(response.status);
  return response;
}

const get = async <T>(server: Server, path: string): Promise<T> => (await request(server, path)).json() as Promise<T>;

export const createFolder = (server: Server, workspaceId: number, parentId: string | null, name: string) =>
  request(server, "/folders", "POST", { workspaceId, parentId: parentId ? Number(parentId) : null, name });

export const renameNode = (server: Server, id: string, name: string) =>
  request(server, `/folders/${id}`, "PATCH", { name });

export const setFavorite = (server: Server, id: string, favorite: boolean) =>
  request(server, `/folders/${id}/favorite`, "PATCH", { favorite });

export const deleteNode = (server: Server, id: string) => request(server, `/folders/${id}`, "DELETE");

export const restoreNode = (server: Server, id: string) => request(server, `/folders/${id}/restore`, "POST");

export type ConnectionPermission = "READ" | "READ_WRITE";

/** Another system (e.g. Movements) holding an API key, and the folders shared with it. */
export type Connection = { id: number; name: string; folders: { folderId: number }[] };

export const getConnections = (server: Server, workspaceId: number) =>
  get<Connection[]>(server, `/connections?workspaceId=${workspaceId}`);

export const shareFolder = (server: Server, workspaceId: number, id: number, folderId: string, permission: ConnectionPermission) =>
  request(server, `/connections/${id}/folders`, "POST", { workspaceId, folderId: Number(folderId), permission });

export const unshareFolder = (server: Server, workspaceId: number, id: number, folderId: string) =>
  request(server, `/connections/${id}/folders/${folderId}?workspaceId=${workspaceId}`, "DELETE");

export const getWorkspaces = (server: Server) => get<Workspace[]>(server, "/workspace");

export async function getTree(server: Server, workspaceId: number) {
  const root = await get<Node>(server, `/folders/tree?workspaceId=${workspaceId}`);
  return root.children ?? [];
}

export const getRecent = (server: Server, workspaceId: number) =>
  get<Node[]>(server, `/folders/recent?workspaceId=${workspaceId}`);

export const getFavorites = (server: Server, workspaceId: number) =>
  get<Node[]>(server, `/folders/favorites?workspaceId=${workspaceId}`);

export type SearchResult = { id: string; name: string; type: "FILE" | "FOLDER"; path: string[] };

export const searchFiles = (server: Server, workspaceId: number, query: string) =>
  get<SearchResult[]>(server, `/folders/search?workspaceId=${workspaceId}&query=${encodeURIComponent(query)}`);

export const thumbnailSource = async (server: Server, id: string) => ({
  uri: `${server.url}/v1/folders/${id}/thumbnail`,
  headers: await authorization(server),
});

function stage(folder: string, name: string) {
  const directory = new Directory(Paths.cache, folder);
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, safeFileName(name));
  if (file.exists) file.delete();
  return file;
}

function problemDetail(body: string) {
  try {
    return (JSON.parse(body) as { detail?: string }).detail;
  } catch {
    return undefined;
  }
}

export type Transfer = { signal: AbortSignal; onProgress: (fraction: number) => void };

export async function uploadFile(
  server: Server,
  local: LocalFile,
  workspaceId: number,
  parentId: string | null,
  { signal, onProgress }: Transfer,
) {
  const staged = stage("upload", local.name);
  await new File(local.uri).copy(staged);
  try {
    const result = await staged.upload(`${server.url}/v1/folders/upload`, {
      uploadType: UploadType.MULTIPART,
      fieldName: "file",
      mimeType: local.mimeType,
      parameters: { workspaceId: String(workspaceId), ...(parentId ? { parentId } : {}) },
      headers: await authorization(server),
      signal,
      onProgress: ({ bytesSent, totalBytes }) => totalBytes > 0 && onProgress(bytesSent / totalBytes),
    });
    if (result.status === 401) throw new SessionExpiredError();
    if (result.status >= 300) throw new HttpError(result.status, problemDetail(result.body));
    return String((JSON.parse(result.body) as { id: string | number }).id);
  } finally {
    staged.delete();
  }
}

export async function downloadFile(server: Server, node: Pick<Node, "id" | "name">, signal?: AbortSignal) {
  const destination = stage(`download/${node.id}`, node.name);
  return File.downloadFileAsync(`${server.url}/v1/folders/${node.id}/download`, destination, {
    headers: await authorization(server),
    idempotent: true,
    signal,
  });
}
