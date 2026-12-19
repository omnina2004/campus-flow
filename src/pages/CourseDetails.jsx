import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp, LoadingState, EmptyState, Breadcrumbs, TaskItem } from '../Components.jsx'
import { STATUSES, daysUntil, fmtDateTime } from '../api.js'
import './CourseDetails.css'

export default function CourseDetails() {
  // 1. رقم المادة من الرابط /courses/:id (Dynamic route)
  const { id } = useParams()
  const {
    loaded, loadError, reload, tasks,
    courseById, courseStats,
    openTaskModal, openCourseModal, confirmDeleteCourse,
  } = useApp()

  // التاب المختار في قائمة التاسكات: all / todo / in-progress / done
  const [tab, setTab] = useState('all')

  // 2. الحالات: تحميل، خطأ، مادة مش موجودة
  if (!loaded) return <LoadingState text="Loading course…" />

  if (loadError) {
    return (
      <EmptyState title="Couldn't load this course" text={loadError}>
        <button type="button" className="btn btn-primary" onClick={reload}>Try again</button>
      </EmptyState>
    )
  }

  const course = courseById(id)
  if (!course) {
    return (
      <EmptyState title="Course not found" text="This course doesn't exist or may have been deleted.">
        <Link className="btn btn-primary" to="/courses">Back to courses</Link>
      </EmptyState>
    )
  }

  // 3. تاسكات المادة دي والأرقام بتاعتها
  const courseTasks = tasks.filter((t) => t.courseId === course.id)
  const { total, done, pct } = courseStats(course.id)
  const countOf = (status) => courseTasks.filter((t) => t.status === status).length
  const overdue = courseTasks.filter((t) => t.status !== 'done' && daysUntil(t.dueDate) < 0).length

  const shown = tab === 'all' ? courseTasks : courseTasks.filter((t) => t.status === tab)
  const tabs = [{ value: 'all', label: 'All', count: total }, ...STATUSES.map((s) => ({ ...s, count: countOf(s.value) }))]

  return (
    <section className="course-details" style={{ '--course': course.color }}>
      {/* 4. الهيدر: المسار + اسم المادة + الزراير */}
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/overview' }, { label: 'Courses', to: '/courses' }, { label: course.name }]} />

      <div className="page-head">
        <div>
          <div className="eyebrow">{course.code}</div>
          <h1>{course.name}</h1>
          <p className="muted">
            {[course.instructor, course.semester].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={() => openTaskModal(null, course.id)}>+ Add Task</button>
          <button type="button" className="btn" onClick={() => openCourseModal(course)}>Edit</button>
          <button type="button" className="btn btn-ghost-danger" onClick={() => confirmDeleteCourse(course.id)}>Delete</button>
        </div>
      </div>

      <div className="detail-layout">
        {/* 5. كارت معلومات المادة */}
        <div className="card panel">
          <h2>Course information</h2>
          {course.description
            ? <p className="desc cd-desc">{course.description}</p>
            : <p className="muted cd-desc">No description provided.</p>}
          <dl className="kv">
            <dt>Code</dt><dd>{course.code}</dd>
            <dt>Instructor</dt><dd>{course.instructor || '—'}</dd>
            <dt>Credits</dt><dd>{course.credits}</dd>
            <dt>Semester</dt><dd>{course.semester || '—'}</dd>
            <dt>Schedule</dt><dd>{course.schedule || '—'}</dd>
            <dt>Added</dt><dd>{fmtDateTime(course.createdAt)}</dd>
            <dt>Last updated</dt><dd>{fmtDateTime(course.updatedAt)}</dd>
          </dl>
        </div>

        {/* 6. كارت التقدم */}
        <div className="card panel">
          <h2>Progress</h2>
          <div className="cd-progress-top">
            <span className="muted">{done} of {total} tasks done</span>
            <strong>{pct}%</strong>
          </div>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label={`${course.name} progress`}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="mini-stats">
            <div><b>{countOf('todo')}</b><span>To Do</span></div>
            <div><b>{countOf('in-progress')}</b><span>In Progress</span></div>
            <div><b>{countOf('done')}</b><span>Completed</span></div>
            <div className={overdue ? 'cd-overdue' : ''}><b>{overdue}</b><span>Overdue</span></div>
          </div>
        </div>
      </div>

      {/* 7. تاسكات المادة مع التابات */}
      <div className="cd-tasks-head">
        <h2>Tasks in this course</h2>
        <div className="segmented" role="group" aria-label="Filter tasks by status">
          {tabs.map((t) => (
            <button key={t.value} type="button" aria-pressed={tab === t.value} onClick={() => setTab(t.value)}>
              {t.label} ({t.count})
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <ul className="cd-task-list">
          {shown.map((t) => <TaskItem key={t.id} task={t} />)}
        </ul>
      ) : (
        <EmptyState
          title={total ? 'No tasks with this status' : 'No tasks yet'}
          text={total ? 'Try another tab.' : 'Add the first task for this course.'}
        >
          {!total && (
            <button type="button" className="btn btn-primary" onClick={() => openTaskModal(null, course.id)}>+ Add Task</button>
          )}
        </EmptyState>
      )}
    </section>
  )
}
