import hashlib
import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from flask import Blueprint, jsonify, request

from models import db, User
from services.email_service import send_email, reset_email_html

password_reset_bp = Blueprint('password_reset', __name__)

FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:5173').rstrip('/')


class PasswordResetToken(db.Model):
    __tablename__ = 'password_reset_tokens'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False, index=True)
    token_hash = db.Column(db.String, nullable=False, unique=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, nullable=False)


def _now():
    # naive UTC, so it compares cleanly with what the database returns
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _hash(token):
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


@password_reset_bp.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    if not email:
        return jsonify({'error': 'Please enter your email'}), 400

    user = User.query.filter(db.func.lower(User.email) == email).first()
    if user:
        recent = PasswordResetToken.query.filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.created_at > _now() - timedelta(seconds=60),
        ).first()
        if not recent:
            token = secrets.token_urlsafe(32)
            db.session.add(PasswordResetToken(
                user_id=user.id,
                token_hash=_hash(token),
                expires_at=_now() + timedelta(hours=1),
                created_at=_now(),
            ))
            db.session.commit()

            link = f'{FRONTEND_URL}/reset-password?token={token}'
            if not os.getenv('RESEND_API_KEY'):
                print(f'[dev] password reset link: {link}')
            send_email(user.email, 'Reset your myadaptlearn password', reset_email_html(link))

    # same answer whether or not the email exists, so nobody can probe for accounts
    return jsonify({'message': 'If an account exists for that email, a reset link is on its way.'})


@password_reset_bp.route('/api/auth/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get('token') or ''
    password = data.get('password') or ''

    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400

    record = PasswordResetToken.query.filter_by(token_hash=_hash(token), used=False).first()
    if not record or record.expires_at < _now():
        return jsonify({'error': 'This reset link is invalid or has expired. Please request a new one.'}), 400

    user = db.session.get(User, record.user_id)
    if not user:
        return jsonify({'error': 'This reset link is invalid or has expired. Please request a new one.'}), 400

    user.password_hash = bcrypt.hashpw(
        password.encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')

    # use up every outstanding link for this user, not just this one
    PasswordResetToken.query.filter_by(user_id=user.id, used=False).update(
        {'used': True}, synchronize_session=False
    )
    db.session.commit()

    return jsonify({'message': 'Password updated. You can now log in.'})