import { api } from "@/lib/api";

export interface Vote {
  id: number;
  candidate_id: string;
  phone_number: string;
  voice: string;
  amount: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function getAllVotes(): Promise<Vote[]> {
  return api<Vote[]>("/voting/get-all-voting");
}
