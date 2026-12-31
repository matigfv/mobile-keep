import { useEffect, useState } from "react";

import { errorKey, SessionExpiredError } from "@/api/errors";
import { searchFiles, type SearchResult } from "@/api/keep";
import type { Server } from "@/api/server";

const DEBOUNCE_MS = 300;

export function useSearch(server: Server, workspaceId: number | null, query: string, onSessionExpired: () => void) {
  const [found, setFound] = useState<{ key: string; results: SearchResult[]; error: string | null } | null>(null);
  const term = query.trim();
  const key = `${workspaceId}:${term}`;

  useEffect(() => {
    if (!term || workspaceId === null) return;
    let active = true;
    const timer = setTimeout(() => {
      searchFiles(server, workspaceId, term)
        .then((results) => active && setFound({ key, results, error: null }))
        .catch((failure) => {
          if (!active) return;
          if (failure instanceof SessionExpiredError) onSessionExpired();
          else setFound({ key, results: [], error: errorKey(failure) });
        });
    }, DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [server, workspaceId, term, key, onSessionExpired]);

  const current = found?.key === key ? found : null;

  return { results: current?.results ?? [], error: current?.error ?? null, searching: term !== "" && !current };
}
