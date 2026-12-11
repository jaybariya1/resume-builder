import { useAuth } from "../context/AuthContext.jsx";

/**
 * Convenience hook returning the authenticated user and profile from AuthContext
 * without duplicating Supabase auth subscriptions or querying nonexistent columns.
 */
export function useUser() {
  const auth = useAuth();
  return {
    user: auth?.user ?? null,
    profile: auth?.profile ?? null,
    loading: auth?.loading ?? false,
  };
}
