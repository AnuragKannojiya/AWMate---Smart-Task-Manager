import { Router } from 'express'
import { body } from 'express-validator'
import { supabase, createUserClient } from '../supabase.js'
import requireAuth from '../middleware/auth.js'
import { handleValidation } from '../middleware/validate.js'

const router = Router()
const displayName = (user, email) => user?.user_metadata?.name || email.split('@')[0]

router.post(
  '/register',
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').optional().trim().isLength({ max: 80 }).withMessage('Name is too long'),
  handleValidation,
  async (req, res) => {
    const { email, password, name } = req.body

    // Created via the admin API with email_confirm: true - no confirmation email,
    // so registration works instantly even without SMTP configured.
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: name || '' },
    })
    if (createError) return res.status(400).json({ error: createError.message })

    const { data: signIn, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError || !signIn.session) {
      return res.status(500).json({ error: 'Account created but session could not be started' })
    }

    // Profile upsert runs as the user (RLS: profiles_owner_all)
    await createUserClient(signIn.session.access_token)
      .from('profiles')
      .upsert({ id: created.user.id, name: name || email.split('@')[0] })

    res.status(201).json({
      token: signIn.session.access_token,
      user: { id: created.user.id, email: created.user.email, name: displayName(created.user, created.user.email) },
    })
  }
)

router.post(
  '/login',
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation,
  async (req, res) => {
    const { email, password } = req.body
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return res.status(401).json({ error: 'Invalid email or password' })

    res.json({
      token: data.session.access_token,
      user: { id: data.user.id, email: data.user.email, name: displayName(data.user, data.user.email) },
    })
  }
)

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: { id: req.user.id, email: req.user.email, name: displayName(req.user, req.user.email) },
  })
})

// Secure logout: revokes the session server-side; the client also discards the token.
router.post('/logout', requireAuth, async (req, res) => {
  await supabase.auth.admin.signOut(req.token)
  res.json({ message: 'Logged out' })
})

export default router