import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Supabase publishable keys are the preferred browser key. Keep anon-key
// support for projects that have not switched to the newer key format yet.
const key = publishableKey || anonKey;

export const supabase = url && key ? createClient(url, key) : null;
