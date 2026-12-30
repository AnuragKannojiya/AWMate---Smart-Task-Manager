import { useEffect, useState } from 'react'
import { api, getToken, setToken } from './api'
import AuthPage from './components/AuthPage'
import TaskForm from './components/TaskForm'
import TaskList from './components/TaskList'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
]

export default function App() {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(true)
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!getToken()) {
      setBooting(false)
      return
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setToken(null))
      .finally(() => setBooting(false))
  }, [])

  const refreshTasks = async () => {
    setLoading(true)
    try {
      setTasks(await api.get('/tasks'))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) refreshTasks()
  }, [user])

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (err) {
      // token is discarded client-side regardless
    }
    setToken(null)
    setUser(null)
    setTasks([])
  }

  if (booting) return <div className="page center">Loading…</div>
  if (!user) return <AuthPage onAuth={setUser} />

  const visible = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter)

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h1>Smart Task Manager</h1>
          <p className="muted">Welcome back, {user.name}</p>
        </div>
        <button className="btn ghost" onClick={logout}>
          Log out
        </button>
      </header>

      <section className="card">
        <h2>New task</h2>
        <TaskForm onCreated={(task) => setTasks((prev) => [task, ...prev])} />
      </section>

      <section>
        <div className="list-head">
          <h2>
            Your tasks {tasks.length > 0 && <span className="count">{tasks.length}</span>}
          </h2>
          <div className="filters">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={filter === f.key ? 'chip active' : 'chip'}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <p className="muted">Loading tasks…</p>
        ) : visible.length === 0 ? (
          <p className="muted empty">No tasks here yet. Add one above to get started.</p>
        ) : (
          <TaskList tasks={visible} onChange={refreshTasks} />
        )}
      </section>
    </div>
  )
}