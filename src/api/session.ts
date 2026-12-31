import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";

import { displayName } from "@/api/jwt";
import type { Server } from "@/api/server";

const TOKENS_KEY = "keep-tokens";
const CLIENT_ID = "keep-mobile";
const EXPIRY_BUFFER_MS = 30_000;

export const redirectUri = AuthSession.makeRedirectUri({ scheme: "keep", path: "redirect" });

type Tokens = { accessToken: string; refreshToken?: string; idToken?: string; expiresAt: number };

const toTokens = (response: AuthSession.TokenResponse, previous?: Tokens): Tokens => ({
  accessToken: response.accessToken,
  refreshToken: response.refreshToken ?? previous?.refreshToken,
  idToken: response.idToken ?? previous?.idToken,
  expiresAt: Date.now() + (response.expiresIn ?? 60) * 1000,
});

async function loadTokens(): Promise<Tokens | null> {
  const raw = await SecureStore.getItemAsync(TOKENS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Tokens;
  } catch {
    return null;
  }
}

const saveTokens = (tokens: Tokens) => SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens));

export const clearTokens = () => SecureStore.deleteItemAsync(TOKENS_KEY);

export const hasSession = async () => (await loadTokens()) !== null;

export const userName = async () => displayName((await loadTokens())?.idToken);

export async function signIn(server: Server): Promise<boolean> {
  const discovery = await AuthSession.fetchDiscoveryAsync(server.issuerUrl);
  const request = new AuthSession.AuthRequest({
    clientId: CLIENT_ID,
    redirectUri,
    scopes: [...new Set([...server.scope.split(" ").filter(Boolean), "offline_access"])],
    usePKCE: true,
  });
  const result = await request.promptAsync(discovery);
  if (result.type === "cancel" || result.type === "dismiss") return false;
  if (result.type !== "success" || !result.params.code) {
    throw new Error(result.type === "error" ? (result.error?.message ?? result.type) : result.type);
  }
  const response = await AuthSession.exchangeCodeAsync(
    {
      clientId: CLIENT_ID,
      code: result.params.code,
      redirectUri,
      extraParams: { code_verifier: request.codeVerifier ?? "" },
    },
    discovery,
  );
  await saveTokens(toTokens(response));
  return true;
}

let refreshing: Promise<string | null> | null = null;

async function refresh(server: Server, tokens: Tokens): Promise<string | null> {
  if (!tokens.refreshToken) return null;
  const discovery = await AuthSession.fetchDiscoveryAsync(server.issuerUrl);
  try {
    const response = await AuthSession.refreshAsync(
      { clientId: CLIENT_ID, refreshToken: tokens.refreshToken },
      discovery,
    );
    const next = toTokens(response, tokens);
    await saveTokens(next);
    return next.accessToken;
  } catch (error) {
    if (error instanceof AuthSession.TokenError) return null;
    throw error;
  }
}

export async function getAccessToken(server: Server, forceRefresh = false): Promise<string | null> {
  const tokens = await loadTokens();
  if (!tokens) return null;
  if (!forceRefresh && tokens.expiresAt - EXPIRY_BUFFER_MS > Date.now()) return tokens.accessToken;
  refreshing ??= refresh(server, tokens).finally(() => {
    refreshing = null;
  });
  return refreshing;
}
