import API_URL from '../api'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import usePlan from '../hooks/usePlan'


export default function Courses() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
    const plan = usePlan()
  const maxCourses = plan?.limits?.max_courses ?? null
  const atCourseLimit = maxCourses !== null && (plan?.usage?.courses_used ?? 0) >= maxCourses

  useEffect(() => {
    async function load() {
      try {
        const [userRes, coursesRes] = await Promise.all([
          fetch(`${API_URL}/api/auth/me`, { credentials: 'include' }),
          fetch(`${API_URL}/api/courses`, { credentials: 'include' }),
        ])
        if (!userRes.ok) { navigate('/login'); return }
        const userData = await userRes.json()
        setUser(userData.user)
        if (coursesRes.ok) {
          const d = await coursesRes.json()
          setCourses(d.courses || [])
        }
      } catch { navigate('/login') }
      finally { setLoading(false) }
    }
    load()
  }, [navigate])

  function getProgressColor(pct) {
    if (pct === 100) return 'var(--green)'
    if (pct > 0) return 'var(--accent)'
    return 'var(--border)'
  }

  if (loading) return <div className="auth-loading">Loading courses...</div>


  return (
    <div className="dashboard">
      {/* Navbar */}
    <Navbar user={user} />

      <div className="db-content">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <h1 className="db-welcome-name">Courses</h1>
            <p style={{ color: 'var(--text2)', fontSize: 15, marginTop: 4 }}>
              Structured topic playlists — built by you or from a document.
            </p>
          </div>
          <button
            className="btn-primary"
            style={{ width: 'auto', marginBottom: 0 }}
            onClick={() => navigate('/courses/new')}
          >
            + Build a course
          </button>
        </div>
        {atCourseLimit && (
          <div className="auth-error" style={{ marginBottom: 20 }}>
            You're using {plan.usage.courses_used} of {maxCourses} courses on the {plan.label} plan.
            Delete a course, or upgrade to Premium for unlimited courses.
          </div>
        )}

        {courses.length === 0 ? (
          <div className="empty-state">
            <p>No courses yet.</p>
            <button
              className="btn-primary"
              style={{ width: 'auto', marginTop: 16 }}
              onClick={() => navigate('/courses/new')}
            >
              Build your first course →
            </button>
          </div>
        ) : (
          <div className="courses-grid">
            {courses.map(c => (
              <div
                key={c.id}
                className="course-card"
                onClick={() => navigate(`/courses/${c.id}`)}
              >
                <div className="course-card-top">
                  <span className="course-card-title">{c.title}</span>
                  <span className="course-card-pct" style={{
                    color: c.progress_pct === 100 ? 'var(--green)' : 'var(--accent)'
                  }}>
                    {c.progress_pct}%
                  </span>
                </div>
                <div className="course-progress-bar">
                  <div
                    className="course-progress-fill"
                    style={{
                      width: `${c.progress_pct}%`,
                      background: getProgressColor(c.progress_pct)
                    }}
                  />
                </div>
                <div className="course-card-bottom">
                  <span className="course-card-source">
                    📄 {c.source_filename || 'Manual'}
                  </span>
                  <span className="course-card-count">
                    {c.progress_pct === 100
                      ? 'Complete'
                      : `${c.completed_topics} of ${c.total_topics} topics`}
                  </span>
                </div>
              </div>
            ))}

            {/* New course card */}
            <div
              className="course-card course-card-new"
              style={{ opacity: atCourseLimit ? 0.5 : 1, cursor: atCourseLimit ? 'not-allowed' : undefined }}
              onClick={() => { if (!atCourseLimit) navigate('/courses/new') }}
            >
              <div className="course-card-new-inner">
                <span className="course-card-new-plus">+</span>
                <span className="course-card-new-label">New course</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}