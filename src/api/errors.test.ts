import { errorKey, HttpError } from "./errors";

describe("errorKey", () => {
  it("names the cause", () => {
    expect(errorKey(new TypeError("Network request failed"))).toBe("errors.network");
    expect(errorKey(new HttpError(403))).toBe("errors.forbidden");
    expect(errorKey(new HttpError(502))).toBe("errors.server");
    expect(errorKey(new HttpError(404))).toBe("errors.unknown");
    expect(errorKey(new HttpError(400))).toBe("errors.rejected");
  });
});
