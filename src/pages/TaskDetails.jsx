import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  useApp,
  Breadcrumbs,
  EmptyState,
  PriorityBadge,
  StatusBadge,
} from '../Components.jsx'
import {
  STATUSES,
  PRIORITIES,
  fmtDate,
  fmtDateTime,
  labelOf,
  dueText,
  daysUntil,
} from '../api.js'
import './TaskDetails.css'

export default function TaskDetails() {
  const { id } = useParams()
  const {
    tasks,
    courseById,
    setTaskStatus,
    openTaskModal,
    confirmDeleteTask,
  } = useApp()

  const [busy, setBusy] = useState(false)

  const task = tasks.find((t) => String(t.id) === String(id))

  if (!task) {
    return (
      <section className="task-details-page">
        <Breadcrumbs
          items={[
            { label: 'Dashboard', to: '/overview' },
            { label: 'Tasks', to: '/tasks' },
            { label: 'Not found' },
          ]}
        />
        <EmptyState
          title="Task not found"
          text="This task may have been deleted or the link is incorrect."
        >
          <Link className="btn btn-primary" to="/tasks">
            Back to Tasks
          </Link>
        </EmptyState>
      </section>
    )
  }

  const course = courseById(task.courseId)
  const done = task.status === 'done'
  const overdue = !done && daysUntil(task.dueDate) < 0

  const relatedTasks = tasks.filter(
    (t) => String(t.courseId) === String(task.courseId) && String(t.id) !== String(task.id)
  )

  async function handleStatusChange(nextStatus) {
    if (busy || task.status === nextStatus) return
    setBusy(true)
    await setTaskStatus(task, nextStatus)
    setBusy(false)
  }

  return (
    <section
      className="task-details-page"
      style={{ '--course': course ? course.color : '#6366f1' }}
    >
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/overview' },
          { label: 'Tasks', to: '/tasks' },
          { label: task.title },
        ]}
      />

      {/* الهيدر: الكورس، العنوان، الشارات، وأزرار Edit / Delete */}
      <header className="td-header">
        <div className="td-title-block">
          <div className="td-course-eyebrow">
            {course ? (
              <Link to={`/courses/${course.id}`} className="td-course-link">
                {course.code} · {course.name.toUpperCase()}
              </Link>
            ) : (
              <span className="muted">UNKNOWN COURSE</span>
            )}
          </div>
          <h1 className="td-title">{task.title}</h1>
          <div className="td-badges">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            <span className={`td-due${overdue ? ' overdue' : ''}`}>
              {dueText(task)}
            </span>
          </div>
        </div>

        <div className="td-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openTaskModal(task)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={() => confirmDeleteTask(task.id)}
          >
            Delete
          </button>
        </div>
      </header>

      {/* الشبكة الأساسية: عمود يسار + عمود يمين */}
      <div className="td-grid">
        {/* العمود الأيسر */}
        <div className="td-col-main">
          <div className="card td-card">
            <h2>Description</h2>
            <p className={task.description ? 'td-desc' : 'muted td-desc'}>
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="card td-card">
            <h2>Update status</h2>
            <div className="td-status-group" role="group" aria-label="Update task status">
              {STATUSES.map((s) => {
                const active = task.status === s.value
                return (
                  <button
                    key={s.value}
                    type="button"
                    disabled={busy}
                    className={`td-status-btn${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => handleStatusChange(s.value)}
                  >
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* العمود الأيمن */}
        <div className="td-col-side">
          <div className="card td-card">
            <h2>Details</h2>
            <dl className="td-details-list">
              <div className="td-detail-row">
                <dt>Course</dt>
                <dd>
                  {course ? (
                    <Link to={`/courses/${course.id}`} className="link">
                      {course.code} — {course.name}
                    </Link>
                  ) : (
                    'Unknown course'
                  )}
                </dd>
              </div>
              <div className="td-detail-row">
                <dt>Due date</dt>
                <dd>{fmtDate(task.dueDate)}</dd>
              </div>
              <div className="td-detail-row">
                <dt>Priority</dt>
                <dd>{labelOf(PRIORITIES, task.priority)}</dd>
              </div>
              <div className="td-detail-row">
                <dt>Status</dt>
                <dd>{labelOf(STATUSES, task.status)}</dd>
              </div>
              <div className="td-detail-row">
                <dt>Created</dt>
                <dd>{fmtDateTime(task.createdAt)}</dd>
              </div>
              <div className="td-detail-row">
                <dt>Last updated</dt>
                <dd>{fmtDateTime(task.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          {course && (
            <div className="card td-card">
              <h2>More in {course.code}</h2>
              {relatedTasks.length ? (
                <ul className="td-related-list">
                  {relatedTasks.map((rt) => (
                    <li key={rt.id}>
                      <Link to={`/tasks/${rt.id}`} className="td-related-item">
                        <span className="td-related-title">{rt.title}</span>
                        <StatusBadge status={rt.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
                  No other tasks in this course.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
