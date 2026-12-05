import os
import html
import threading
import requests

RESEND_URL = 'https://api.resend.com/emails'
FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:5173').rstrip('/')


def _send(to, subject, body_html):
    key = os.getenv('RESEND_API_KEY')
    sender = os.getenv('EMAIL_FROM', 'myadaptlearn <noreply@myadaptlearn.com>')
    if not key:
        print(f'[email] No RESEND_API_KEY set. Would send "{subject}" to {to}')
        return
    try:
        r = requests.post(
            RESEND_URL,
            headers={'Authorization': f'Bearer {key}'},
            json={'from': sender, 'to': [to], 'subject': subject, 'html': body_html},
            timeout=10,
        )
        if not r.ok:
            print(f'[email] Resend error {r.status_code}: {r.text}')
    except Exception as e:
        print(f'[email] failed: {e}')


def send_email(to, subject, body_html):
    # runs in the background so the page doesn't wait for the email
    threading.Thread(target=_send, args=(to, subject, body_html), daemon=True).start()


def _wrap(content):
    return (
        '<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;'
        'padding:24px;color:#1A2744">'
        '<h2 style="color:#5B4EC8;margin-top:0">myadaptlearn</h2>'
        f'{content}'
        '<p style="color:#888;font-size:12px;margin-top:32px">'
        'You are receiving this because of activity on your myadaptlearn account.</p>'
        '</div>'
    )


def welcome_email_html(nickname):
    name = html.escape(nickname or 'there')
    return _wrap(
        f'<p>Hi {name}, welcome to myadaptlearn!</p>'
        '<p>Here\'s how to get the most out of it:</p>'
        '<ol style="padding-left:20px;line-height:1.7">'
        '<li><strong>Tell us how you like to learn</strong>, so explanations fit you.</li>'
        '<li><strong>Pick a topic</strong> you\'re stuck on and get it explained your way.</li>'
        '<li><strong>Test yourself</strong> with a short quiz to check it stuck.</li>'
        '</ol>'
        f'<p><a href="{FRONTEND_URL}/dashboard" style="background:#5B4EC8;color:#fff;'
        'padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">'
        'Start learning</a></p>'
        '<p style="color:#555">myadaptlearn is in beta, so things may change as we improve it.</p>'
    )


def reset_email_html(link):
    safe = html.escape(link, quote=True)
    return _wrap(
        '<p>We got a request to reset your password.</p>'
        f'<p><a href="{safe}" style="background:#5B4EC8;color:#fff;padding:10px 18px;'
        'border-radius:8px;text-decoration:none;display:inline-block">Reset password</a></p>'
        '<p>This link works for 1 hour. If you didn\'t ask for this, ignore this email.</p>'
    )