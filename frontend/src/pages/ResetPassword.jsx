import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import API_URL from '../api'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    if (password.length < 8) return setError('Password must be at least 8 characters')
    if (password !== confirm) return setError('Passwords do not match')
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (res.ok) setDone(true)
      else setError(data.error || 'Something went wrong')
    } catch {
      setError('Could not connect to server')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>Link not valid</h1>
          <p className="auth-subtitle">This reset link is missing its token.</p>
          <p className="auth-link"><Link to="/forgot-password">Request a new link</Link></p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Choose a new password</h1>

        {done ? (
          <>
            <p className="auth-subtitle">Your password has been updated.</p>
            <p className="auth-link"><Link to="/login">Log in →</Link></p>
          </>
        ) : (
          <>
            <div className="form-group">
              <label>New password</label>
              <input
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
              />
            </div>
            <div className="form-group">
              <label>Confirm new password</label>
              <input
                type="password"
                placeholder="Type it again"
                value={confirm}
                onChange={e => { setConfirm(e.target.value); setError('') }}
                onKeyDown={e => { if (e.key === 'Enter') handleSubmit() }}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Saving...' : 'Update password →'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}