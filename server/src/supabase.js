import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

// Admin client - used only for auth management (createUser, signOut, getUser).
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

// Per-request client that acts AS the user (their JWT), so Row Level Security
// enforces ownership in the database itself - defense in depth on top of the
// user_id filters in the API.
export const createUserClient = (token) =>
  createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  })

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env')
}
