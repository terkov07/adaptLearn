import { useState, useEffect } from 'react'
import API_URL from '../api'

export default function usePlan() {
  const [plan, setPlan] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/plan`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null))
      .then(setPlan)
      .catch(() => {})
  }, [])

  return plan
}