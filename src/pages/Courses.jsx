import { Link, useNavigate } from 'react-router-dom'
import { useApp, EmptyState } from '../Components.jsx'
import './Courses.css'

const COURSE_SORTS = [
  { value: 'name', label: 'Sort: Name A–Z' },
  { value: 'code', label: 'Sort: Code' },
  { value: 'credits', label: 'Sort: Credits (high → low)' },
  { value: 'progress', label: 'Sort: Progress' },
  { value: 'tasks', label: 'Sort: Most tasks' },
]

/* same helper idea as Tasks.jsx: small local select wrapper */
function FilterSelect({ label, value, onChange, options }) {
  return (
    <select className="select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}

function CourseCard({ course: c }) {
  const { courseStats, openCourseModal, confirmDeleteCourse, setFilters } = useApp()
  const navigate = useNavigate()
  const s = courseStats(c.id)

  /* "Tasks" button: open the Tasks page already filtered by this course */
  const showTasks = () => {
    setFilters((f) => ({ ...f, courseId: c.id }))
    navigate('/tasks')
  }

  return (
    <article className="card course-card" style={{ '--course': c.color }}>
      <div className="code">{c.code}</div>
      <h3><Link className="link" to={`/courses/${c.id}`}>{c.name}</Link></h3>
      <p className="course-desc">{c.description || 'No course description provided.'}</p>

      <dl>
        <dt>Instructor</dt><dd>{c.instructor || '—'}</dd>
        <dt>Credits</dt><dd>{c.credits}</dd>
        <dt>Semester</dt><dd>{c.semester || '—'}</dd>
        <dt>Schedule</dt><dd>{c.schedule || '—'}</dd>
      </dl>

      <div>
        <div className="course-progress-top">
          <span className="muted">{s.done} of {s.total} tasks done</span>
          <span className="muted">{s.pct}%</span>
        </div>
        <div
          className="progress" role="progressbar" aria-label={`${c.name} progress`}
          aria-valuenow={s.pct} aria-valuemin={0} aria-valuemax={100}
        >
          <span style={{ width: `${s.pct}%` }} />
        </div>
      </div>

      <div className="card-actions">
        <Link className="btn btn-sm btn-primary" to={`/courses/${c.id}`}>Details</Link>
        <button type="button" className="btn btn-sm" onClick={showTasks}>Tasks</button>
        <button type="button" className="btn btn-sm" onClick={() => openCourseModal(c)} aria-label={`Edit ${c.name}`}>Edit</button>
        <button type="button" className="btn btn-sm btn-ghost-danger" onClick={() => confirmDeleteCourse(c.id)} aria-label={`Delete ${c.name}`}>Delete</button>
      </div>
    </article>
  )
}

function getVisibleCourses(courses, filters, courseStats) {
  const query = filters.search.trim().toLowerCase()
  const byName = (a, b) => a.name.localeCompare(b.name)
  const sorters = {
    name: byName,
    code: (a, b) => a.code.localeCompare(b.code),
    credits: (a, b) => b.credits - a.credits || byName(a, b),
    progress: (a, b) => courseStats(b.id).pct - courseStats(a.id).pct || byName(a, b),
    tasks: (a, b) => courseStats(b.id).total - courseStats(a.id).total || byName(a, b),
  }

  return courses
    .filter((c) =>
      (!query || [c.name, c.code, c.instructor, c.description].join(' ').toLowerCase().includes(query)) &&
      (filters.semester === 'all' || c.semester === filters.semester),
    )
    .sort(sorters[filters.sort] || byName)
}

export default function Courses() {
  const { courses, courseFilters, setCourseFilters, courseStats, openCourseModal } = useApp()

  /* semester options come from the data; ignore a stale filter (e.g. its last course was deleted) */
  const semesters = [...new Set(courses.map((c) => c.semester).filter(Boolean))]
  const filters = semesters.includes(courseFilters.semester) || courseFilters.semester === 'all'
    ? courseFilters
    : { ...courseFilters, semester: 'all' }

  const visible = getVisibleCourses(courses, filters, courseStats)
  const credits = visible.reduce((sum, c) => sum + Number(c.credits || 0), 0)

  const setFilter = (key) => (value) => setCourseFilters((f) => ({ ...f, [key]: value }))
  const clearFilters = () => setCourseFilters((f) => ({ search: '', semester: 'all', sort: f.sort }))

  let content
  if (!courses.length) {
    content = (
      <EmptyState title="No courses yet" text="Add your first course to start organising tasks.">
        <button type="button" className="btn btn-primary" onClick={() => openCourseModal()}>+ Add Course</button>
      </EmptyState>
    )
  } else if (!visible.length) {
    content = (
      <EmptyState title="No courses match your filters" text="Try a different search or clear the filters.">
        <button type="button" className="btn" onClick={clearFilters}>Clear filters</button>
      </EmptyState>
    )
  } else {
    content = (
      <div className="course-grid">
        {visible.map((c) => <CourseCard key={c.id} course={c} />)}
      </div>
    )
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Courses</h1>
          <p className="muted">Showing {visible.length} of {courses.length} courses · {credits} credits</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openCourseModal()}>+ Add Course</button>
      </div>

      <div className="toolbar" role="search">
        <input
          className="input search" type="search" placeholder="Search by name, code, description or instructor…"
          aria-label="Search courses" value={filters.search} onChange={(e) => setFilter('search')(e.target.value)}
        />
        <FilterSelect
          label="Filter by semester" value={filters.semester} onChange={setFilter('semester')}
          options={[{ value: 'all', label: 'All semesters' }, ...semesters.map((s) => ({ value: s, label: s }))]}
        />
        <FilterSelect label="Sort courses" value={filters.sort} onChange={setFilter('sort')} options={COURSE_SORTS} />
      </div>

      {content}
    </section>
  )
}
