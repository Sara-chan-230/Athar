export const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ??
  "http://localhost:8000";

export function publicStorageUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL.replace(/\/+$/, "")}/storage/${path.replace(/^\/+/, "")}`;
}

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function xsrfHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
  if (!match?.[1]) return {};
  return { "X-XSRF-TOKEN": decodeURIComponent(match[1]) };
}

export async function ensureCsrfCookie(): Promise<void> {
  await fetch(`${API_BASE_URL}/sanctum/csrf-cookie`, {
    credentials: "include",
  });
}

function extractLaravelError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const obj = data as { message?: unknown; errors?: Record<string, unknown> };
  if (obj.errors && typeof obj.errors === "object") {
    for (const val of Object.values(obj.errors)) {
      if (Array.isArray(val) && typeof val[0] === "string" && val[0].trim()) {
        return val[0];
      }
      if (typeof val === "string" && val.trim()) return val;
    }
  }
  if (typeof obj.message === "string" && obj.message.trim()) {
    return obj.message;
  }
  return fallback;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const method = options.method ?? "GET";
  if (method !== "GET") {
    await ensureCsrfCookie();
  }

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...xsrfHeaders(),
    ...(options.headers ?? {}),
  };

  if (!isFormData && options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers,
    body:
      options.body === undefined
        ? undefined
        : isFormData
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok) {
    const fallback =
      res.status === 401
        ? "Please sign in to continue."
        : res.status === 403
          ? "You do not have permission for this action."
          : `Request failed (${res.status}).`;
    throw new ApiError(extractLaravelError(parsed, fallback), res.status, parsed);
  }

  return parsed as T;
}

export interface PlatformMeta {
  campaign_categories: Array<{ id: number; name: string; slug: string }>;
  aid_categories: Array<{ id: number; name: string; slug: string }>;
  document_categories: Array<{ id: number; name: string; slug: string }>;
  community_categories: Array<{ id: number; name: string; slug: string }>;
  cities: Array<{ id: number; name: string; region_id: number | null }>;
  regions: Array<{ id: number; code: string; name: string }>;
}

let cachedMeta: PlatformMeta | null = null;

export async function fetchPlatformMeta(): Promise<PlatformMeta> {
  if (cachedMeta) return cachedMeta;
  const data = await apiRequest<PlatformMeta>("/api/meta");
  cachedMeta = data;
  return data;
}
