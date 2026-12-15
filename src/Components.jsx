import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  apiService, loader, KEYS, COLORS, STATUSES, PRIORITIES,
  labelOf, dueText, daysUntil, addDaysISO,
} from './api.js'
import './pages/Tasks.css'

/* ============================ App state (context) ============================ */
const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const DEFAULT_FILTERS = { search: '', status: 'all', priority: 'all', courseId: 'all', sort: 'due-asc' }
const DEFAULT_COURSE_FILTERS = { search: '', semester: 'all', sort: 'name' }

function upsert(list, item) {
  const i = list.findIndex((x) => x.id === item.id)
  if (i < 0) return [...list, item]
  const next = list.slice()
  next[i] = item
  return next
}

export function AppProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const pathRef = useRef(location.pathname)
  pathRef.current = location.pathname

  const [courses, setCourses] = useState([])
  const [tasks, setTasks] = useState([])
  const [profile, setProfile] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [courseFilters, setCourseFilters] = useState(DEFAULT_COURSE_FILTERS)
  const [modal, setModal] = useState(null)
  const [toasts, setToasts] = useState([])
  const [theme, setThemeState] = useState(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))

  /* ------------------------------- toasts ------------------------------- */
  const toast = {
    show(type, message, duration) {
      const id = Math.random().toString(36).slice(2)
      setToasts((t) => [...t, { id, type, message }])
      setTimeout(() => toast.dismiss(id), duration)
    },
    dismiss(id) {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)))
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 220)
    },
    success: (m) => toast.show('success', m, 3500),
    error: (m) => toast.show('error', m, 5500),
  }

  /* run an API call, toast the outcome, never throw */
  async function run(fn, okMsg) {
    try {
      const data = await fn()
      if (okMsg) toast.success(okMsg)
      return { ok: true, data }
    } catch (error) {
      toast.error((error && error.message) || 'Something went wrong.')
      return { ok: false, error }
    }
  }

  /* ------------------------------- loading ------------------------------ */
  async function loadAll(initial) {
    try {
      const [c, t, p] = await Promise.all([apiService.courses.getAll(), apiService.tasks.getAll(), apiService.profile.get()])
      setCourses(c); setTasks(t); setProfile(p); setLoadError(null)
      if (initial) setFilters((f) => ({ ...f, sort: p.defaultSort }))
    } catch (err) {
      const msg = (err && err.message) || 'Failed to load data.'
      setLoadError(msg)
      toast.error(msg)
    } finally {
      setLoaded(true)
    }
  }
  const loadRef = useRef(loadAll)
  loadRef.current = loadAll

  useEffect(() => { loadRef.current(true) }, [])

  useEffect(() => {
    function onStorage(e) {
      if (e.key === KEYS.courses || e.key === KEYS.tasks) loadRef.current(false)
      if (e.key === KEYS.theme && e.newValue) {
        document.documentElement.dataset.theme = e.newValue
        setThemeState(e.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => { setModal(null) }, [location.pathname])

  /* -------------------------------- theme ------------------------------- */
  function setTheme(next) {
    if (next !== 'dark' && next !== 'light') return
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(KEYS.theme, next) } catch { /* ignore */ }
    setThemeState(next)
  }
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark')

  /* ------------------------------ selectors ----------------------------- */
  const courseById = (id) => courses.find((c) => c.id === id)
  function courseStats(id) {
    const list = tasks.filter((t) => t.courseId === id)
    const done = list.filter((t) => t.status === 'done').length
    return { total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 }
  }

  /* ----------------------------- modal openers -------------------------- */
  const closeModal = () => setModal(null)
  const openCourseModal = (course = null) => setModal({ type: 'course', course })
  function openTaskModal(task = null, courseId) {
    if (!courses.length) { toast.error('Create a course first — tasks belong to a course.'); return }
    setModal({ type: 'task', task, courseId })
  }
  const openConfirm = (opts) => setModal({ type: 'confirm', ...opts })

  function afterDelete(kind, id) {
    const p = pathRef.current
    if (kind === 'course' && p === `/courses/${id}`) navigate('/courses')
    if (kind === 'task' && p === `/tasks/${id}`) navigate('/tasks')
  }

  /* ------------------------------- actions ------------------------------ */
  async function saveCourse(id, data) {
    const res = await run(() => (id ? apiService.courses.update(id, data) : apiService.courses.create(data)), id ? 'Course updated' : 'Course added')
    if (res.ok) setCourses((l) => upsert(l, res.data))
    return res
  }
  async function saveTask(id, data) {
    const res = await run(() => (id ? apiService.tasks.update(id, data) : apiService.tasks.create(data)), id ? 'Task updated' : 'Task added')
    if (res.ok) setTasks((l) => upsert(l, res.data))
    return res
  }
  async function patchTask(id, partial, okMsg) {
    const res = await run(() => apiService.tasks.patch(id, partial), okMsg)
    if (res.ok) setTasks((l) => upsert(l, res.data))
    return res
  }
  const toggleTask = (t) => {
    const next = t.status === 'done' ? 'todo' : 'done'
    return patchTask(t.id, { status: next }, next === 'done' ? 'Task marked as done' : 'Task moved back to To Do')
  }
  const setTaskStatus = (t, status) => patchTask(t.id, { status }, 'Status updated to ' + labelOf(STATUSES, status))

  function confirmDeleteCourse(id) {
    const c = courseById(id)
    if (!c) return
    const n = tasks.filter((t) => t.courseId === id).length
    openConfirm({
      title: 'Delete course?',
      confirmLabel: 'Delete course',
      message: (
        <>
          This will permanently delete <strong>{c.name}</strong>
          {n ? <> and its <strong>{n}</strong> task{n === 1 ? '' : 's'}</> : null}. This action cannot be undone.
        </>
      ),
      onConfirm: async () => {
        const res = await run(() => apiService.courses.remove(id), 'Course deleted')
        if (!res.ok) return
        setCourses((l) => l.filter((x) => x.id !== id))
        setTasks((l) => l.filter((t) => t.courseId !== id))
        setFilters((f) => (f.courseId === id ? { ...f, courseId: 'all' } : f))
        afterDelete('course', id)
      },
    })
  }
  function confirmDeleteTask(id) {
    const t = tasks.find((x) => x.id === id)
    if (!t) return
    openConfirm({
      title: 'Delete task?',
      confirmLabel: 'Delete task',
      message: <>Are you sure you want to delete <strong>{t.title}</strong>? This action cannot be undone.</>,
      onConfirm: async () => {
        const res = await run(() => apiService.tasks.remove(id), 'Task deleted')
        if (!res.ok) return
        setTasks((l) => l.filter((x) => x.id !== id))
        afterDelete('task', id)
      },
    })
  }
  function confirmResetData() {
    openConfirm({
      title: 'Reset sample data?',
      confirmLabel: 'Reset data',
      message: <>This replaces <strong>all</strong> your courses and tasks with the original sample data.</>,
      onConfirm: async () => {
        const res = await run(() => apiService.resetData(), 'Sample data restored')
        if (!res.ok) return
        setCourses(res.data.courses); setTasks(res.data.tasks)
        setFilters({ ...DEFAULT_FILTERS }); setLoadError(null)
      },
    })
  }
  async function saveProfile(data) {
    const res = await run(() => apiService.profile.update(data), 'Profile saved')
    if (res.ok) { setProfile(res.data); setFilters((f) => ({ ...f, sort: res.data.defaultSort })) }
    return res
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), profile, courses, tasks }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'campus-planner-export.json'
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success('Data exported')
  }
  const reload = () => { setLoaded(false); loadAll(false) }

  const value = {
    courses, tasks, profile, loaded, loadError, reload,
    filters, setFilters, courseFilters, setCourseFilters,
    theme, setTheme, toggleTheme, toast, toasts,
    modal, closeModal, openCourseModal, openTaskModal,
    courseById, courseStats,
    setCourses, setTasks,
    saveCourse, saveTask, patchTask, toggleTask, setTaskStatus,
    confirmDeleteCourse, confirmDeleteTask, confirmResetData,
    saveProfile, exportData,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

/* true while any API request is in flight */
export function useLoading() {
  const [busy, setBusy] = useState(false)
  useEffect(() => loader.subscribe(setBusy), [])
  return busy
}

/* ============================== Small components ============================= */
export function EmptyState({ title, text, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  )
}

export const LoadingState = ({ text }) => (
  <div className="empty">
    <div className="spinner lg" />
    <p>{text}</p>
  </div>
)

export function StatCard({ label, value, hint, tone }) {
  return (
    <div className={'card stat' + (tone ? ' tone-' + tone : '')}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      <div className="hint">{hint}</div>
    </div>
  )
}

export function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((it, i) =>
        i === items.length - 1 ? (
          <span key={i} aria-current="page">{it.label}</span>
        ) : (
          <span key={i} style={{ display: 'contents' }}>
            <Link to={it.to}>{it.label}</Link>
            <span aria-hidden="true">/</span>
          </span>
        ),
      )}
    </nav>
  )
}

