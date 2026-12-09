import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

/**
 * Menandakan apakah kredensial Supabase pada `.env.local` sudah diisi dengan format yang valid.
 */
export const isSupabaseConfigured =
  /^https?:\/\//i.test(supabaseUrl) &&
  supabaseAnonKey.length > 0 &&
  !supabaseUrl.includes("your-project");

/**
 * Instance Supabase client bersama.
 * Bernilai `null` jika env belum dikonfigurasi agar proses build/dev tidak crash sebelum `.env.local` diisi.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Mengembalikan Supabase client yang sudah terkonfigurasi atau melempar error yang jelas.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "Supabase belum dikonfigurasi. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diisi di .env.local."
    );
  }
  return supabase;
}
