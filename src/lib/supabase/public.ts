import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Cookie-free client for reading published site content. Safe inside "use cache"
// because it never touches the request; RLS limits it to published rows.
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Public URL for a file in the `site-assets` bucket.
export function assetUrl(path: string | null | undefined) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-assets/${path.replace(/^\/+/, "")}`;
}
