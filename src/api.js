import axios from 'axios'

/* Real REST API connected to MockAPI.io via Axios */

const MOCK_API_BASE_URL = 'https://6b2175438adfc6ddf4fcd4b8.mockapi.io/api/v1'

export const KEYS = {
  profile: 'campusPlanner.profile.v1',
  fail: 'campusPlanner.simulateFailure',
  theme: 'campusPlanner.theme',
}
export const STATUSES = [
  { value: 'todo', label: 'To Do' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'done', label: 'Completed' },
]
export const PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]
export const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6']
export const LEVELS = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Graduate']
export const TASK_SORTS = [
  { value: 'due-asc', label: 'Due soonest' },
  { value: 'due-desc', label: 'Due latest' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
  { value: 'title', label: 'Title A–Z' },
]
export const LANDINGS = [
  { value: 'overview', label: 'Dashboard' },
  { value: 'courses', label: 'Courses' },
  { value: 'tasks', label: 'Tasks' },
]

/* ------------------------------- Helpers ------------------------------- */
const pad = (n) => String(n).padStart(2, '0')
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISO(new Date())
export const addDaysISO = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return toISO(d)
}
export const parseISO = (iso) => {
  const p = String(iso).split('-').map(Number)
  return new Date(p[0], p[1] - 1, p[2])
}
export const fmtDate = (iso) =>
  iso ? parseISO(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
export const fmtDateTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
export const daysUntil = (iso) => Math.round((parseISO(iso) - parseISO(todayISO())) / 86400000)
export const labelOf = (list, value) => (list.find((x) => x.value === value) || {}).label || value
export const initials = (name) => {
  const p = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!p.length) return '?'
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase()
}
export function dueText(t) {
  if (t.status === 'done') return 'Due ' + fmtDate(t.dueDate)
  const d = daysUntil(t.dueDate)
  if (d < 0) return `${Math.abs(d)} ${Math.abs(d) === 1 ? 'day' : 'days'} overdue · ${fmtDate(t.dueDate)}`
  if (d === 0) return 'Due today'
  if (d === 1) return 'Due tomorrow'
  return `Due ${fmtDate(t.dueDate)} (in ${d} days)`
}

/* ------------------------------ Sample seed ----------------------------- */
function buildSeed() {
  const courses = [
    { name: 'Human-Computer Interaction', code: 'CS-301', description: 'User-centered interface design, wireframing, heuristic evaluation, and moderated usability testing methods.', instructor: 'Dr. Amara Okafor', credits: 3, semester: 'Fall 2026', schedule: 'Mon & Wed · 10:00–11:15', color: '#6366f1' },
    { name: 'Data Structures', code: 'CS-210', description: 'Balanced search trees, priority queues, hash tables, graph traversal algorithms, and runtime complexity analysis.', instructor: 'Prof. Daniel Reyes', credits: 4, semester: 'Fall 2026', schedule: 'Tue & Thu · 09:00–10:30', color: '#0ea5e9' },
    { name: 'Database Systems', code: 'CS-340', description: 'Relational data modeling, normalization to BCNF, SQL query optimization, indexing, and transaction concurrency.', instructor: 'Dr. Mei Lin Zhao', credits: 3, semester: 'Fall 2026', schedule: 'Mon & Wed · 14:00–15:15', color: '#10b981' },
    { name: 'Software Engineering', code: 'CS-405', description: 'Agile sprint planning, modular system architecture, automated unit testing, and collaborative CI/CD workflows.', instructor: 'Prof. Samuel Adeyemi', credits: 4, semester: 'Fall 2026', schedule: 'Tue & Thu · 13:30–15:00', color: '#f59e0b' },
  ]
  const tasks = [
    { courseIdx: 0, title: 'Usability study report', description: 'Write up findings from the 6 moderated sessions, including SUS scores and severity-rated issues.', dueDate: addDaysISO(3), priority: 'high', status: 'in-progress' },
    { courseIdx: 0, title: 'Low-fidelity prototype critique', description: 'Prepare feedback for two peer teams using the "I like / I wish / What if" format.', dueDate: addDaysISO(6), priority: 'medium', status: 'todo' },
    { courseIdx: 1, title: 'Implement AVL tree', description: 'Insert, delete and rotations with unit tests. Submit via the course autograder.', dueDate: addDaysISO(2), priority: 'high', status: 'in-progress' },
    { courseIdx: 2, title: 'SQL query optimization lab', description: 'Analyse EXPLAIN plans and add indexes to bring the report queries under 200 ms.', dueDate: addDaysISO(-1), priority: 'high', status: 'todo' },
    { courseIdx: 3, title: 'Unit tests for payment module', description: 'Reach 85% branch coverage and mock the payment gateway.', dueDate: addDaysISO(1), priority: 'high', status: 'in-progress' },
  ]
  return { courses, tasks }
}

