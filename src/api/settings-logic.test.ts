import { resolveLanguage, shouldLock } from "./settings-logic";

describe("resolveLanguage", () => {
  it("prefers the stored choice, then the device, then English", () => {
    expect(resolveLanguage("es", "en")).toBe("es");
    expect(resolveLanguage(undefined, "es")).toBe("es");
    expect(resolveLanguage(undefined, "fr")).toBe("en");
    expect(resolveLanguage(undefined, null)).toBe("en");
  });
});

describe("shouldLock", () => {
  it("locks a signed-in session by default when biometrics exist", () => {
    expect(shouldLock({ signedIn: true, available: true })).toBe(true);
  });

  it("stays open when disabled, signed out or without biometrics", () => {
    expect(shouldLock({ signedIn: true, available: true, enabled: false })).toBe(false);
    expect(shouldLock({ signedIn: false, available: true })).toBe(false);
    expect(shouldLock({ signedIn: true, available: false })).toBe(false);
  });
});
