export type Node = {
  id: string;
  name: string;
  children: Node[] | null;
  metadata: { type: "FILE" | "FOLDER"; size: number | null; contentType: string | null; lastModified: string };
};

export const isFolder = (node: Node) => node.metadata.type === "FOLDER";

export function findNode(nodes: Node[], id: string): Node | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children ?? [], id);
    if (found) return found;
  }
  return null;
}

export const sortNodes = (nodes: Node[]) =>
  [...nodes].sort((a, b) => Number(isFolder(b)) - Number(isFolder(a)) || a.name.localeCompare(b.name));

export const safeFileName = (name: string) => name.replace(/[/\\:*?"<>|]/g, "_").trim() || "file";

export function formatSize(bytes: number | null): string {
  if (bytes === null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
