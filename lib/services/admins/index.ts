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

export interface CreateAdminPayload {
  first_name: string;
  last_name: string;
  phone_number: string;
  password: string;
  email: string;
  role: string;
}

export async function createAdmin(payload: CreateAdminPayload): Promise<Admin> {
  return api<Admin>("/admins/create-admin", {
    method: "POST",
    body: payload,
  });
}

export async function getAllAdmins(): Promise<Admin[]> {
  return api<Admin[]>("/admins/get-all-admins");
}

export async function updateAdmin(
  id: number,
  user: { first_name: string; last_name: string; phone_number: string }
): Promise<Admin> {
  return api<Admin>("/admins/update-admin", {
    method: "PATCH",
    body: { id: String(id), user },
  });
}

export async function updatePassword(
  id: number,
  oldPassword: string,
  newPassword: string
): Promise<Admin> {
  return api<Admin>("/admins/update-password", {
    method: "PATCH",
    body: {
      id: String(id),
      password: {
        old_password: oldPassword,
        new_password: newPassword,
      },
    },
  });
}

export async function deactivateAdmin(id: number): Promise<Admin> {
  return api<Admin>("/admins/deactivate-admin", {
    method: "PATCH",
    body: { id: String(id) },
  });
}

export async function activateAdmin(id: number): Promise<Admin> {
  return api<Admin>("/admins/activate-admin", {
    method: "PATCH",
    body: { id: String(id) },
  });
}
