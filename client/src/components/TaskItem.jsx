import { useState } from 'react'
import { api } from '../api'

const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' }
const STATUS_LABEL = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' }

export default function TaskItem({ task, onChange }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    due_date: task.due_date || '',
  })

  const saveStatus = async (status) => {
    setError('')
    try {
      await api.patch('/tasks/' + task.id + '/status', { status })
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.put('/tasks/' + task.id, form)
      setEditing(false)
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = async () => {
    if (!window.confirm('Delete "' + task.title + '"?')) return
    setError('')
    try {
      await api.del('/tasks/' + task.id)
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  if (editing) {
    return (
      <li className="task card">
        <form className="task-form" onSubmit={saveEdit}>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Title"
            required
            maxLength={200}
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
            rows={2}
          />
          <div className="row">
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </div>
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button className="btn" type="submit">Save changes</button>
            <button className="btn ghost" type="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    )
  }

  const overdue =
    task.due_date && task.status !== 'done' && new Date(task.due_date) < new Date(new Date().toDateString())

  return (
    <li className="task card">
      <div className="task-main">
        <div className="task-info">
          <strong className={task.status === 'done' ? 'done-title' : ''}>{task.title}</strong>
          {task.description && <p className="muted">{task.description}</p>}
          <div className="meta">
            <span className={'badge priority-' + task.priority}>{PRIORITY_LABEL[task.priority]}</span>
            {task.due_date && (
              <span className={overdue ? 'due overdue' : 'due'}>Due {task.due_date}</span>
            )}
          </div>
        </div>
        <div className="task-actions">
          <select
            value={task.status}
            onChange={(e) => saveStatus(e.target.value)}
            className={'status-select status-' + task.status}
            aria-label="Task status"
          >
            {Object.entries(STATUS_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <button className="btn ghost small" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button className="btn danger small" onClick={remove}>
            Delete
          </button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
    </li>
  )
}