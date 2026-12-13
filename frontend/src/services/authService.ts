export type UserRole = "admin" | "helper" | "beneficiary" | "distributor";
export type HelperType = "individual" | "organization";

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "distributor":
      return "/distributor";
    case "beneficiary":
      return "/beneficiary";
    case "helper":
      return "/helper";
  }
}

export function getProfilePath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin/settings";
    case "distributor":
      return "/distributor/profile";
    case "beneficiary":
      return "/beneficiary/profile";
    case "helper":
      return "/helper/profile";
  }
}

export interface LoginPayload {
  email: string;
  password: string;
  remember: boolean;
}

export interface RegisterCommonPayload {
  role: UserRole;
  full_name: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  avatar?: File | null;
}

export interface RegisterHelperPayload extends RegisterCommonPayload {
  role: "helper";
  helper_type: HelperType;
  organization_name?: string;
  bio?: string;
}

export interface RegisterBeneficiaryPayload extends RegisterCommonPayload {
  role: "beneficiary";
  address: string;
  household_size: number;
  situation: string;
  national_id?: string;
}

export type RegisterPayload = RegisterHelperPayload | RegisterBeneficiaryPayload;

export interface AuthUser {
  id?: number;
  full_name: string;
  email: string;
  role: UserRole;
  city: string;
  phone?: string;
  avatar_path?: string | null;
  status?: "active" | "suspended";
}

export const PREVIEW_BENEFICIARY_EMAIL = "beneficiary.preview@athar.test";

export interface AuthResult {
  ok: boolean;
  message: string;
  user?: AuthUser;
}

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ??
  "http://localhost:8000";

async function ensureCsrfCookie(): Promise<void> {
  if (!API_BASE_URL) return;
  await fetch(`${API_BASE_URL}/sanctum/csrf-cookie`, {
    credentials: "include",
  });
}

function xsrfHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
  if (!match?.[1]) return {};
  return { "X-XSRF-TOKEN": decodeURIComponent(match[1]) };
}

export async function apiJson(path: string, init: RequestInit = {}): Promise<Response> {
  if (init.method && init.method !== "GET") await ensureCsrfCookie();
  return fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...xsrfHeaders(),
      ...(init.headers ?? {}),
    },
  });
}

interface AuthApiResponse {
  message?: string;
  status?: string;
  user?: unknown;
}

function isUserRole(role: unknown): role is UserRole {
  return role === "admin" || role === "helper" || role === "beneficiary" || role === "distributor";
}

function parseAuthUser(value: unknown): AuthUser | undefined {
  if (!value || typeof value !== "object") return undefined;
  const user = value as Record<string, unknown>;
  const fullName = user.full_name ?? user.name;
  const rawRole = user.role;
  const role = rawRole === "administrator" ? "admin" : rawRole;
  if (
    typeof fullName !== "string" ||
    typeof user.email !== "string" ||
    !isUserRole(role)
  ) {
    return undefined;
  }

  return {
    id: typeof user.id === "number" ? user.id : undefined,
    full_name: fullName,
    email: user.email,
    role,
    city: typeof user.city === "string" ? user.city : "",
    phone: typeof user.phone === "string" ? user.phone : undefined,
    avatar_path: typeof user.avatar_path === "string" ? user.avatar_path : null,
    status:
      user.status === "suspended" || user.status === "disabled" || user.status === "inactive"
        ? "suspended"
        : user.status === "active"
          ? "active"
          : undefined,
  };
}

