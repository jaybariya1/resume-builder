import { createClient } from "@supabase/supabase-js";
import { HttpError } from "../middleware/errorHandler.js";

/**
 * Factory for per-request user-scoped Supabase clients.
 * Uses ONLY SUPABASE_URL, SUPABASE_ANON_KEY, and the verified user's JWT so
 * PostgreSQL Row Level Security (`auth.uid()`) remains strictly enforced.
 * Never uses the service-role key for ordinary CRUD.
 */
export function createSupabaseUserClientFactory({ supabaseUrl, supabaseAnonKey }) {
  return function createUserClient(accessToken) {
    if (!accessToken || typeof accessToken !== "string") {
      throw new HttpError(401, "Missing user access token", "AUTH_MISSING_TOKEN");
    }

    return createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  };
}

/**
 * Translate PostgREST / PostgreSQL errors into consistent HttpError responses
 * without leaking internal SQL details.
 */
export function mapSupabaseError(
  error,
  { notFoundCode = "NOT_FOUND", notFoundMessage = "Record not found" } = {}
) {
  const code = String(error?.code || "");

  if (code === "PGRST116") {
    return new HttpError(404, notFoundMessage, notFoundCode);
  }
  if (code === "22P02") {
    return new HttpError(400, "Invalid identifier or field value format", "INVALID_INPUT");
  }
  if (code === "23505") {
    return new HttpError(409, "A conflicting record already exists", "CONFLICT");
  }
  if (code === "23503" || code === "23514" || code === "22001") {
    return new HttpError(400, "Request data failed database validation", "INVALID_DATA");
  }
  if (code === "42501") {
    return new HttpError(403, "You do not have permission to perform this action", "FORBIDDEN");
  }

  return new HttpError(502, "Database request failed. Please try again.", "DB_ERROR");
}