export const PriorityBadge = ({ priority }) => (
  <span className={`badge badge-${priority}`}>{labelOf(PRIORITIES, priority)} priority</span>
)
export const StatusBadge = ({ status }) => (
  <span className={`badge status-${status}`}>{labelOf(STATUSES, status)}</span>
)

export function TaskItem({ task: t }) {
  const { courseById, toggleTask, setTaskStatus, openTaskModal, confirmDeleteTask } = useApp()
  const [busy, setBusy] = useState(false)
  const c = courseById(t.courseId)
  const done = t.status === 'done'
  const overdue = !done && daysUntil(t.dueDate) < 0
  const guard = async (fn) => { setBusy(true); await fn(); setBusy(false) }

  return (
    <li className={'task' + (done ? ' is-done' : '')} style={{ '--course': c ? c.color : '#98a2b3' }}>
      <button
        type="button" className="check" disabled={busy} aria-pressed={done}
        aria-label={(done ? 'Mark as to do: ' : 'Mark as completed: ') + t.title}
        onClick={() => guard(() => toggleTask(t))}
      >✓</button>
      <div className="task-main">
        <div className="task-title"><Link className="link" to={`/tasks/${t.id}`}>{t.title}</Link></div>
        {t.description && <div className="task-desc">{t.description}</div>}
        <div className="task-meta">
          <Link className="chip" to={c ? `/courses/${c.id}` : '/courses'}><i />{c ? c.code : 'Unknown'}</Link>
          <span className={'due' + (overdue ? ' overdue' : '')}>{dueText(t)}</span>
          <span className={`badge badge-${t.priority}`}>{labelOf(PRIORITIES, t.priority)}</span>
        </div>
      </div>
      <div className="task-actions">
        <select
          className="select-sm" value={t.status} disabled={busy} aria-label={`Status for ${t.title}`}
          onChange={(e) => guard(() => setTaskStatus(t, e.target.value))}
        >
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <button className="btn btn-sm" onClick={() => openTaskModal(t)} aria-label={`Edit ${t.title}`}>Edit</button>
        <button className="btn btn-sm btn-ghost-danger" onClick={() => confirmDeleteTask(t.id)} aria-label={`Delete ${t.title}`}>Delete</button>
      </div>
    </li>
  )
}

