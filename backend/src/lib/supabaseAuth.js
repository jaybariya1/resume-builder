import { createClient } from "@supabase/supabase-js";

/**
 * Creates a stateless Supabase Auth verifier using the project's anon key.
 * Never uses the service-role key for ordinary user JWT verification.
 */
export function createSupabaseTokenVerifier({ supabaseUrl, supabaseAnonKey }) {
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return async function verifyAccessToken(token) {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return {
        user: null,
        error: error?.message || "Invalid or expired access token",
      };
    }

    const u = data.user;
    return {
      user: {
        id: u.id,
        email: u.email ?? null,
        role: u.role ?? null,
        user_metadata: u.user_metadata ?? {},
        app_metadata: u.app_metadata ?? {},
      },
      error: null,
    };
  };
}
