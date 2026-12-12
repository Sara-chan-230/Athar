export type UserRole = "helper" | "beneficiary" | "distributor";
export type HelperType = "individual" | "organization";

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
  full_name: string;
  email: string;
  role: UserRole;
  city: string;
}

export const PREVIEW_BENEFICIARY_EMAIL = "beneficiary.preview@athar.test";

export interface AuthResult {
  ok: boolean;
  message: string;
  user?: AuthUser;
}

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ?? "";

export async function loginUser(payload: LoginPayload): Promise<AuthResult> {
  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      throw new Error(data.message || "Invalid email or password.");
    }
    return { ok: true, message: data.message || "Signed in successfully." };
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

    const res = await fetch(`${API_BASE_URL}/api/register`, {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "include",
      body: formData,
    });
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      throw new Error(data.message || "Could not complete registration.");
    }
    return { ok: true, message: data.message || "Account created." };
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
    },
  };
}

const SESSION_KEY = "athar.auth.user";

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed.email || !parsed.full_name || !parsed.role) return null;
    return {
      full_name: parsed.full_name,
      email: parsed.email,
      role: parsed.role,
      city: parsed.city ?? "",
    };
  } catch {
    return null;
  }
}

export function persistAuthUser(user: AuthUser, remember: boolean): void {
  const raw = JSON.stringify(user);
  sessionStorage.setItem(SESSION_KEY, raw);
  if (remember) localStorage.setItem(SESSION_KEY, raw);
  else localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("athar-auth-change"));
}
