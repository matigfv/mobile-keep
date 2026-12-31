export class SessionExpiredError extends Error {}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly detail?: string,
  ) {
    super(`HTTP ${status}`);
  }
}

export function errorKey(error: unknown) {
  if (error instanceof TypeError) return "errors.network";
  if (error instanceof HttpError && error.status === 400) return "errors.rejected";
  if (error instanceof HttpError && error.status === 403) return "errors.forbidden";
  if (error instanceof HttpError && error.status >= 500) return "errors.server";
  return "errors.unknown";
}
