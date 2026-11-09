import { supabase } from "@/lib/supabase";

/**
 * Slice 5: ensure every device has an anonymous Supabase user so RLS can
 * scope trips to auth.uid(). Enable "Anonymous" in Dashboard → Auth → Providers.
 */
export async function ensureAnonSession(): Promise<void> {
  const { data: existing, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) {
    console.error("[auth] getSession failed", sessionError.message);
  }

  if (existing.session) {
    return;
  }

  const { error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.error("[auth] signInAnonymously failed", error.message);
    throw error;
  }
}
