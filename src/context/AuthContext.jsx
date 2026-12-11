import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";

const AuthContext = createContext(null);

function isRecoveryUrl() {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash || "";
  const search = window.location.search || "";
  return hash.includes("type=recovery") || search.includes("type=recovery");
}

async function fetchUserProfile(userId) {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error("Profile fetch error:", error.message);
      return null;
    }
    return data ?? null;
  } catch (err) {
    console.error("Profile fetch failed:", err);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRecovery, setIsRecovery] = useState(() => isRecoveryUrl());

  const clearRecovery = useCallback(() => {
    setIsRecovery(false);
  }, []);

  useEffect(() => {
    let active = true;

    // 1. Get session on refresh (never block auth loading on profile fetch)
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setUser(data?.session?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    // 2. Listen to auth changes (keep synchronous to avoid Supabase auth lock deadlocks)
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;
        if (event === "PASSWORD_RECOVERY") {
          setIsRecovery(true);
        } else if (event === "SIGNED_OUT") {
          setIsRecovery(false);
        }
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // 3. Load profile in a separate effect outside onAuthStateChange
  useEffect(() => {
    let active = true;
    const userId = user?.id;
    if (!userId) {
      setProfile(null);
      return;
    }

    fetchUserProfile(userId).then((fetched) => {
      if (active) setProfile(fetched);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isRecovery, clearRecovery }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
