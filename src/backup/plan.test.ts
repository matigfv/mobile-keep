import type { Node } from "@/api/tree";

import { allowedOn, deviceName, folderCounts, pending, rejectionReason, rejections, removable, serverName, unsupported, type Ledger, type LocalEntry } from "./plan";

const file = (name: string, size = 10, modified = 1): LocalEntry => ({ uri: `content://${name}`, name, size, modified, folders: [] });
const node = (id: string, size: number): Node => ({ id, name: id, type: "FILE", metadata: { size } }) as unknown as Node;

describe("pending", () => {
  it("returns new and changed files, skipping the recorded and hidden ones", () => {
    const ledger: Ledger = {
      "content://same.pdf": { size: 10, modified: 1, id: "1" },
      "content://edited.pdf": { size: 10, modified: 1, id: "2" },
    };
    const files = [file("same.pdf"), file("edited.pdf", 11, 2), file("new.pdf"), file(".nomedia")];
    expect(pending(files, ledger).map((f) => f.name)).toEqual(["edited.pdf", "new.pdf"]);
  });
});

describe("removable", () => {
  it("only offers unchanged files whose upload still exists with the same size", () => {
    const ledger: Ledger = {
      "content://kept.pdf": { size: 10, modified: 1, id: "1" },
      "content://edited.pdf": { size: 10, modified: 1, id: "1" },
      "content://trashed.pdf": { size: 10, modified: 1, id: "9" },
      "content://other-size.pdf": { size: 10, modified: 1, id: "2" },
      "content://rejected.mp4": { size: 10, modified: 1 },
      // A name clash in Keep proves nothing about the bytes, even with an id from an older ledger.
      "content://twin.pdf": { size: 10, modified: 1, id: "1", duplicate: true },
    };
    const files = ["kept.pdf", "trashed.pdf", "other-size.pdf", "rejected.mp4", "unknown.pdf", "twin.pdf"].map((n) => file(n));
    files.push(file("edited.pdf", 10, 2));
    expect(removable(files, ledger, [node("1", 10), node("2", 99)]).map((f) => f.name)).toEqual(["kept.pdf"]);
  });
});

describe("names", () => {
  it("mirrors the server naming and reads Android folder names", () => {
    expect(serverName("Scan FINAL.PDF")).toBe("Scan final.pdf");
    expect(deviceName("primary:Scans")).toBe("Scans");
    expect(deviceName("Scans")).toBe("Scans");
  });

  it("flags what the server never accepts", () => {
    expect(unsupported("a.mp4")).toBe(true);
    expect(unsupported("logo.SVG")).toBe(true);
    expect(unsupported("photo.jpg")).toBe(false);
  });
});

describe("rejections", () => {
  it("lists what never reached Keep with its reason, not duplicates already there", () => {
    const ledger: Ledger = {
      "content://ok.pdf": { size: 10, modified: 1, id: "1" },
      "content://twin.pdf": { size: 10, modified: 1, duplicate: true },
      "content://clip.mp4": { size: 10, modified: 1, reason: "type" },
    };
    const files = ["ok.pdf", "twin.pdf", "clip.mp4", "new.pdf"].map((n) => file(n));
    expect(rejections(files, ledger)).toEqual([{ name: "clip.mp4", reason: "type" }]);
  });
});

describe("allowedOn", () => {
  it("waits for WiFi unless mobile data was allowed", () => {
    expect(allowedOn("WIFI", undefined)).toBe(true);
    expect(allowedOn("ETHERNET", true)).toBe(true);
    expect(allowedOn("CELLULAR", undefined)).toBe(false);
    expect(allowedOn("CELLULAR", false)).toBe(true);
    expect(allowedOn(undefined, true)).toBe(false);
  });
});

describe("rejectionReason", () => {
  it("turns server answers into translatable reasons", () => {
    expect(rejectionReason(413)).toBe("size");
    expect(rejectionReason(400, "Ya existe un archivo con el nombre 'A.pdf' en ese destino")).toBe("name");
    expect(rejectionReason(400, "algo nuevo")).toBe("unknown");
    expect(rejectionReason(400)).toBe("unknown");
  });
});

describe("folderCounts", () => {
  it("counts what is in the folder and what of it is already in Keep", () => {
    const ledger: Ledger = {
      "content://ok.pdf": { size: 10, modified: 1, id: "1" },
      "content://twin.pdf": { size: 10, modified: 1, duplicate: true },
      "content://clip.mp4": { size: 10, modified: 1, reason: "type" },
      "content://edited.pdf": { size: 9, modified: 1, id: "2" },
    };
    const files = ["ok.pdf", "twin.pdf", "clip.mp4", "edited.pdf", "new.pdf", ".hidden"].map((n) => file(n));
    expect(folderCounts(files, ledger)).toEqual({
      total: 5,
      uploaded: 2,
      remaining: [{ name: "clip.mp4", reason: "type" }, { name: "edited.pdf" }, { name: "new.pdf" }],
    });
  });
});
