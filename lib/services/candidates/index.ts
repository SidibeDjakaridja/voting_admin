import { api } from "@/lib/api";

export interface Candidate {
  id: number;
  category_id: string;
  candidate_number: string;
  pseudo: string;
  image: string;
  cover: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function getAllCandidates(): Promise<Candidate[]> {
  return api<Candidate[]>("/candidates/get-all-candidates");
}

export async function createCandidate(formData: FormData): Promise<Candidate> {
  return api<Candidate>("/candidates/create-candidate", {
    method: "POST",
    formData,
  });
}

export async function updateCandidate(formData: FormData): Promise<Candidate> {
  return api<Candidate>("/candidates/update-candidate", {
    method: "PATCH",
    formData,
  });
}

export async function deactivateCandidate(id: number): Promise<Candidate> {
  return api<Candidate>("/candidates/deactivate-candidate", {
    method: "PATCH",
    body: { id: String(id) },
  });
}

export async function activateCandidate(id: number): Promise<Candidate> {
  return api<Candidate>("/candidates/activate-candidate", {
    method: "PATCH",
    body: { id: String(id) },
  });
}

export async function deleteCandidate(id: number): Promise<unknown> {
  let token: string | null = null;
  if (typeof window !== "undefined") {
    token = localStorage.getItem("voting_admin_token");
  }

  const res = await fetch("/api/candidates/delete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ id: String(id) }),
  });

  if (!res.ok) {
    const text = await res.text();
    let message = `Erreur ${res.status}`;
    try {
      const error = JSON.parse(text);
      message = error.message || error.error || message;
    } catch {
      message = text || message;
    }
    throw new Error(message);
  }

  return res.json();
}
