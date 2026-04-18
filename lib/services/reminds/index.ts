import { api } from "@/lib/api";

export interface Remind {
  id: number;
  libelle: string;
  date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function getAllReminds(): Promise<Remind[]> {
  return api<Remind[]>("/reminds/get-all-reminds");
}

export async function updateRemind(
  id: number,
  config: { libelle: string; date: string }
): Promise<Remind> {
  return api<Remind>("/reminds/update-remind", {
    method: "PATCH",
    body: { id: String(id), config },
  });
}
