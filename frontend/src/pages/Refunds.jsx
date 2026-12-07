import { Link } from 'react-router-dom';

const ACCENT = '#5B4EC8';

export default function Refunds() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px 64px', lineHeight: 1.6 }}>
      <Link to="/" style={{ color: ACCENT, textDecoration: 'none' }}>← myadaptlearn</Link>
      <h1 style={{ marginTop: 16 }}>Refund Policy</h1>
      <p style={{ color: '#555' }}>Last updated: December 2026</p>

      <h2>14-day refund</h2>
      <p>
        If you are not happy with a paid plan, you can ask for a full refund within 14 days of any payment. This applies
        to monthly, yearly and 3-month pass payments, including renewals. No reason is needed and there are no conditions.
      </p>

      <h2>How to ask</h2>
      <p>
        Email <a href="mailto:hello@myadaptlearn.com">hello@myadaptlearn.com</a> from the address on your account,
        or contact Paddle using the link in your payment receipt. Our payments are processed by Paddle.com, who is the
        seller of record for all purchases, so refunds are issued by Paddle to your original payment method. They usually
        arrive within 5 to 10 working days, depending on your bank.
      </p>

      <h2>Cancelling</h2>
      <p>
        You can cancel a monthly or yearly plan at any time. You keep your paid features until the end of the period you
        have already paid for, and the plan will not renew. The 3-month pass is a single payment and never renews, so
        there is nothing to cancel. When a plan ends, your account returns to the Free plan and you keep your courses and
        progress, subject to the Free plan limits.
      </p>

      <h2>After 14 days</h2>
      <p>
        Payments older than 14 days are not normally refunded, except where the law requires it, for example if the
        service was not provided as described.
      </p>

      <h2>Your legal rights</h2>
      <p>This policy does not affect your statutory rights as a consumer.</p>

      <h2>Contact</h2>
      <p>
        Myadaptlearn is operated by Terezia Kovalova, a sole trader based in Leeds, United Kingdom.
        Email: <a href="mailto:hello@myadaptlearn.com">hello@myadaptlearn.com</a>
      </p>
    </div>
  );
}
