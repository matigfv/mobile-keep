import * as SecureStore from "expo-secure-store";

const SERVER_KEY = "keep-server-url";

export type OidcSettings = { issuerUrl: string; clientId: string; scope: string };

export type Server = OidcSettings & { url: string };

export function normalizeServerUrl(input: string): string | null {
  const trimmed = input.trim().replace(/\/+$/, "").replace(/\/v1$/, "");
  if (!trimmed) return null;
  const url = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return /^https?:\/\/[^\s/?#]+(\/[^\s?#]*)?$/i.test(url) ? url : null;
}

export async function fetchServer(url: string): Promise<Server> {
  const response = await fetch(`${url}/v1/public/oidc`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const settings = (await response.json()) as OidcSettings;
  if (!settings.issuerUrl) throw new Error("OIDC is not configured");
  return { ...settings, url };
}

export async function loadServer(): Promise<Server | null> {
  const raw = await SecureStore.getItemAsync(SERVER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Server;
  } catch {
    return null;
  }
}

export const saveServer = (server: Server) => SecureStore.setItemAsync(SERVER_KEY, JSON.stringify(server));

export const forgetServer = () => SecureStore.deleteItemAsync(SERVER_KEY);
