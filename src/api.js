import axios from 'axios'

/* Simulated REST API on top of localStorage via Axios (~300 ms latency). */

export const NETWORK_DELAY = 300
export const KEYS = {
  courses: 'campusPlanner.courses.v1',
  tasks: 'campusPlanner.tasks.v1',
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

/* ------------------------------ Sample data ----------------------------- */
function buildSeed() {
  const courses = [
    { id: 'c_hci', name: 'Human-Computer Interaction', code: 'CS-301', description: 'User-centered interface design, wireframing, heuristic evaluation, and moderated usability testing methods.', instructor: 'Dr. Amara Okafor', credits: 3, semester: 'Fall 2026', schedule: 'Mon & Wed · 10:00–11:15', color: '#6366f1' },
    { id: 'c_ds', name: 'Data Structures', code: 'CS-210', description: 'Balanced search trees, priority queues, hash tables, graph traversal algorithms, and runtime complexity analysis.', instructor: 'Prof. Daniel Reyes', credits: 4, semester: 'Fall 2026', schedule: 'Tue & Thu · 09:00–10:30', color: '#0ea5e9' },
    { id: 'c_db', name: 'Database Systems', code: 'CS-340', description: 'Relational data modeling, normalization to BCNF, SQL query optimization, indexing, and transaction concurrency.', instructor: 'Dr. Mei Lin Zhao', credits: 3, semester: 'Fall 2026', schedule: 'Mon & Wed · 14:00–15:15', color: '#10b981' },
    { id: 'c_se', name: 'Software Engineering', code: 'CS-405', description: 'Agile sprint planning, modular system architecture, automated unit testing, and collaborative CI/CD workflows.', instructor: 'Prof. Samuel Adeyemi', credits: 4, semester: 'Fall 2026', schedule: 'Tue & Thu · 13:30–15:00', color: '#f59e0b' },
  ]
  const now = Date.now()
  courses.forEach((c, i) => { c.createdAt = new Date(now - (4 - i) * 3600000).toISOString() })
  const T = (id, courseId, title, description, offset, priority, status, idx) => ({
    id, courseId, title, description, dueDate: addDaysISO(offset), priority, status,
    createdAt: new Date(now - (13 - idx) * 600000).toISOString(),
  })
  const tasks = [
    T('t_01', 'c_hci', 'Usability study report', 'Write up findings from the 6 moderated sessions, including SUS scores and severity-rated issues.', 3, 'high', 'in-progress', 1),
    T('t_02', 'c_hci', 'Low-fidelity prototype critique', 'Prepare feedback for two peer teams using the "I like / I wish / What if" format.', 6, 'medium', 'todo', 2),
    T('t_03', 'c_hci', 'Heuristic evaluation of campus app', "Apply Nielsen's 10 heuristics to the campus mobile app and log violations.", -5, 'high', 'done', 3),
    T('t_04', 'c_ds', 'Implement AVL tree', 'Insert, delete and rotations with unit tests. Submit via the course autograder.', 2, 'high', 'in-progress', 4),
    T('t_05', 'c_ds', 'Problem set 7: graph traversals', 'BFS, DFS, and Dijkstra exercises from chapter 22.', 5, 'medium', 'todo', 5),
    T('t_06', 'c_ds', 'Final exam prep: sorting & hashing', 'Review lecture notes, redo past exam questions, and build a one-page cheat sheet.', 9, 'high', 'todo', 6),
    T('t_07', 'c_ds', 'Quiz 5: heaps and priority queues', '', -8, 'low', 'done', 7),
    T('t_08', 'c_db', 'ER diagram for library system', 'Model members, loans, books, and authors with correct cardinalities.', -3, 'medium', 'done', 8),
    T('t_09', 'c_db', 'SQL query optimization lab', 'Analyse EXPLAIN plans and add indexes to bring the report queries under 200 ms.', -1, 'high', 'todo', 9),
    T('t_10', 'c_db', 'Normalization worksheet', 'Decompose the given schemas to 3NF and BCNF.', 4, 'low', 'in-progress', 10),
    T('t_11', 'c_se', 'Sprint 3 retrospective', 'Collect team feedback and write action items for sprint 4.', 7, 'medium', 'todo', 11),
    T('t_12', 'c_se', 'Unit tests for payment module', 'Reach 85% branch coverage and mock the payment gateway.', 1, 'high', 'in-progress', 12),
    T('t_13', 'c_se', 'Project final presentation slides', 'Demo flow, architecture overview, lessons learned. 12 minutes max.', 12, 'medium', 'todo', 13),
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
/* Counts in-flight requests so the top progress bar can subscribe to it. */
let pending = 0
const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn(pending > 0))
export const loader = {
  start() { pending++; emit() },
  stop() { pending = Math.max(0, pending - 1); emit() },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
}

/* -------------------------- Storage & Validation ------------------------ */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)))
const uid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

