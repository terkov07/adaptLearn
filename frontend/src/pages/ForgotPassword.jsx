import { useState } from 'react'
import { Link } from 'react-router-dom'
import API_URL from '../api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    if (!email) return setError('Please enter your email')
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (res.ok) setSent(true)
      else setError(data.error || 'Something went wrong')
    } catch {
      setError('Could not connect to server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Forgot your password?</h1>

        {sent ? (
          <>
            <p className="auth-subtitle">
              If an account exists for {email}, we've sent a link to reset your password.
              It works for 1 hour. Check your spam folder if you don't see it.
            </p>
            <p className="auth-link"><Link to="/login">Back to log in</Link></p>
          </>
        ) : (
          <>
            <p className="auth-subtitle">Enter your email and we'll send you a reset link.</p>
            <div className="form-group">
              <label>Email address</label>
              <input
                type="email"
                placeholder="you@email.com"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                onKeyDown={e => { if (e.key === 'Enter') handleSubmit() }}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Sending...' : 'Send reset link →'}
            </button>
            <p className="auth-link"><Link to="/login">Back to log in</Link></p>
          </>
        )}
      </div>
    </div>
  )
}