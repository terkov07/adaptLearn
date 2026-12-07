import { useNavigate } from 'react-router-dom'
import usePlan from '../hooks/usePlan'

export default function PlanSummary() {
  const navigate = useNavigate()
  const plan = usePlan()
  if (!plan) return null

  const cap = plan.tier === 'free' ? plan.limits.explanations_per_month : null

  return (
    <div style={{ background: '#fff', border: '1px solid #E4E1F7', borderRadius: 16, padding: 20, marginBottom: 20 }}>
      <div style={{ fontSize: 13, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 700 }}>
        Your plan
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#5B4EC8', margin: '4px 0 8px' }}>
        {plan.label}
      </div>
      <p style={{ fontSize: 14, color: '#6B7280', margin: '0 0 14px' }}>
        {cap !== null
          ? `${plan.usage.explanations_used} of ${cap} explanations used this month`
          : `${plan.usage.explanations_used} explanations this month`}
        {' · '}
        {plan.limits.max_courses !== null
          ? `${plan.usage.courses_used} of ${plan.limits.max_courses} courses`
          : `${plan.usage.courses_used} courses`}
      </p>
      <button className="btn-ghost" style={{ width: 'auto' }} onClick={() => navigate('/plan')}>
        View plans →
      </button>
    </div>
  )
}