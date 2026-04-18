import { api } from "@/lib/api";

export interface Admin {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  role?: number | string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  token: string;
  admin?: Admin;
  user?: Admin;
  [key: string]: unknown;
}

export async function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  return api<LoginResponse>("/admins/login-admin", {
    method: "POST",
    body: { email, password },
  });
}

const TOKEN_KEY = "voting_admin_token";
const ADMIN_KEY = "voting_admin_user";

export function saveSession(token: string, admin: Admin) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getAdmin(): Admin | null {
  if (typeof window === "undefined") return null;
  const data = localStorage.getItem(ADMIN_KEY);
  if (!data || data === "undefined") return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_KEY);
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export function isSuperAdmin(): boolean {
  const admin = getAdmin();
  if (!admin) return false;
  return String(admin.role) === "1";
}
