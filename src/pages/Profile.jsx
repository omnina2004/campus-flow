import { useEffect, useState } from 'react'
import { useApp, Field } from '../Components.jsx'
import { LEVELS, LANDINGS, TASK_SORTS, initials } from '../api.js'
import './Profile.css'

export default function Profile() {
  const {
    profile,
    courses,
    tasks,
    theme,
    setTheme,
    saveProfile,
  } = useApp()

  const [form, setForm] = useState(() =>
    profile
      ? { ...profile }
      : {
          name: '',
          email: '',
          studentId: '',
          university: '',
          major: '',
          level: 'Year 1',
          landing: 'overview',
          defaultSort: 'due-asc',
          dueSoonDays: 7,
        }
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile) setForm({ ...profile })
  }, [profile])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const totalCredits = courses.reduce((sum, c) => sum + Number(c.credits || 0), 0)
  const doneCount = tasks.filter((t) => t.status === 'done').length

  function handleDiscard() {
    if (profile) setForm({ ...profile })
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const res = await saveProfile({
      ...form,
      dueSoonDays: Number(form.dueSoonDays || 7),
    })
    setBusy(false)
    if (!res.ok) {
      setError((res.error && res.error.message) || 'Failed to save profile.')
    }
  }

  return (
    <section className="profile-page">
      <div className="page-head">
        <div>
          <h1>Profile &amp; Settings</h1>
          <p className="muted">Manage your details and how the planner behaves.</p>
        </div>
      </div>

      <div className="pf-grid">
        {/* العمود الأيسر: الفورم */}
        <form className="card pf-form-card" onSubmit={handleSubmit}>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          {/* قسم البيانات الشخصية */}
          <div className="pf-section">
            <h2>Profile</h2>
            <p className="muted pf-sub">Shown on your dashboard and header.</p>

            <div className="pf-two-col">
              <Field label="Full name" id="pf-name">
                <input
                  className="input"
                  type="text"
                  id="pf-name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.name}
                  onChange={set('name')}
                />
              </Field>
              <Field label="Email" id="pf-email">
                <input
                  className="input"
                  type="email"
                  id="pf-email"
                  required
                  value={form.email}
                  onChange={set('email')}
                />
              </Field>
            </div>

            <div className="pf-two-col">
              <Field label="Student ID" id="pf-id">
                <input
                  className="input"
                  type="text"
                  id="pf-id"
                  maxLength={30}
                  value={form.studentId || ''}
                  onChange={set('studentId')}
                />
              </Field>
              <Field label="Study level" id="pf-level">
                <select
                  className="select"
                  id="pf-level"
                  value={form.level}
                  onChange={set('level')}
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="pf-two-col">
              <Field label="University" id="pf-uni">
                <input
                  className="input"
                  type="text"
                  id="pf-uni"
                  maxLength={80}
                  value={form.university || ''}
                  onChange={set('university')}
                />
              </Field>
              <Field label="Major" id="pf-major">
                <input
                  className="input"
                  type="text"
                  id="pf-major"
                  maxLength={80}
                  value={form.major || ''}
                  onChange={set('major')}
                />
              </Field>
            </div>
          </div>

          <hr className="pf-divider" />

          {/* قسم التفضيلات */}
          <div className="pf-section">
            <h2>Preferences</h2>
            <p className="muted pf-sub">Applied across the app.</p>

            <div className="pf-two-col">
              <Field label="Landing page" id="pf-landing">
                <select
                  className="select"
                  id="pf-landing"
                  value={form.landing}
                  onChange={set('landing')}
                >
                  {LANDINGS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Default task sort" id="pf-sort">
                <select
                  className="select"
                  id="pf-sort"
                  value={form.defaultSort}
                  onChange={set('defaultSort')}
                >
                  {TASK_SORTS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Theme" id="pf-theme">
              <select
                className="select"
                id="pf-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </Field>

            <Field label='"Due soon" window (days)' id="pf-due-soon">
              <input
                className="input"
                type="number"
                id="pf-due-soon"
                required
                min={1}
                max={30}
                step={1}
                value={form.dueSoonDays}
                onChange={set('dueSoonDays')}
              />
            </Field>
          </div>

          <div className="pf-form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" /> Saving…
                </>
              ) : (
                'Save changes'
              )}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={handleDiscard}
            >
              Discard changes
            </button>
          </div>
        </form>

        {/* العمود الأيمن: كارت الملخص */}
        <div className="pf-side">
          <div className="card pf-summary-card">
            <div className="pf-avatar" aria-hidden="true">
              {initials(form.name || (profile && profile.name))}
            </div>
            <h3 className="pf-user-name">{form.name || 'Student'}</h3>
            <p className="muted pf-user-meta">
              {[form.major, form.level].filter(Boolean).join(' · ') || '—'}
            </p>
            {form.university && (
              <p className="muted pf-user-uni">{form.university}</p>
            )}

            <div className="pf-mini-stats">
              <div className="pf-mini-stat">
                <strong>{courses.length}</strong>
                <span>Courses</span>
              </div>
              <div className="pf-mini-stat">
                <strong>{totalCredits}</strong>
                <span>Credits</span>
              </div>
              <div className="pf-mini-stat">
                <strong>{tasks.length}</strong>
                <span>Tasks</span>
              </div>
              <div className="pf-mini-stat">
                <strong>{doneCount}</strong>
                <span>Completed</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
