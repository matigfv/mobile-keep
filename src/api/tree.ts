export type Node = {
  id: string;
  name: string;
  children: Node[] | null;
  metadata: {
    type: "FILE" | "FOLDER";
    size: number | null;
    contentType: string | null;
    lastModified: string;
    folderColor?: string | null;
    folderIcon?: string | null;
    favorite?: boolean;
  };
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

export function pathTo(nodes: Node[], id: string): string[] {
  for (const node of nodes) {
    if (node.id === id) return [node.id];
    const rest = pathTo(node.children ?? [], id);
    if (rest.length > 0) return [node.id, ...rest];
  }
  return [];
}

export type SortOrder = "name" | "date" | "size";

const COMPARE: Record<SortOrder, (a: Node, b: Node) => number> = {
  name: () => 0,
  date: (a, b) => b.metadata.lastModified.localeCompare(a.metadata.lastModified),
  size: (a, b) => (b.metadata.size ?? 0) - (a.metadata.size ?? 0),
};

export const sortNodes = (nodes: Node[], order: SortOrder = "name") =>
  [...nodes].sort(
    (a, b) => Number(isFolder(b)) - Number(isFolder(a)) || COMPARE[order](a, b) || a.name.localeCompare(b.name),
  );

export const safeFileName = (name: string) => name.replace(/[/\\:*?"<>|]/g, "_").trim() || "file";

export function formatSize(bytes: number | null): string {
  if (bytes === null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
}

const FOLDER_ICONS = {
  folder: "folder",
  picture: "folder-image",
  book: "book-open-variant",
  team: "account-group",
  dollar: "currency-usd",
  heart: "heart",
  rocket: "rocket-launch",
  bulb: "lightbulb",
  home: "home",
  gift: "gift",
} as const;

export const folderIcon = (key?: string | null): string => FOLDER_ICONS[key as keyof typeof FOLDER_ICONS] ?? "folder";

export function fileIcon(contentType: string | null): string {
  if (!contentType) return "file";
  if (contentType === "application/pdf") return "file-pdf-box";
  const [family] = contentType.split("/");
  if (family === "image") return "file-image";
  if (family === "video") return "file-video";
  if (family === "audio") return "file-music";
  if (contentType.includes("sheet") || contentType.includes("excel")) return "file-table";
  if (contentType.includes("zip") || contentType.includes("compressed")) return "folder-zip";
  return "file-document";
}

const THUMBNAIL_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"];

export const hasThumbnail = (node: Node) => THUMBNAIL_TYPES.includes(node.metadata.contentType ?? "");
