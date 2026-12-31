import { fileIcon, findNode, folderIcon, formatDate, formatSize, pathTo, safeFileName, sortNodes, type Node, type SortOrder } from "./tree";

const node = (id: string, type: "FILE" | "FOLDER", children: Node[] | null = null): Node => ({
  id,
  name: id,
  children,
  metadata: { type, size: null, contentType: null, lastModified: "" },
});

describe("tree", () => {
  it("finds a nested folder", () => {
    const tree = [node("a", "FOLDER", [node("b", "FOLDER", [node("c", "FILE")])])];
    expect(findNode(tree, "c")?.id).toBe("c");
    expect(findNode(tree, "x")).toBeNull();
  });

  it("lists folders before files", () => {
    expect(sortNodes([node("a", "FILE"), node("z", "FOLDER")]).map((n) => n.id)).toEqual(["z", "a"]);
  });

  it("strips path characters from shared file names", () => {
    expect(safeFileName("../a:b.pdf")).toBe(".._a_b.pdf");
    expect(safeFileName("  ")).toBe("file");
  });

  it("formats sizes", () => {
    expect([formatSize(null), formatSize(10), formatSize(2048), formatSize(3 * 1024 * 1024)]).toEqual([
      "",
      "10 B",
      "2 KB",
      "3.0 MB",
    ]);
  });
});

describe("presentation", () => {
  const tree = [node("a", "FOLDER", [node("b", "FOLDER", [node("c", "FILE")])])];

  it("returns the folders that lead to a node", () => {
    expect(pathTo(tree, "b")).toEqual(["a", "b"]);
    expect(pathTo(tree, "x")).toEqual([]);
  });

  it("maps the folder icon chosen on the web", () => {
    expect([folderIcon("dollar"), folderIcon(null), folderIcon("unknown")]).toEqual([
      "currency-usd",
      "folder",
      "folder",
    ]);
  });

  it("picks a file icon by content type", () => {
    expect([fileIcon("application/pdf"), fileIcon("image/png"), fileIcon("text/plain"), fileIcon(null)]).toEqual([
      "file-pdf-box",
      "file-image",
      "file-document",
      "file",
    ]);
  });

  it("formats dates and tolerates missing ones", () => {
    expect(formatDate("2026-03-05T10:00:00", "en")).toContain("2026");
    expect(formatDate("", "en")).toBe("");
  });
});

describe("sorting", () => {
  const file = (id: string, size: number, lastModified: string): Node => ({
    ...node(id, "FILE"),
    metadata: { type: "FILE", size, contentType: null, lastModified },
  });
  const nodes = [file("b", 1, "2026-02-01"), file("a", 5, "2026-01-01"), node("z", "FOLDER")];
  const order = (by: SortOrder) => sortNodes(nodes, by).map((n) => n.id);

  it("orders by name, newest or largest, keeping folders first", () => {
    expect(order("name")).toEqual(["z", "a", "b"]);
    expect(order("date")).toEqual(["z", "b", "a"]);
    expect(order("size")).toEqual(["z", "a", "b"]);
  });
});
