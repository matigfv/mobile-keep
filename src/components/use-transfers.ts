import { useRef, useState } from "react";

import { downloadFile, uploadFile, type LocalFile } from "@/api/keep";
import type { Server } from "@/api/server";
import type { Node } from "@/api/tree";

export type UploadState = { current: number; total: number; name: string; fraction: number; folder: string };

export type Destination = { workspaceId: number; folderId: string | null; folder: string };

type Failed = { files: LocalFile[]; destination: Destination };

const isAbort = (error: unknown) => error instanceof Error && error.name === "AbortError";

export function useTransfers(
  server: Server,
  onUploaded: (folder: string) => void,
  onUploadFailed: (error: unknown, name: string) => void,
  onDownloadFailed: (error: unknown) => void,
  onSettled: () => void,
) {
  const [upload, setUpload] = useState<UploadState | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [failed, setFailed] = useState<Failed | null>(null);
  const uploadAbort = useRef<AbortController | null>(null);
  const downloadAbort = useRef<AbortController | null>(null);

  const send = async (files: LocalFile[], destination: Destination) => {
    if (uploadAbort.current) return;
    const controller = new AbortController();
    uploadAbort.current = controller;
    setFailed(null);
    let index = 0;
    try {
      for (; index < files.length; index++) {
        const state = { current: index + 1, total: files.length, name: files[index].name, folder: destination.folder };
        setUpload({ ...state, fraction: 0 });
        await uploadFile(server, files[index], destination.workspaceId, destination.folderId, {
          signal: controller.signal,
          onProgress: (fraction) => setUpload({ ...state, fraction }),
        });
      }
      onUploaded(destination.folder);
    } catch (error) {
      if (!isAbort(error)) {
        setFailed({ files: files.slice(index), destination });
        onUploadFailed(error, files[index].name);
      }
    } finally {
      uploadAbort.current = null;
      setUpload(null);
      onSettled();
    }
  };

  const download = async (node: Node, action: (uri: string) => unknown) => {
    if (downloadAbort.current) return;
    const controller = new AbortController();
    downloadAbort.current = controller;
    setOpeningId(node.id);
    try {
      const file = await downloadFile(server, node, controller.signal);
      await action(file.uri);
    } catch (error) {
      if (!isAbort(error)) onDownloadFailed(error);
    } finally {
      downloadAbort.current = null;
      setOpeningId(null);
    }
  };

  return {
    upload,
    openingId,
    failed,
    send,
    download,
    retry: () => failed && void send(failed.files, failed.destination),
    dismissFailed: () => setFailed(null),
    cancelUpload: () => uploadAbort.current?.abort(),
    cancelDownload: () => downloadAbort.current?.abort(),
  };
}
