import os

from flask import Blueprint, jsonify, request, session

from models import db
from services.plans import (
    PLANS, UserPlan, get_tier, explanations_used, courses_used, _now,
)

plan_bp = Blueprint('plan', __name__)


@plan_bp.route('/api/plan', methods=['GET'])
def get_plan():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not logged in'}), 401

    tier = get_tier(user_id)
    limits = PLANS[tier]
    return jsonify({
        'tier': tier,
        'label': limits['label'],
        'limits': {
            'explanations_per_month': limits['explanations_per_month'],
            'max_courses': limits['max_courses'],
            'documents_per_course': limits['documents_per_course'],
            'spaced_repetition': limits['spaced_repetition'],
            'scheduler': limits['scheduler'],
        },
        'usage': {
            'explanations_used': explanations_used(user_id),
            'courses_used': courses_used(user_id),
        },
        'beta_all_premium': os.getenv('BETA_ALL_PREMIUM') == '1',
        'dev_switch': os.getenv('ALLOW_DEV_PLAN_SWITCH') == '1',
    })


@plan_bp.route('/api/plan/dev-set', methods=['POST'])
def dev_set_plan():
    # Testing only: does nothing unless ALLOW_DEV_PLAN_SWITCH=1 is set.
    if os.getenv('ALLOW_DEV_PLAN_SWITCH') != '1':
        return jsonify({'error': 'Not found'}), 404

    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not logged in'}), 401

    data = request.get_json(silent=True) or {}
    tier = data.get('tier')
    if tier not in PLANS:
        return jsonify({'error': 'Unknown tier'}), 400

    plan = UserPlan.query.filter_by(user_id=user_id).first()
    if not plan:
        plan = UserPlan(user_id=user_id, tier=tier, updated_at=_now())
        db.session.add(plan)
    else:
        plan.tier = tier
        plan.updated_at = _now()
    db.session.commit()
    return jsonify({'tier': tier})