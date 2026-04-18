import { api } from "@/lib/api";

export interface Configuration {
  id: number;
  libelle: string;
  amount: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function getAllConfigurations(): Promise<Configuration[]> {
  return api<Configuration[]>("/configurations/get-all-configurations");
}

export async function updateConfiguration(
  id: number,
  config: { libelle: string; amount: string }
): Promise<Configuration> {
  return api<Configuration>("/configurations/update-configuration", {
    method: "PATCH",
    body: { id: String(id), config },
  });
}
