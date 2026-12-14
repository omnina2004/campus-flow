import { Link } from 'react-router-dom'
import { useApp, StatCard, StatusBadge } from '../Components.jsx'
import { PRIORITIES, daysUntil, dueText, labelOf } from '../api.js'
import './Dashboard.css'
function fmtDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
}

export default function Dashboard() {
  const {
    courses,
    tasks,
    profile,
    courseById,
    courseStats,
    openCourseModal,
    openTaskModal,
  } = useApp()

  // 1. حسابات الإحصائيات (Stats)
  const openTasks = tasks.filter((t) => t.status !== 'done')
  const doneCount = tasks.length - openTasks.length
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0
  const win = profile ? profile.dueSoonDays : 7

  const overdueCount = openTasks.filter((t) => daysUntil(t.dueDate) < 0).length
  const dueSoonCount = openTasks.filter((t) => {
    const d = daysUntil(t.dueDate)
    return d >= 0 && d <= win
  }).length

  const totalCredits = courses.reduce((sum, c) => sum + Number(c.credits || 0), 0)
  const todoCount = tasks.filter((t) => t.status === 'todo').length
  const inProgressCount = tasks.filter((t) => t.status === 'in-progress').length

  // 2. أقرب 5 مواعيد تسليم (Upcoming deadlines)
  const upcoming = [...openTasks]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5)

  // 3. أحدث 5 مهام تم تعديلها أو إضافتها (Recently updated tasks)
  const touched = (t) => String(t.updatedAt || t.createdAt || '')
  const recent = [...tasks]
    .sort((a, b) => touched(b).localeCompare(touched(a)))
    .slice(0, 5)

  // 4. بيانات الترحيب والتاريخ في الهيدر
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const firstName = profile ? profile.name.split(/\s+/)[0] : 'there'

  return (
    <section>
      {/* الهيدر وأزرار الإضافة السريعة */}
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">
            Welcome back, {firstName} · {today}
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn" onClick={() => openCourseModal(null)}>
            + Add Course
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openTaskModal(null)}>
            + Add Task
          </button>
        </div>
      </div>

      {/* شريط كروت الإحصائيات الـ 7 */}
      <div className="stats">
        <StatCard label="Courses" value={courses.length} hint={`${totalCredits} credits total`} />
        <StatCard label="Total tasks" value={tasks.length} hint={`${openTasks.length} still open`} />
        <StatCard label="To Do" value={todoCount} hint="not started yet" />
        <StatCard label="In Progress" value={inProgressCount} hint="being worked on" />
        <StatCard label="Completed" value={doneCount} hint={`${pct}% of all tasks`} tone="success" />
        <StatCard
          label={`Due in ${win} days`}
          value={dueSoonCount}
          hint="upcoming deadlines"
          tone={dueSoonCount ? 'warn' : ''}
        />
        <StatCard
          label="Overdue"
          value={overdueCount}
          hint={overdueCount ? 'needs attention' : 'all caught up'}
          tone={overdueCount ? 'danger' : ''}
        />
      </div>

      {/* الشبكة السفلية: 3 لوحات (Panels) */}
      <div className="dash-grid">
        {/* اللوحة 1: Upcoming deadlines */}
        <div className="card panel">
          <h2>Upcoming deadlines</h2>
          {upcoming.length ? (
            <ul className="upcoming">
              {upcoming.map((t) => {
                const c = courseById(t.courseId)
                const isOverdue = daysUntil(t.dueDate) < 0
                return (
                  <li key={t.id}>
                    <Link to={`/tasks/${t.id}`}>
                      <span>
                        <span className="t">{t.title}</span>
                        <br />
                        <span className="s">
                          {c ? c.code : 'Unknown course'} · {labelOf(PRIORITIES, t.priority)} priority
                        </span>
                      </span>
                      <span className={`s${isOverdue ? ' due overdue' : ''}`}>
                        {dueText(t)}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="muted">Nothing pending — enjoy the free time!</p>
          )}
        </div>

        {/* اللوحة 2: Recently updated tasks */}
        <div className="card panel">
          <div className="panel-head">
            <h2>Recently updated tasks</h2>
            <Link className="link muted" style={{ fontSize: '13px' }} to="/tasks">
              View all
            </Link>
          </div>
          {recent.length ? (
            <ul className="upcoming">
              {recent.map((t) => {
                const c = courseById(t.courseId)
                return (
                  <li key={t.id}>
                    <Link to={`/tasks/${t.id}`}>
                      <span>
                        <span className="t">{t.title}</span>
                        <br />
                        <span className="s">
                          {c ? c.code : 'Unknown course'} · {t.updatedAt ? 'Updated ' : 'Added '}
                          {fmtDateTime(touched(t))}
                        </span>
                      </span>
                      <StatusBadge status={t.status} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="muted">No tasks yet.</p>
          )}
        </div>

        {/* اللوحة 3: Progress by course */}
        <div className="card panel">
          <h2>Progress by course</h2>
          {courses.length ? (
            courses.map((c) => {
              const s = courseStats(c.id)
              return (
                <div className="bar-row" key={c.id} style={{ '--course': c.color }}>
                  <div className="top">
                    <span>
                      <Link className="link" to={`/courses/${c.id}`}>
                        <strong>{c.code}</strong> {c.name}
                      </Link>
                    </span>
                    <span className="muted">
                      {s.done}/{s.total}
                    </span>
                  </div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-valuenow={s.pct}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-label={`${c.name} progress`}
                  >
                    <span style={{ width: `${s.pct}%` }} />
                  </div>
                </div>
              )
            })
          ) : (
            <p className="muted">No courses yet.</p>
          )}
        </div>
      </div>
    </section>
  )
}