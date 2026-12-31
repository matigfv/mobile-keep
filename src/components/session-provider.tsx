import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { forgetServer, loadServer, type Server } from "@/api/server";
import { clearTokens, hasSession } from "@/api/session";

type Session = {
  loading: boolean;
  server: Server | null;
  signedIn: boolean;
  connect: (server: Server) => void;
  completeSignIn: () => void;
  signOut: () => Promise<void>;
  changeServer: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [server, setServer] = useState<Server | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        setServer(await loadServer());
        setSignedIn(await hasSession());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const completeSignIn = useCallback(() => setSignedIn(true), []);

  const signOut = useCallback(async () => {
    await clearTokens();
    setSignedIn(false);
  }, []);

  const changeServer = useCallback(async () => {
    await Promise.all([clearTokens(), forgetServer()]);
    setSignedIn(false);
    setServer(null);
  }, []);

  const value = useMemo(
    () => ({ loading, server, signedIn, connect: setServer, completeSignIn, signOut, changeServer }),
    [loading, server, signedIn, completeSignIn, signOut, changeServer],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("SessionProvider is missing");
  return session;
}
