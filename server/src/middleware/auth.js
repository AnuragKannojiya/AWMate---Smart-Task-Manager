import { supabase } from '../supabase.js'

// Verifies the Supabase JWT and attaches the user to the request.
export default async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Authentication required' })

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data?.user) return res.status(401).json({ error: 'Invalid or expired session' })

  req.user = data.user
  req.token = token
  next()
}