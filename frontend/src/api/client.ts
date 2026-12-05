export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** 4xx responses are final (not-found/forbidden/validation): do not retry them. */
export function isClientError(err: unknown): boolean {
  return err instanceof ApiError && err.status >= 400 && err.status < 500;
}

/** react-query retry predicate: retry network/5xx errors a few times, never 4xx. */
export function retryUnlessClientError(count: number, err: unknown): boolean {
  return !isClientError(err) && count < 3;
}

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function csrfCookie(): string | null {
  const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Make sure the csrftoken cookie exists before an unsafe request. */
export async function ensureCsrf(): Promise<void> {
  if (csrfCookie()) return;
  await fetch("/api/auth/csrf", { credentials: "same-origin" });
}

export async function api<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const { json, headers: extra, ...rest } = init;
  const method = (rest.method ?? "GET").toUpperCase();
  const headers: Record<string, string> = { ...(extra as Record<string, string>) };
  let body = rest.body;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }
  if (UNSAFE.has(method)) {
    const token = csrfCookie();
    if (token) headers["X-CSRFToken"] = token;
  }
  const res = await fetch("/api" + path, {
    ...rest,
    method,
    body,
    headers,
    credentials: "same-origin",
  });
  if (!res.ok) {
    let code = "internal";
    try {
      const data = await res.json();
      if (data && typeof data.code === "string") code = data.code;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, code);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
