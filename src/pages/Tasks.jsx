import { useApp, EmptyState, TaskItem } from '../Components.jsx'
import { PRIORITIES, STATUSES, TASK_SORTS } from '../api.js'
import './Tasks.css'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }
const STATUS_ORDER = { 'in-progress': 0, todo: 1, done: 2 }

/* NOTE: FilterSelect does not exist in Components.jsx, so it is defined here */
function FilterSelect({ label, value, onChange, options }) {
  return (
    <select className="select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}

function getVisibleTasks(tasks, filters) {
  const query = filters.search.trim().toLowerCase()
  const byDue = (a, b) => a.dueDate.localeCompare(b.dueDate)
  const sorters = {
    'due-asc': byDue,
    'due-desc': (a, b) => byDue(b, a),
    priority: (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byDue(a, b),
    status: (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || byDue(a, b),
    title: (a, b) => a.title.localeCompare(b.title),
  }

  return tasks
    .filter((t) =>
      (!query || t.title.toLowerCase().includes(query) || (t.description || '').toLowerCase().includes(query)) &&
      (filters.status === 'all' || t.status === filters.status) &&
      (filters.priority === 'all' || t.priority === filters.priority) &&
      (filters.courseId === 'all' || t.courseId === filters.courseId),
    )
    .sort(sorters[filters.sort] || byDue)
}

export default function Tasks() {
  const { tasks, courses, filters, setFilters, openTaskModal, openCourseModal } = useApp()
  const visible = getVisibleTasks(tasks, filters)

  const setFilter = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))
  const clearFilters = () =>
    setFilters((f) => ({ search: '', status: 'all', priority: 'all', courseId: 'all', sort: f.sort }))

  let content
  if (!tasks.length) {
    content = (
      <EmptyState title="No tasks yet" text={courses.length ? 'Add a task to get started.' : 'Create a course first, then add tasks to it.'}>
        {courses.length ? (
          <button type="button" className="btn btn-primary" onClick={() => openTaskModal()}>+ Add Task</button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => openCourseModal()}>+ Add Course</button>
        )}
      </EmptyState>
    )
  } else if (!visible.length) {
    content = (
      <EmptyState title="No tasks match your filters" text="Try a different search or clear the filters.">
        <button type="button" className="btn" onClick={clearFilters}>Clear filters</button>
      </EmptyState>
    )
  } else {
    content = (
      <ul className="task-list">
        {visible.map((t) => <TaskItem key={t.id} task={t} />)}
      </ul>
    )
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="muted">Showing {visible.length} of {tasks.length} tasks</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openTaskModal()}>+ Add Task</button>
      </div>

      <div className="toolbar" role="search">
        <input
          className="input search" type="search" placeholder="Search tasks…" aria-label="Search tasks"
          value={filters.search} onChange={(e) => setFilter('search')(e.target.value)}
        />
        <FilterSelect
          label="Filter by course" value={filters.courseId} onChange={setFilter('courseId')}
          options={[{ value: 'all', label: 'All courses' }, ...courses.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))]}
        />
        <FilterSelect
          label="Filter by status" value={filters.status} onChange={setFilter('status')}
          options={[{ value: 'all', label: 'All statuses' }, ...STATUSES]}
        />
        <FilterSelect
          label="Filter by priority" value={filters.priority} onChange={setFilter('priority')}
          options={[{ value: 'all', label: 'All priorities' }, ...PRIORITIES]}
        />
        <FilterSelect
          label="Sort tasks" value={filters.sort} onChange={setFilter('sort')}
          options={TASK_SORTS.map((s) => ({ value: s.value, label: `Sort: ${s.label}` }))}
        />
      </div>

      {content}
    </section>
  )
}