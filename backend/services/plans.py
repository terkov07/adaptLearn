import os
from datetime import datetime, timezone

from models import db, LearningSession, Course

# Limits live here so you can change them in one place.
# The env overrides are only for testing (e.g. FREE_EXPLANATIONS_PER_MONTH=2 in .env).
PLANS = {
    'free': {
        'label': 'Free',
        'explanations_per_month': int(os.getenv('FREE_EXPLANATIONS_PER_MONTH', 30)),
        'max_courses': int(os.getenv('FREE_MAX_COURSES', 3)),
        'documents_per_course': 0,
        'scheduler': False,
        'spaced_repetition': False,
    },
    'premium': {
        'label': 'Premium',
        'explanations_per_month': 400,   # fair-use cap, not advertised as a number
        'max_courses': None,             # unlimited
        'documents_per_course': 1,
        'scheduler': False,
        'spaced_repetition': False,
    },
    'plus': {
        'label': 'Premium+',
        'explanations_per_month': 600,
        'max_courses': None,
        'documents_per_course': 10,
        'scheduler': True,
        'spaced_repetition': True,
    },
}


class UserPlan(db.Model):
    __tablename__ = 'user_plans'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False, unique=True, index=True)
    tier = db.Column(db.String, nullable=False, default='free')
    current_period_end = db.Column(db.DateTime)   # filled in when payments exist
    updated_at = db.Column(db.DateTime)


def _now():
    # naive UTC, matches what the database stores
    return datetime.now(timezone.utc).replace(tzinfo=None)


def get_tier(user_id):
    # During beta you can give everyone Premium with BETA_ALL_PREMIUM=1
    if os.getenv('BETA_ALL_PREMIUM') == '1':
        return 'premium'
    if not user_id:
        return 'free'
    plan = UserPlan.query.filter_by(user_id=user_id).first()
    if not plan or plan.tier not in PLANS:
        return 'free'
    if plan.current_period_end and plan.current_period_end < _now():
        return 'free'
    return plan.tier


def get_limits(user_id):
    return PLANS[get_tier(user_id)]


def _month_start():
    return _now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def explanations_used(user_id):
    return LearningSession.query.filter(
        LearningSession.user_id == user_id,
        LearningSession.started_at >= _month_start(),
    ).count()


def courses_used(user_id):
    return Course.query.filter_by(user_id=user_id).count()


def check_explain_allowed(user_id):
    """Returns (allowed, message)."""
    if not user_id:
        return False, 'Please log in to continue.'
    tier = get_tier(user_id)
    limits = PLANS[tier]
    cap = limits['explanations_per_month']
    if cap is not None and explanations_used(user_id) >= cap:
        if tier == 'free':
            return False, (f"You've used your {cap} free explanations for this month. "
                           "They reset on the 1st, or upgrade to Premium for much more.")
        return False, (f"You've reached this month's fair-use limit of {cap} explanations. "
                       "It resets on the 1st.")
    return True, ''


def check_course_allowed(user_id):
    """Returns (allowed, message)."""
    limits = get_limits(user_id)
    cap = limits['max_courses']
    if cap is not None and courses_used(user_id) >= cap:
        return False, (f"The {limits['label']} plan includes up to {cap} courses. "
                       "Delete one or upgrade to Premium for unlimited courses.")
    return True, ''


def can_use_documents(user_id):
    return get_limits(user_id)['documents_per_course'] > 0