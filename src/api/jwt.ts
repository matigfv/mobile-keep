type Claims = { name?: string; preferred_username?: string; email?: string };

export function displayName(idToken?: string): string {
  try {
    const payload = idToken!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = atob(payload);
    const json = decodeURIComponent(
      Array.from(bytes, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join(""),
    );
    const claims = JSON.parse(json) as Claims;
    return claims.name ?? claims.preferred_username ?? claims.email ?? "";
  } catch {
    return "";
  }
}
