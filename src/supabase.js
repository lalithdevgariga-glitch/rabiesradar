import { createClient } from '@supabase/supabase-js'

// Connects to your Supabase project using the two values in .env.local
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)
