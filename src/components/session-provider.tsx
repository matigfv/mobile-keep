import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { loadPreferences } from "@/api/preferences";
import { forgetServer, loadServer, type Server } from "@/api/server";
import { clearTokens, hasSession } from "@/api/session";
import { shouldLock } from "@/api/settings-logic";
import { isBiometricAvailable } from "@/biometrics";

type Session = {
  loading: boolean;
  server: Server | null;
  signedIn: boolean;
  locked: boolean;
  unlock: () => void;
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
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        setServer(await loadServer());
        const session = await hasSession();
        const [{ lock }, available] = await Promise.all([
          loadPreferences(),
          isBiometricAvailable().catch(() => false),
        ]);
        setLocked(shouldLock({ signedIn: session, available, enabled: lock }));
        setSignedIn(session);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const unlock = useCallback(() => setLocked(false), []);
  const completeSignIn = useCallback(() => setSignedIn(true), []);

  const signOut = useCallback(async () => {
    await clearTokens();
    setLocked(false);
    setSignedIn(false);
  }, []);

  const changeServer = useCallback(async () => {
    await Promise.all([clearTokens(), forgetServer()]);
    setLocked(false);
    setSignedIn(false);
    setServer(null);
  }, []);

  const value = useMemo(
    () => ({ loading, server, signedIn, locked, unlock, connect: setServer, completeSignIn, signOut, changeServer }),
    [loading, server, signedIn, locked, unlock, completeSignIn, signOut, changeServer],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("SessionProvider is missing");
  return session;
}
