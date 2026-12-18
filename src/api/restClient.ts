// ─── Yudo OT — REST client for the Django backend ───────────────────────────
//
// The Django server (backend/) exposes:
//   POST /api/auth/register/   → { access, refresh, user }
//   POST /api/auth/login/      → { access, refresh, user }
//   GET  /api/auth/me/         → user (Bearer required)
//   POST /api/auth/logout/     → blacklist refresh token
//   GET  /api/properties/      → property listings (search filters)
//   POST /api/bookings/        → booking request (Bearer required)
//
// Tokens are persisted in localStorage and sent as `Authorization: Bearer …`.

const API_BASE = (import.meta.env.VITE_API_BASE_URL?.trim() || "/api").replace(
  /\/$/,
  "",
);

const TOKEN_KEY = "yudo_ot_auth_tokens";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export type StoredTokens = { access: string; refresh: string };

export function getTokens(): StoredTokens | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as StoredTokens) : null;
  } catch {
    return null;
  }
}

export function saveTokens(tokens: StoredTokens) {
  localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<Response> {
  const { auth = false, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string> | undefined),
  };
  if (auth) {
    const tokens = getTokens();
    if (tokens?.access)
      finalHeaders["Authorization"] = `Bearer ${tokens.access}`;
  }
  return fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: finalHeaders,
  });
}

export async function apiJson<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const response = await apiFetch(path, options);
  const payload = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
  if (!response.ok) {
    // DRF returns field errors as {"field": ["message", …]} — flatten them
    // into a readable message so the UI shows the actual problem.
    const simple = payload.error ?? payload.detail;
    let detail: string;
    if (typeof simple === "string") {
      detail = simple;
    } else if (payload && typeof payload === "object") {
      const parts: string[] = [];
      for (const [field, value] of Object.entries(payload)) {
        const messages = Array.isArray(value) ? value : [value];
        for (const message of messages) {
          if (typeof message === "string") {
            parts.push(
              field === "detail" || field === "error"
                ? message
                : `${field}: ${message}`,
            );
          }
        }
      }
      detail = parts.join(" · ") || `Request failed (${response.status}).`;
    } else {
      detail = `Request failed (${response.status}).`;
    }
    throw new ApiError(detail, response.status);
  }
  return payload as T;
}