/* ------------------------------ ApiError -------------------------------- */
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/* ------------------------------- Loader --------------------------------- */
let pending = 0
const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn(pending > 0))
export const loader = {
  start() { pending++; emit() },
  stop() { pending = Math.max(0, pending - 1); emit() },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
}

/* ------------------------------ Validation ------------------------------ */
const str = (x) => String(x == null ? '' : x).trim()
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)))
const now = () => new Date().toISOString()

function validateCourse(d) {
  const v = {
    name: str(d.name),
    code: str(d.code).toUpperCase(),
    description: str(d.description),
    instructor: str(d.instructor),
    credits: d.credits ? Number(d.credits) : 3,
    semester: str(d.semester) || 'Fall 2026',
    schedule: str(d.schedule),
    color: String(d.color || COLORS[0]),
  }
  if (v.name.length < 2) throw new ApiError(422, 'Course name must be at least 2 characters.')
  if (!v.code) throw new ApiError(422, 'Course code is required.')
  if (!Number.isInteger(v.credits) || v.credits < 1 || v.credits > 6) {
    throw new ApiError(422, 'Credits must be a whole number between 1 and 6.')
  }
  return v
}

function validateTask(d) {
  const v = {
    title: str(d.title),
    description: str(d.description),
    courseId: String(d.courseId == null ? '' : d.courseId),
    dueDate: String(d.dueDate == null ? '' : d.dueDate),
    priority: String(d.priority == null ? 'medium' : d.priority),
    status: String(d.status == null ? 'todo' : d.status),
  }
  if (v.title.length < 2) throw new ApiError(422, 'Task title must be at least 2 characters.')
  if (!v.courseId) throw new ApiError(422, 'Please choose a valid course.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.dueDate) || isNaN(parseISO(v.dueDate).getTime())) {
    throw new ApiError(422, 'Please enter a valid due date.')
  }
  if (!PRIORITIES.some((p) => p.value === v.priority)) throw new ApiError(422, 'Invalid priority.')
  if (!STATUSES.some((s) => s.value === v.status)) throw new ApiError(422, 'Invalid status.')
  return v
}

const DEFAULT_PROFILE = {
  name: 'Omnia Hassan',
  email: 'omnia.hassan@university.edu',
  studentId: '20260417',
  university: 'State University',
  major: 'Computer Science',
  level: 'Year 3',
  landing: 'overview',
  defaultSort: 'due-asc',
  dueSoonDays: 7,
}

function readProfile() {
  try {
    const raw = localStorage.getItem(KEYS.profile)
    if (raw === null) return clone(DEFAULT_PROFILE)
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) }
  } catch {
    return clone(DEFAULT_PROFILE)
  }
}

function validateProfile(d) {
  const v = {
    name: str(d.name),
    email: str(d.email).toLowerCase(),
    studentId: str(d.studentId),
    university: str(d.university),
    major: str(d.major),
    level: str(d.level) || 'Year 1',
    landing: str(d.landing) || 'overview',
    defaultSort: str(d.defaultSort) || 'due-asc',
    dueSoonDays: Number(d.dueSoonDays || 7),
  }
  if (v.name.length < 2) throw new ApiError(422, 'Full name must be at least 2 characters.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) throw new ApiError(422, 'Please enter a valid email address.')
  if (!LEVELS.includes(v.level)) throw new ApiError(422, 'Invalid study level.')
  if (!LANDINGS.some((x) => x.value === v.landing)) throw new ApiError(422, 'Invalid landing page.')
  if (!TASK_SORTS.some((x) => x.value === v.defaultSort)) throw new ApiError(422, 'Invalid default sort.')
  if (!Number.isInteger(v.dueSoonDays) || v.dueSoonDays < 1 || v.dueSoonDays > 30) {
    throw new ApiError(422, 'Due-soon window must be a whole number between 1 and 30 days.')
  }
  return v
}

function simulateFailure() {
  try { return localStorage.getItem(KEYS.fail) === '1' } catch { return false }
}

/* ==================== Axios Instance & Interceptors ===================== */
const http = axios.create({
  baseURL: MOCK_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
  },
  timeout: 10000,
})

