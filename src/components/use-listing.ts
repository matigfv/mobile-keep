import { useCallback, useEffect, useState } from "react";

import { errorKey, SessionExpiredError } from "@/api/errors";
import { getFavorites, getRecent, getTree, getWorkspaces, type Workspace } from "@/api/keep";
import { loadPreferences, savePreferences } from "@/api/preferences";
import type { Server } from "@/api/server";
import type { Node } from "@/api/tree";

export type Section = "files" | "recent" | "favorites";

export function useListing(server: Server, section: Section, onSessionExpired: () => void) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [workspaceId, setWorkspaceId] = useState<number | null>(null);
  const [tree, setTree] = useState<Node[]>([]);
  const [extra, setExtra] = useState<{ section: Section; nodes: Node[] }>({ section: "files", nodes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const list = await getWorkspaces(server);
        const wanted = selectedId ?? (await loadPreferences()).workspaceId;
        const current =
          list.find((w) => w.workspaceId === wanted) ?? list.find((w) => w.metadata.isDefault) ?? list[0];
        const nextTree = current ? await getTree(server, current.workspaceId) : [];
        const load = section === "recent" ? getRecent : section === "favorites" ? getFavorites : null;
        const nextExtra = current && load ? await load(server, current.workspaceId) : [];
        if (!active) return;
        setWorkspaces(list);
        setWorkspaceId(current?.workspaceId ?? null);
        setTree(nextTree);
        setExtra({ section, nodes: nextExtra });
        setError(null);
      } catch (failure) {
        if (!active) return;
        if (failure instanceof SessionExpiredError) onSessionExpired();
        else setError(errorKey(failure));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [server, section, selectedId, version, onSessionExpired]);

  const reload = useCallback(() => {
    setLoading(true);
    setVersion((current) => current + 1);
  }, []);

  const selectWorkspace = useCallback((id: number) => {
    setLoading(true);
    setTree([]);
    setSelectedId(id);
    void savePreferences({ workspaceId: id });
  }, []);

  const extraNodes = extra.section === section ? extra.nodes : [];

  return { workspaces, workspaceId, tree, extraNodes, loading, error, reload, selectWorkspace };
}
