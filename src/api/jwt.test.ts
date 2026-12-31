import { displayName } from "./jwt";

const token = (claims: object) => `x.${btoa(unescape(encodeURIComponent(JSON.stringify(claims))))}.y`;

describe("displayName", () => {
  it("prefers the full name and keeps accents", () => {
    expect(displayName(token({ name: "Matías Pérez", email: "a@b.c" }))).toBe("Matías Pérez");
    expect(displayName(token({ email: "a@b.c" }))).toBe("a@b.c");
  });

  it("returns an empty name for a broken token", () => {
    expect(displayName("nope")).toBe("");
    expect(displayName(undefined)).toBe("");
  });
});