export function Field({ label, id, optional, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <> <span className="muted">(optional)</span></>}</label>
      {children}
    </div>
  )
}

/* ================================== Modals ================================== */
function Modal({ title, size = 'md', role = 'dialog', focus = 'input[type="text"]', onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    document.body.classList.add('modal-open')
    const dlg = ref.current
    const first = dlg.querySelector(focus)
    if (first) first.focus()
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab') return
      const items = [...dlg.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled])')]
      if (!items.length) return
      const a = items[0], z = items[items.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-open')
      if (previous && previous.isConnected && previous.focus) previous.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`modal modal-${size}`} role={role} aria-modal="true" aria-labelledby="modal-title" ref={ref}>
        <header className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close dialog" onClick={onClose}>×</button>
        </header>
        {children}
      </div>
    </div>
  )
}

function SubmitButton({ busy, label }) {
  return (
    <button type="submit" className="btn btn-primary" disabled={busy}>
      {busy ? <><span className="spinner" /> Saving…</> : label}
    </button>
  )
}

function CourseFormModal({ course, onClose }) {
  const { courses, saveCourse } = useApp()
  const [form, setForm] = useState(() => course
    ? { ...course }
    : { name: '', code: '', description: '', instructor: '', credits: 3, semester: 'Spring 2027', schedule: '', color: COLORS[courses.length % COLORS.length] })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    const res = await saveCourse(course ? course.id : null, form)
    if (res.ok) onClose()
    else { setError(res.error.message); setBusy(false) }
  }
  const label = course ? 'Save changes' : 'Add course'
  return (
    <Modal title={course ? 'Edit course' : 'Add course'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body">
          {error && <div className="form-error" role="alert">{error}</div>}
          <Field label="Course name" id="cf-name">
            <input className="input" type="text" id="cf-name" required minLength={2} maxLength={80} placeholder="e.g. Operating Systems" value={form.name} onChange={set('name')} />
          </Field>
          <div className="row">
            <Field label="Course code" id="cf-code">
              <input className="input" type="text" id="cf-code" required maxLength={12} placeholder="CS-350" value={form.code} onChange={set('code')} />
            </Field>
            <Field label="Credits" id="cf-credits">
              <input className="input" type="number" id="cf-credits" required min={1} max={6} step={1} value={form.credits} onChange={set('credits')} />
            </Field>
          </div>
          <Field label="Description" id="cf-desc" optional>
            <textarea className="textarea" id="cf-desc" maxLength={300} placeholder="Short summary of course topics and objectives…" value={form.description || ''} onChange={set('description')} />
          </Field>
          <Field label="Instructor" id="cf-instructor">
            <input className="input" type="text" id="cf-instructor" maxLength={60} placeholder="Dr. Jane Doe" value={form.instructor || ''} onChange={set('instructor')} />
          </Field>
          <div className="row">
            <Field label="Semester" id="cf-semester">
              <input className="input" type="text" id="cf-semester" maxLength={30} value={form.semester || ''} onChange={set('semester')} />
            </Field>
            <Field label="Schedule" id="cf-schedule">
              <input className="input" type="text" id="cf-schedule" maxLength={60} placeholder="Mon & Wed · 10:00" value={form.schedule || ''} onChange={set('schedule')} />
            </Field>
          </div>
          <fieldset className="field">
            <legend>Colour</legend>
            <div className="swatches">
              {COLORS.map((col) => (
                <label key={col} className="swatch" style={{ '--c': col }}>
                  <input type="radio" name="color" value={col} checked={form.color === col} onChange={set('color')} aria-label={`Colour ${col}`} />
                  <span />
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <SubmitButton busy={busy} label={label} />
        </footer>
      </form>
    </Modal>
  )
}

function TaskFormModal({ task, courseId, onClose }) {
  const { courses, filters, saveTask } = useApp()
  const [form, setForm] = useState(() => task
    ? { ...task, description: task.description || '' }
    : {
        title: '', description: '',
        courseId: courseId || (filters.courseId !== 'all' ? filters.courseId : courses[0].id),
        dueDate: addDaysISO(7), priority: 'medium', status: 'todo',
      })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    const res = await saveTask(task ? task.id : null, form)
    if (res.ok) onClose()
    else { setError(res.error.message); setBusy(false) }
  }
  const label = task ? 'Save changes' : 'Add task'
  return (
    <Modal title={task ? 'Edit task' : 'Add task'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body">
          {error && <div className="form-error" role="alert">{error}</div>}
          <Field label="Title" id="tf-title">
            <input className="input" type="text" id="tf-title" required minLength={2} maxLength={100} placeholder="e.g. Read chapter 9" value={form.title} onChange={set('title')} />
          </Field>
          <Field label="Course" id="tf-course">
            <select className="select" id="tf-course" required value={form.courseId} onChange={set('courseId')}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </Field>
          <Field label="Description" id="tf-desc" optional>
            <textarea className="textarea" id="tf-desc" maxLength={400} value={form.description} onChange={set('description')} />
          </Field>
          <div className="row">
            <Field label="Due date" id="tf-due">
              <input className="input" type="date" id="tf-due" required value={form.dueDate} onChange={set('dueDate')} />
            </Field>
            <Field label="Priority" id="tf-prio">
              <select className="select" id="tf-prio" value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Status" id="tf-status">
            <select className="select" id="tf-status" value={form.status} onChange={set('status')}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <SubmitButton busy={busy} label={label} />
        </footer>
      </form>
    </Modal>
  )
}

function ConfirmModal({ title, message, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  async function confirm() {
    if (busy) return
    setBusy(true)
    try { await onConfirm() } finally { onClose() }
  }
  return (
    <Modal title={title} size="sm" role="alertdialog" focus="[data-cancel]" onClose={onClose}>
      <div className="modal-body"><p>{message}</p></div>
      <footer className="modal-footer">
        <button type="button" className="btn" data-cancel disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={confirm}>
          {busy ? <><span className="spinner" /> Working…</> : confirmLabel}
        </button>
      </footer>
    </Modal>
  )
}

export function ModalHost() {
  const { modal, closeModal } = useApp()
  if (!modal) return null

  const content =
    modal.type === 'course' ? (
      <CourseFormModal course={modal.course} onClose={closeModal} />
    ) : modal.type === 'task' ? (
      <TaskFormModal task={modal.task} courseId={modal.courseId} onClose={closeModal} />
    ) : (
      <ConfirmModal {...modal} onClose={closeModal} />
    )

  return createPortal(content, document.body)
}

export function Toasts() {
  const { toasts, toast } = useApp()
  return createPortal(
    <div id="toast-root" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}${t.leaving ? ' leaving' : ''}`} role={t.type === 'error' ? 'alert' : 'status'}>
          <span className="toast-icon" aria-hidden="true">{t.type === 'error' ? '!' : '✓'}</span>
          <span className="toast-msg">{t.message}</span>
          <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => toast.dismiss(t.id)}>×</button>
        </div>
      ))}
    </div>,
    document.body
  )
}