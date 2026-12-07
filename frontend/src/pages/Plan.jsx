import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import API_URL from '../api'
import Navbar from '../components/Navbar'

const TIERS = [
  {
    key: 'free',
    name: 'Free',
    price: '£0',
    blurb: 'Everyone should be able to learn.',
    features: [
      '30 explanations a month',
      'All six explanation styles',
      'Quizzes that explain your mistakes',
      'Up to 3 courses, built by hand',
    ],
    soon: [],
  },
  {
    key: 'premium',
    name: 'Premium',
    price: '£2.99',
    blurb: 'For regular revision.',
    features: [
      'Everything in Free',
      'Far more explanations (fair use)',
      'Unlimited courses',
      'Upload a syllabus or document to build a course',
      'Explanations grounded in your own spec',
    ],
    soon: ['Flashcards'],
  },
  {
    key: 'plus',
    name: 'Premium+',
    price: '£4.99',
    blurb: 'For exam season.',
    features: [
      'Everything in Premium',
      'Even more explanations (fair use)',
    ],
    soon: ['Several documents per course', 'Study scheduler around your deadlines', 'Spaced repetition'],
  },
]

function UsageBar({ label, used, limit }) {
  const unlimited = limit === null
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / limit) * 100))
  const full = !unlimited && used >= limit
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
        <span>{label}</span>
        <span style={{ fontWeight: 700 }}>
          {unlimited ? `${used} used` : `${used} of ${limit}`}
        </span>
      </div>
      {!unlimited && (
        <div style={{ height: 8, borderRadius: 4, background: '#E4E1F7', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: full ? '#E8735C' : '#5B4EC8' }} />
        </div>
      )}
    </div>
  )
}

export default function Plan() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadPlan = useCallback(async () => {
    const res = await fetch(`${API_URL}/api/plan`, { credentials: 'include' })
    if (res.ok) setPlan(await res.json())
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const userRes = await fetch(`${API_URL}/api/auth/me`, { credentials: 'include' })
        if (!userRes.ok) { navigate('/login'); return }
        const userData = await userRes.json()
        setUser(userData.user)
        await loadPlan()
      } catch {
        navigate('/login')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [navigate, loadPlan])

  async function devSwitch(tier) {
    await fetch(`${API_URL}/api/plan/dev-set`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ tier }),
    })
    loadPlan()
  }

  if (loading) return <div className="auth-loading">Loading your plan...</div>

  return (
    <div className="dashboard">
      <Navbar user={user} />
      <div className="db-content">
        <h1 className="db-welcome-name">Your plan</h1>

        {plan && (
          <>
            {plan.beta_all_premium && (
              <div style={{ background: '#EEEAFB', borderRadius: 12, padding: '12px 16px', margin: '12px 0', fontSize: 14 }}>
                🎉 You're in the beta, so everything Premium includes is unlocked for you for free.
              </div>
            )}

            <div style={{ background: '#fff', borderRadius: 16, padding: 20, margin: '16px 0 28px', border: '1px solid #E4E1F7' }}>
              <div style={{ fontSize: 13, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 700 }}>
                Current plan
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#5B4EC8', margin: '4px 0 16px' }}>
                {plan.label}
              </div>
              <UsageBar
                label="Explanations this month"
                used={plan.usage.explanations_used}
                limit={plan.tier === 'free' ? plan.limits.explanations_per_month : null}
              />
              <UsageBar
                label="Courses"
                used={plan.usage.courses_used}
                limit={plan.limits.max_courses}
              />
              {plan.tier === 'free' && (
                <p style={{ fontSize: 13, color: '#6B7280', margin: '6px 0 0' }}>
                  Explanations reset on the 1st of each month.
                </p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              {TIERS.map(t => {
                const current = plan.tier === t.key
                return (
                  <div
                    key={t.key}
                    style={{
                      background: '#fff',
                      borderRadius: 16,
                      padding: 20,
                      border: current ? '2px solid #5B4EC8' : '1px solid #E4E1F7',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: 18 }}>{t.name}</div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: '#5B4EC8', margin: '4px 0' }}>
                      {t.price}
                      {t.key !== 'free' && <span style={{ fontSize: 14, color: '#6B7280', fontWeight: 500 }}> / month</span>}
                    </div>
                    <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 12 }}>{t.blurb}</div>
                    <ul style={{ paddingLeft: 18, margin: 0, fontSize: 14, lineHeight: 1.7, flexGrow: 1 }}>
                      {t.features.map(f => <li key={f}>{f}</li>)}
                      {t.soon.map(f => (
                        <li key={f} style={{ color: '#6B7280' }}>
                          {f} <em style={{ fontSize: 12 }}>(coming soon)</em>
                        </li>
                      ))}
                    </ul>
                    <button
                      className={current ? 'btn-ghost' : 'btn-primary'}
                      style={{ marginTop: 16, marginBottom: 0 }}
                      disabled
                    >
                      {current ? 'Your current plan' : 'Payments coming soon'}
                    </button>
                  </div>
                )
              })}
            </div>

            {plan.dev_switch && (
              <div style={{ marginTop: 28, padding: 14, border: '1px dashed #C0392B', borderRadius: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#C0392B', marginBottom: 8 }}>
                  Testing only: switch plan
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['free', 'premium', 'plus'].map(k => (
                    <button key={k} className="btn-ghost" style={{ width: 'auto' }} onClick={() => devSwitch(k)}>
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
