import { createClient } from "@supabase/supabase-js"

// Vite only exposes VITE_-prefixed env vars to browser code, and bakes them in at build time
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Without keys (local dev, tests, or a failed connection) online ghosts switch off and solo play still works
export const supabase = url && anonKey ? createClient(url, anonKey) : null
