import { normalizeServerUrl } from "./server";

jest.mock("expo-secure-store", () => ({}));

describe("normalizeServerUrl", () => {
  it.each([
    ["keep.example.com", "https://keep.example.com"],
    [" https://keep.example.com/v1/ ", "https://keep.example.com"],
    ["http://192.168.1.10:8093", "http://192.168.1.10:8093"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeServerUrl(input)).toBe(expected);
  });

  it.each(["", "not a url", "ftp://host"])("rejects %s", (input) => {
    expect(normalizeServerUrl(input)).toBeNull();
  });
});
