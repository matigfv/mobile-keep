export function redirectSystemPath({ path }: { path: string }) {
  return path.includes("dataUrl=") ? "/" : path;
}
