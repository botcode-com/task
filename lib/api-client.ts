import { supabase } from "@/lib/supabase";

export class SessionExpiredError extends Error {
  constructor(message: string = "Session expired. Please log in again.") {
    super(message);
    this.name = "SessionExpiredError";
  }
}

export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
) {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new SessionExpiredError();
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${session.access_token}`);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, { ...options, headers });
}
