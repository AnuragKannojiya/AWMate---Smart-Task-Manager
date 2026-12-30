import TaskItem from './TaskItem'

export default function TaskList({ tasks, onChange }) {
  return (
    <ul className="task-list">
      {tasks.map((t) => (
        <TaskItem key={t.id} task={t} onChange={onChange} />
      ))}
    </ul>
  )
}