http.interceptors.request.use((config) => {
  if (simulateFailure()) {
    return Promise.reject(new ApiError(503, 'Service unavailable (simulated network failure).'))
  }
  loader.start()
  return config
})

http.interceptors.response.use(
  (response) => {
    loader.stop()
    return response.data
  },
  (error) => {
    loader.stop()
    if (error instanceof ApiError) return Promise.reject(error)
    const status = error.response?.status || 500
    const message = error.response?.data?.message || error.message || 'Network error while connecting to MockAPI.'
    return Promise.reject(new ApiError(status, message))
  }
)

/* ------------------------------ Auto-Seed ------------------------------- */
let seedingPromise = null

async function ensureRemoteSeeded() {
  if (seedingPromise) return seedingPromise
  seedingPromise = (async () => {
    const existingCourses = await http.get('/courses')
    if (Array.isArray(existingCourses) && existingCourses.length === 0) {
      await resetData()
    }
  })().finally(() => {
    seedingPromise = null
  })
  return seedingPromise
}

/* ------------------------------ apiService ------------------------------ */
const courses = {
  getAll: async () => {
    await ensureRemoteSeeded()
    return http.get('/courses')
  },
  getById: (id) => http.get(`/courses/${id}`),
  create: async (data) => {
    const v = validateCourse(data)
    const existing = await http.get('/courses')
    if (existing.some((c) => c.code.toLowerCase() === v.code.toLowerCase())) {
      throw new ApiError(409, `A course with code ${v.code} already exists.`)
    }
    return http.post('/courses', { ...v, createdAt: now(), updatedAt: now() })
  },
  update: async (id, data) => {
    const v = validateCourse(data)
    const existing = await http.get('/courses')
    if (existing.some((c) => String(c.id) !== String(id) && c.code.toLowerCase() === v.code.toLowerCase())) {
      throw new ApiError(409, `A course with code ${v.code} already exists.`)
    }
    return http.put(`/courses/${id}`, { ...v, updatedAt: now() })
  },
  remove: async (id) => {
    await http.delete(`/courses/${id}`)
    const allTasks = await http.get('/tasks')
    const related = allTasks.filter((t) => String(t.courseId) === String(id))
    await Promise.all(related.map((t) => http.delete(`/tasks/${t.id}`)))
    return { id, removedTasks: related.length }
  },
}

const tasks = {
  getAll: async () => {
    await ensureRemoteSeeded()
    return http.get('/tasks')
  },
  getById: (id) => http.get(`/tasks/${id}`),
  create: (data) => {
    const v = validateTask(data)
    return http.post('/tasks', { ...v, createdAt: now(), updatedAt: now() })
  },
  update: (id, data) => {
    const v = validateTask(data)
    return http.put(`/tasks/${id}`, { ...v, updatedAt: now() })
  },
  patch: async (id, partial) => {
    const current = await http.get(`/tasks/${id}`)
    const v = validateTask({ ...current, ...partial })
    return http.put(`/tasks/${id}`, { ...current, ...v, updatedAt: now() })
  },
  remove: (id) => http.delete(`/tasks/${id}`),
}

const profile = {
  get: async () => readProfile(),
  update: async (data) => {
    const item = { ...validateProfile(data), updatedAt: now() }
    localStorage.setItem(KEYS.profile, JSON.stringify(item))
    return item
  },
}

const resetData = async () => {
  const [oldCourses, oldTasks] = await Promise.all([http.get('/courses'), http.get('/tasks')])
  await Promise.all([
    ...oldCourses.map((c) => http.delete(`/courses/${c.id}`)),
    ...oldTasks.map((t) => http.delete(`/tasks/${t.id}`)),
  ])
  const seed = buildSeed()
  const createdCourses = []
  for (const c of seed.courses) {
    createdCourses.push(await http.post('/courses', { ...c, createdAt: now(), updatedAt: now() }))
  }
  const createdTasks = []
  for (const t of seed.tasks) {
    const courseId = createdCourses[t.courseIdx]?.id || createdCourses[0]?.id
    const { courseIdx, ...rest } = t
    createdTasks.push(await http.post('/tasks', { ...rest, courseId, createdAt: now(), updatedAt: now() }))
  }
  return { courses: createdCourses, tasks: createdTasks }
}

export const apiService = { courses, tasks, profile, resetData }