import { Router } from 'express'
import { body, param } from 'express-validator'
import { createUserClient } from '../supabase.js'
import requireAuth from '../middleware/auth.js'
import { handleValidation } from '../middleware/validate.js'

const router = Router()
router.use(requireAuth)

const PRIORITIES = ['low', 'medium', 'high']
const STATUSES = ['todo', 'in_progress', 'done']

const taskFields = [
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 200 }).withMessage('Title must be 200 characters or fewer'),
  body('description').optional().trim().isLength({ max: 2000 }).withMessage('Description is too long'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Priority must be low, medium or high'),
  body('due_date').optional({ values: 'falsy' }).isISO8601().withMessage('Due date must be a valid date'),
]

// Every query filters by user_id AND runs under the user's JWT, so RLS
// enforces ownership even if a filter were ever missed.
router.get('/', async (req, res) => {
  const db = createUserClient(req.token)
  const { data, error } = await db
    .from('tasks')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
  if (error) {
    console.error('List tasks failed:', error.message)
    return res.status(500).json({ error: 'Failed to load tasks' })
  }
  res.json(data)
})

router.post('/', taskFields, handleValidation, async (req, res) => {
  const { title, description = '', priority = 'medium', due_date = null } = req.body
  const db = createUserClient(req.token)
  const { data, error } = await db
    .from('tasks')
    .insert({ user_id: req.user.id, title, description, priority, due_date: due_date || null })
    .select()
    .single()
  if (error) {
    console.error('Create task failed:', error.message, error.details || '')
    return res.status(500).json({ error: 'Failed to create task' })
  }
  res.status(201).json(data)
})

async function findOwnedTask(db, req, res) {
  const { data, error } = await db
    .from('tasks')
    .select('id')
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .maybeSingle()
  if (error || !data) {
    res.status(404).json({ error: 'Task not found' })
    return false
  }
  return true
}

router.put('/:id', param('id').isUUID().withMessage('Invalid task id'), ...taskFields, handleValidation, async (req, res) => {
  const db = createUserClient(req.token)
  if (!(await findOwnedTask(db, req, res))) return

  const updates = {}
  for (const key of ['title', 'description', 'priority', 'due_date']) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }
  if (updates.due_date === '') updates.due_date = null
  updates.updated_at = new Date().toISOString()

  const { data, error } = await db
    .from('tasks')
    .update(updates)
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .select()
    .single()
  if (error) {
    console.error('Update task failed:', error.message)
    return res.status(500).json({ error: 'Failed to update task' })
  }
  res.json(data)
})

router.patch(
  '/:id/status',
  param('id').isUUID().withMessage('Invalid task id'),
  body('status').isIn(STATUSES).withMessage('Status must be todo, in_progress or done'),
  handleValidation,
  async (req, res) => {
    const db = createUserClient(req.token)
    if (!(await findOwnedTask(db, req, res))) return

    const { data, error } = await db
      .from('tasks')
      .update({ status: req.body.status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single()
    if (error) {
      console.error('Update status failed:', error.message)
      return res.status(500).json({ error: 'Failed to update status' })
    }
    res.json(data)
  }
)

router.delete('/:id', param('id').isUUID().withMessage('Invalid task id'), handleValidation, async (req, res) => {
  const db = createUserClient(req.token)
  if (!(await findOwnedTask(db, req, res))) return

  const { error } = await db
    .from('tasks')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
  if (error) {
    console.error('Delete task failed:', error.message)
    return res.status(500).json({ error: 'Failed to delete task' })
  }
  res.json({ message: 'Task deleted' })
})

export default router
