import { api } from "@/lib/api";

export interface Category {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function getAllCategories(): Promise<Category[]> {
  return api<Category[]>("/categories/get-all-categories");
}

export async function createCategory(name: string): Promise<Category> {
  return api<Category>("/categories/create-category", {
    method: "POST",
    body: { category: { name } },
  });
}

export async function updateCategory(id: number, name: string): Promise<Category> {
  return api<Category>("/categories/update-category", {
    method: "PATCH",
    body: { id: String(id), category: { name } },
  });
}

export async function deactivateCategory(id: number): Promise<Category> {
  return api<Category>("/categories/deactivate-category", {
    method: "PATCH",
    body: { id },
  });
}

export async function activateCategory(id: number): Promise<Category> {
  return api<Category>("/categories/activate-category", {
    method: "PATCH",
    body: { id },
  });
}
