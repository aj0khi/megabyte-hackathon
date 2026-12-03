/// <reference types="vite/client" />

// Injected by Hostinger's Supabase connection; optional so the game still runs without them
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_API_KEY?: string
}
