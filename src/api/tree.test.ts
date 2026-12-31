import { findNode, formatSize, safeFileName, sortNodes, type Node } from "./tree";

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