function rawGet(key) {
  try { return localStorage.getItem(key) } catch { throw new ApiError(500, 'Local storage is unavailable in this browser.') }
}
function write(key, rows) {
  try { localStorage.setItem(key, JSON.stringify(rows)) } catch { throw new ApiError(507, 'Could not save data — browser storage is full or blocked.') }
}
function ensureSeeded() {
  if (rawGet(KEYS.courses) === null || rawGet(KEYS.tasks) === null) {
    const seed = buildSeed()
    write(KEYS.courses, seed.courses)
    write(KEYS.tasks, seed.tasks)
  }
}
function read(key) {
  ensureSeeded()
  try { return JSON.parse(rawGet(key)) || [] } catch { throw new ApiError(500, 'Stored data is corrupted. Use "Reset sample data" in the footer to restore it.') }
}

const str = (x) => String(x == null ? '' : x).trim()

function validateCourse(d) {
  const v = {
    name: str(d.name), code: str(d.code).toUpperCase(), description: str(d.description),
    instructor: str(d.instructor), credits: Number(d.credits), semester: str(d.semester),
    schedule: str(d.schedule), color: String(d.color || COLORS[0]),
  }
  if (v.name.length < 2) throw new ApiError(422, 'Course name must be at least 2 characters.')
  if (!v.code) throw new ApiError(422, 'Course code is required.')
  if (!Number.isInteger(v.credits) || v.credits < 1 || v.credits > 6) throw new ApiError(422, 'Credits must be a whole number between 1 and 6.')
  return v
}
function validateTask(d, courses) {
  const v = {
    title: str(d.title), description: str(d.description), courseId: String(d.courseId == null ? '' : d.courseId),
    dueDate: String(d.dueDate == null ? '' : d.dueDate), priority: String(d.priority == null ? '' : d.priority),
    status: String(d.status == null ? '' : d.status),
  }
  if (v.title.length < 2) throw new ApiError(422, 'Task title must be at least 2 characters.')
  if (!courses.some((c) => c.id === v.courseId)) throw new ApiError(422, 'Please choose a valid course.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.dueDate) || isNaN(parseISO(v.dueDate).getTime())) throw new ApiError(422, 'Please enter a valid due date.')
  if (!PRIORITIES.some((p) => p.value === v.priority)) throw new ApiError(422, 'Invalid priority.')
  if (!STATUSES.some((s) => s.value === v.status)) throw new ApiError(422, 'Invalid status.')
  return v
}
function assertUniqueCode(list, code, exceptId) {
  if (list.some((c) => c.id !== exceptId && c.code.toLowerCase() === code.toLowerCase()))
    throw new ApiError(409, `A course with code ${code} already exists.`)
}

const DEFAULT_PROFILE = {
  name: 'Alex Morgan', email: 'alex.morgan@university.edu', studentId: '20260417',
  university: 'State University', major: 'Computer Science', level: 'Year 3',
  landing: 'overview', defaultSort: 'due-asc', dueSoonDays: 7,
}
function readProfile() {
  const raw = rawGet(KEYS.profile)
  if (raw === null) return clone(DEFAULT_PROFILE)
  try { return { ...DEFAULT_PROFILE, ...JSON.parse(raw) } } catch { return clone(DEFAULT_PROFILE) }
}
function validateProfile(d) {
  const v = {
    name: str(d.name), email: str(d.email).toLowerCase(), studentId: str(d.studentId),
    university: str(d.university), major: str(d.major), level: str(d.level) || 'Year 1',
    landing: str(d.landing) || 'overview', defaultSort: str(d.defaultSort) || 'due-asc',
    dueSoonDays: Number(d.dueSoonDays),
  }
  if (v.name.length < 2) throw new ApiError(422, 'Full name must be at least 2 characters.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) throw new ApiError(422, 'Please enter a valid email address.')
  if (!LEVELS.includes(v.level)) throw new ApiError(422, 'Invalid study level.')
  if (!LANDINGS.some((x) => x.value === v.landing)) throw new ApiError(422, 'Invalid landing page.')
  if (!TASK_SORTS.some((x) => x.value === v.defaultSort)) throw new ApiError(422, 'Invalid default sort.')
  if (!Number.isInteger(v.dueSoonDays) || v.dueSoonDays < 1 || v.dueSoonDays > 30)
    throw new ApiError(422, 'Due-soon window must be a whole number between 1 and 30 days.')
  return v
}

function simulateFailure() {
  try { return localStorage.getItem(KEYS.fail) === '1' } catch { return false }
}

const now = () => new Date().toISOString()

/* ======================= Axios Custom Mock Adapter ====================== */
function routeRequest(method, url, payload) {
  const cleanUrl = String(url || '').replace(/^\/+/, '')
  const [resource, id] = cleanUrl.split('/')

  // /courses
  if (resource === 'courses') {
    if (method === 'get' && !id) return read(KEYS.courses)
    if (method === 'get' && id) {
      const c = read(KEYS.courses).find((x) => x.id === id)
      if (!c) throw new ApiError(404, 'Course not found.')
      return c
    }
    if (method === 'post') {
      const v = validateCourse(payload), list = read(KEYS.courses)
      assertUniqueCode(list, v.code)
      const item = { id: uid('c'), ...v, createdAt: now() }
      list.push(item); write(KEYS.courses, list)
      return item
    }
    if (method === 'put') {
      const list = read(KEYS.courses), i = list.findIndex((x) => x.id === id)
      if (i < 0) throw new ApiError(404, 'Course not found.')
      const v = validateCourse(payload); assertUniqueCode(list, v.code, id)
      list[i] = { ...v, id, createdAt: list[i].createdAt, updatedAt: now() }
      write(KEYS.courses, list)
      return list[i]
    }
    if (method === 'delete') {
      const list = read(KEYS.courses), i = list.findIndex((x) => x.id === id)
      if (i < 0) throw new ApiError(404, 'Course not found.')
      list.splice(i, 1)
      const all = read(KEYS.tasks), kept = all.filter((t) => t.courseId !== id)
      write(KEYS.courses, list); write(KEYS.tasks, kept)
      return { id, removedTasks: all.length - kept.length }
    }
  }

  // /tasks
  if (resource === 'tasks') {
    if (method === 'get' && !id) return read(KEYS.tasks)
    if (method === 'get' && id) {
      const t = read(KEYS.tasks).find((x) => x.id === id)
      if (!t) throw new ApiError(404, 'Task not found.')
      return t
    }
    if (method === 'post') {
      const v = validateTask(payload, read(KEYS.courses)), list = read(KEYS.tasks)
      const item = { id: uid('t'), ...v, createdAt: now() }
      list.push(item); write(KEYS.tasks, list)
      return item
    }
    if (method === 'put') {
      const list = read(KEYS.tasks), i = list.findIndex((x) => x.id === id)
      if (i < 0) throw new ApiError(404, 'Task not found.')
      const v = validateTask(payload, read(KEYS.courses))
      list[i] = { ...v, id, createdAt: list[i].createdAt, updatedAt: now() }
      write(KEYS.tasks, list)
      return list[i]
    }
    if (method === 'patch') {
      const list = read(KEYS.tasks), i = list.findIndex((x) => x.id === id)
      if (i < 0) throw new ApiError(404, 'Task not found.')
      const v = validateTask({ ...list[i], ...payload }, read(KEYS.courses))
      list[i] = { ...list[i], ...v, updatedAt: now() }
      write(KEYS.tasks, list)
      return list[i]
    }
    if (method === 'delete') {
      const list = read(KEYS.tasks), i = list.findIndex((x) => x.id === id)
      if (i < 0) throw new ApiError(404, 'Task not found.')
      list.splice(i, 1); write(KEYS.tasks, list)
      return { id }
    }
  }

  // /profile
  if (resource === 'profile') {
    if (method === 'get') return readProfile()
    if (method === 'put') {
      const item = { ...validateProfile(payload), updatedAt: now() }
      write(KEYS.profile, item)
      return item
    }
  }

  // /reset
  if (resource === 'reset' && method === 'post') {
    const seed = buildSeed()
    write(KEYS.courses, seed.courses); write(KEYS.tasks, seed.tasks)
    return seed
  }

  throw new ApiError(404, `Endpoint not found: ${method.toUpperCase()} ${url}`)
}

async function localStorageAdapter(config) {
  await sleep(NETWORK_DELAY)
  if (simulateFailure()) {
    throw new ApiError(503, 'Service unavailable (simulated network failure).')
  }
  const method = (config.method || 'get').toLowerCase()
  const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const data = clone(routeRequest(method, config.url, payload))
  return {
    data,
    status: method === 'post' ? 201 : 200,
    statusText: method === 'post' ? 'Created' : 'OK',
    headers: {},
    config,
  }
}

/* ==================== Axios Instance & Interceptors ===================== */
const http = axios.create({
  baseURL: '/api',
  adapter: localStorageAdapter,
})

http.interceptors.request.use((config) => {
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
    const err = error instanceof ApiError ? error : new ApiError(500, (error && error.message) || 'Unexpected error.')
    return Promise.reject(err)
  },
)

/* ------------------------------ apiService ------------------------------ */
const courses = {
  getAll: () => http.get('/courses'),
  getById: (id) => http.get(`/courses/${id}`),
  create: (data) => http.post('/courses', data),
  update: (id, data) => http.put(`/courses/${id}`, data),
  remove: (id) => http.delete(`/courses/${id}`),
}

const tasks = {
  getAll: () => http.get('/tasks'),
  getById: (id) => http.get(`/tasks/${id}`),
  create: (data) => http.post('/tasks', data),
  update: (id, data) => http.put(`/tasks/${id}`, data),
  patch: (id, partial) => http.patch(`/tasks/${id}`, partial),
  remove: (id) => http.delete(`/tasks/${id}`),
}

const profile = {
  get: () => http.get('/profile'),
  update: (data) => http.put('/profile', data),
}

const resetData = () => http.post('/reset')

export const apiService = { courses, tasks, profile, resetData }