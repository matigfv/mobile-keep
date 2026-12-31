import { getTree } from "./keep";

jest.mock("expo-file-system", () => ({}));
jest.mock("@/api/session", () => ({ getAccessToken: async () => "token" }));

const server = { url: "https://keep.test", issuerUrl: "", scope: "" };

describe("getTree", () => {
  it("returns the contents of the root folder the server sends", async () => {
    const child = { id: "2", name: "docs", children: [], metadata: { type: "FOLDER" } };
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: "1", name: "root", children: [child], metadata: { type: "FOLDER" } }),
    });
    await expect(getTree(server, 7)).resolves.toEqual([child]);
  });
});
