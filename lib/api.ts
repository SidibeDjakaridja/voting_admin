const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  formData?: FormData;
}

export async function api<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {}, formData } = options;

  // Attach auth token if available
  let token: string | null = null;
  if (typeof window !== "undefined") {
    token = localStorage.getItem("voting_admin_token");
  }

  const isForm = !!formData;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: isForm ? formData : body ? JSON.stringify(body) : undefined,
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

    // If 401, clear session and redirect to login
    if (res.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("voting_admin_token");
      localStorage.removeItem("voting_admin_user");
      window.location.href = "/login";
    }

    throw new Error(message);
  }

  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}