export async function loginUser(payload: LoginPayload): Promise<AuthResult> {
  if (API_BASE_URL) {
    const res = await apiJson("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as AuthApiResponse;
    if (!res.ok) {
      if (data.status === "suspended" || data.status === "disabled") {
        throw new Error("This account can't access Athar right now. Contact your system administrator.");
      }
      throw new Error(data.message || "Invalid email or password.");
    }
    return {
      ok: true,
      message: data.message || "Signed in successfully.",
      user: parseAuthUser(data.user),
    };
  }

  await new Promise((r) => setTimeout(r, 550));
  return {
    ok: true,
    message: "Welcome back to Athar.",
    user: {
      full_name: payload.email.split("@")[0] || "Member",
      email: payload.email,
      role: payload.email.toLowerCase() === PREVIEW_BENEFICIARY_EMAIL ? "beneficiary" : "helper",
      city: "Marrakech",
    },
  };
}

const INTERNAL_PREVIEW_PASSWORD = "preview";
const INTERNAL_PREVIEW_ACCOUNTS: Record<string, AuthUser> = {
  "admin.preview@athar.test": {
    full_name: "Younes Belkacem",
    email: "admin.preview@athar.test",
    role: "admin",
    city: "Rabat",
    status: "active",
  },
  "distributor.preview@athar.test": {
    full_name: "Karim Zahraoui",
    email: "distributor.preview@athar.test",
    role: "distributor",
    city: "Marrakech",
    status: "active",
  },
  "suspended.preview@athar.test": {
    full_name: "Suspended Preview",
    email: "suspended.preview@athar.test",
    role: "admin",
    city: "Rabat",
    status: "suspended",
  },
};

export function isInternalAuthPreview(): boolean {
  return !API_BASE_URL;
}

export async function loginInternalUser(payload: LoginPayload): Promise<AuthResult> {
  if (API_BASE_URL) {
    const res = await apiJson("/api/internal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as AuthApiResponse;
    if (!res.ok) {
      throw new Error(data.message || "We couldn't verify this account for internal access.");
    }
    const result: AuthResult = {
      ok: true,
      message: data.message || "Signed in to Athar internal operations.",
      user: parseAuthUser(data.user),
    };
    const user = result.user;
    if (!user || (user.role !== "admin" && user.role !== "distributor")) {
      throw new Error("We couldn't verify this account for internal access. Check your credentials or contact support.");
    }
    if (user.status === "suspended") {
      throw new Error("This account can't access Athar right now. Contact your system administrator.");
    }
    return result;
  }

  await new Promise((resolve) => setTimeout(resolve, 550));
  const user = INTERNAL_PREVIEW_ACCOUNTS[payload.email.trim().toLowerCase()];
  if (!user || payload.password !== INTERNAL_PREVIEW_PASSWORD) {
    throw new Error("We couldn't verify your credentials. Check your email and password.");
  }
  if (user.status === "suspended") {
    throw new Error("This account can't access Athar right now. Contact your system administrator.");
  }
  return { ok: true, message: "Signed in to Athar internal operations.", user };
}

export async function requestInternalPasswordReset(email: string): Promise<string> {
  if (API_BASE_URL) {
    const res = await apiJson("/api/password/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json().catch(() => ({}))) as AuthApiResponse;
    if (!res.ok) {
      throw new Error(data.message || "Could not request password recovery.");
    }
    return data.message || "If an eligible account is registered, recovery instructions have been sent.";
  }

  await new Promise((resolve) => setTimeout(resolve, 450));
  return `If an eligible internal account is registered for ${email}, recovery instructions would be sent. This local preview does not send email.`;
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResult> {
  if (API_BASE_URL) {
    const formData = new FormData();
    formData.append("role", payload.role);
    formData.append("full_name", payload.full_name);
    formData.append("email", payload.email);
    formData.append("password", payload.password);
    formData.append("phone", payload.phone);
    formData.append("city", payload.city);
    if (payload.avatar) formData.append("avatar", payload.avatar);

    if (payload.role === "helper") {
      formData.append("helper_type", payload.helper_type);
      if (payload.organization_name) {
        formData.append("organization_name", payload.organization_name);
      }
      if (payload.bio) formData.append("bio", payload.bio);
    } else {
      formData.append("address", payload.address);
      formData.append("household_size", String(payload.household_size));
      formData.append("situation", payload.situation);
      if (payload.national_id) formData.append("national_id", payload.national_id);
    }

    const res = await apiJson("/api/register", {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "include",
      body: formData,
    });
    const data = (await res.json().catch(() => ({}))) as AuthApiResponse;
    if (!res.ok) {
      throw new Error(data.message || "Could not complete registration.");
    }
    return {
      ok: true,
      message: data.message || "Account created.",
      user: parseAuthUser(data.user),
    };
  }

  await new Promise((r) => setTimeout(r, 650));
  return {
    ok: true,
    message:
      payload.role === "helper"
        ? "Your Helper account is ready."
        : "Your Beneficiary account has been submitted for verification.",
    user: {
      full_name: payload.full_name,
      email: payload.email,
      role: payload.role,
      city: payload.city,
      phone: payload.phone,
    },
  };
}

const SESSION_KEY = "athar.auth.user";

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return parseAuthUser(JSON.parse(raw)) ?? null;
  } catch {
    return null;
  }
}

export function persistAuthUser(user: AuthUser, remember: boolean): void {
  const raw = JSON.stringify(user);
  localStorage.setItem(SESSION_KEY, raw);
  sessionStorage.setItem(SESSION_KEY, raw);
  void remember;
  window.dispatchEvent(new Event("athar-auth-change"));
}

export async function clearAuthUser(): Promise<void> {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("athar-auth-change"));
  if (API_BASE_URL) {
    try {
      await apiJson("/api/logout", { method: "POST" });
    } catch {
      // Clear local state even if the backend is temporarily unavailable.
    }
  }
}

export async function syncAuthSession(): Promise<AuthUser | null> {
  if (!API_BASE_URL) return getAuthUser();
  try {
    const res = await apiJson("/api/user");
    if (!res.ok) {
      clearAuthUser();
      return null;
    }
    const data = (await res.json()) as AuthApiResponse;
    const user = parseAuthUser(data.user);
    if (!user) {
      clearAuthUser();
      return null;
    }
    persistAuthUser(user, true);
    return user;
  } catch {
    return getAuthUser();
  }
}
