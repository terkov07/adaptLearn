import { useState } from 'react';
import { Link } from 'react-router-dom';

const ACCENT = '#5B4EC8';

const PRICES = {
  monthly: { label: 'Monthly', premium: '£3.99', plus: '£5.99', note: 'per month, cancel any time' },
  pass: { label: '3-month pass', premium: '£9.99', plus: '£14.99', note: 'one payment, no auto-renewal' },
  yearly: { label: 'Yearly', premium: '£34.99', plus: '£49.99', note: 'per year, best value' },
};

const ROWS = [
  { label: 'AI explanations per month', free: '30', premium: '400', plus: '600' },
  { label: 'Courses', free: '3', premium: 'Unlimited', plus: 'Unlimited' },
  { label: 'All learning styles', free: true, premium: true, plus: true },
  { label: 'Quizzes with "why you were wrong" feedback', free: true, premium: true, plus: true },
  { label: 'XP and streaks', free: true, premium: true, plus: true },
  { label: 'Deadlines, scheduler and calendar (coming soon)', free: true, premium: true, plus: true },
  { label: 'Build a course from an uploaded document', free: false, premium: '1 per course', plus: 'Up to 10 per course (coming soon)' },
  { label: 'Spaced repetition reviews (coming soon)', free: false, premium: false, plus: true },
  { label: 'Flashcards and quiz generator (coming soon)', free: false, premium: false, plus: true },
];

function Cell({ v }) {
  if (v === true) return <span style={{ color: ACCENT, fontWeight: 700 }}>✓</span>;
  if (v === false) return <span style={{ color: '#aaa' }}>–</span>;
  return <span>{v}</span>;
}

export default function Pricing() {
  const [billing, setBilling] = useState('monthly');
  const p = PRICES[billing];

  const th = { padding: '12px 10px', textAlign: 'center', fontSize: 15 };
  const td = { padding: '10px', textAlign: 'center', borderTop: '1px solid #eee', fontSize: 14 };

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 16px 64px', fontFamily: 'inherit' }}>
      <Link to="/" style={{ color: ACCENT, textDecoration: 'none' }}>← myadaptlearn</Link>
      <h1 style={{ marginTop: 16 }}>Pricing</h1>
      <p style={{ color: '#555' }}>
        Start free. Upgrade when you need more explanations or want to build courses from your own documents.
        Myadaptlearn is a software tool that adapts explanations to how you learn. It is not a tutoring or consulting service.
      </p>

      <div style={{ display: 'flex', gap: 8, margin: '20px 0', flexWrap: 'wrap' }}>
        {Object.entries(PRICES).map(([key, val]) => (
          <button
            key={key}
            onClick={() => setBilling(key)}
            style={{
              padding: '8px 16px', borderRadius: 999, cursor: 'pointer',
              border: `1px solid ${ACCENT}`,
              background: billing === key ? ACCENT : 'transparent',
              color: billing === key ? '#fff' : ACCENT, fontWeight: 600,
            }}
          >
            {val.label}
          </button>
        ))}
      </div>
      <p style={{ color: '#555', marginTop: 0 }}>{p.note}</p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: 'left' }}></th>
              <th style={th}>Free<br /><span style={{ fontWeight: 400 }}>£0</span></th>
              <th style={th}>Premium<br /><span style={{ fontWeight: 400 }}>{p.premium}</span></th>
              <th style={th}>Premium+<br /><span style={{ fontWeight: 400 }}>{p.plus}</span></th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <td style={{ ...td, textAlign: 'left' }}>{r.label}</td>
                <td style={td}><Cell v={r.free} /></td>
                <td style={td}><Cell v={r.premium} /></td>
                <td style={td}><Cell v={r.plus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ marginTop: 24 }}>
        <Link to="/register" style={{ background: ACCENT, color: '#fff', padding: '12px 22px', borderRadius: 8, textDecoration: 'none', fontWeight: 600 }}>
          Get started free
        </Link>
      </p>

      <p style={{ color: '#555', fontSize: 14, marginTop: 28 }}>
        Prices are in GBP. Any VAT or sales tax that applies is calculated at checkout. Payments are handled by our
        payment provider, Paddle, who is the seller of record. Monthly and yearly plans renew automatically until you
        cancel. The 3-month pass is a single payment and does not renew. Every payment can be refunded in full within 14
        days, no questions asked. See our <Link to="/refunds">Refund Policy</Link>, <Link to="/terms">Terms</Link> and{' '}
        <Link to="/privacy">Privacy Policy</Link>.
      </p>
    </div>
  );
}
