from flask import Flask, jsonify, request, session
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv
from models import db, User
import os
from routes.auth import auth_bp
from routes.sessions import sessions_bp
from routes.user import user_bp
from routes.bookmarks import bookmarks_bp
from routes.courses import courses_bp
from datetime import date, timedelta
from routes.password_reset import password_reset_bp
from routes.plan import plan_bp

load_dotenv()

app = Flask(__name__)
CORS(app,
  supports_credentials=True,
  origins=[
    'http://localhost:5173',
    'https://adapt-learn-eta.vercel.app',
    'https://myadaptlearn.com',
    'https://www.myadaptlearn.com',
  ]
)


app.config['SECRET_KEY'] = os.getenv('SECRET_KEY')
app.config['SESSION_COOKIE_SAMESITE'] = 'None'
app.config['SESSION_COOKIE_SECURE'] = True

DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///adaptlearn.db')
if DATABASE_URL.startswith('postgres://'):
    DATABASE_URL = DATABASE_URL.replace('postgres://', 'postgresql://', 1)
app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

@app.route('/api/hello')
def hello():
    return jsonify({'message': 'AdaptLearn is alive'})

@app.route('/api/explain', methods=['POST'])
def explain():
    data = request.json
    if not data or not data.get('topic'):
        return jsonify({'error': 'Topic is required'}), 400
    if not data.get('style'):
        return jsonify({'error': 'Style is required'}), 400

    topic = data['topic']
    style = data['style']
    education_level = data.get('education_level')
    doc_text = data.get('doc_text')
    exam_board = data.get('exam_board')
    spec_code = data.get('spec_code')
    user_id = session.get('user_id')
    from services.plans import check_explain_allowed
    allowed, limit_message = check_explain_allowed(user_id)
    if not allowed:
        return jsonify({'error': limit_message, 'code': 'limit_reached'}), 402

    try:
        from services.claude_service import get_explanation
        explanation_text = get_explanation(topic, style, education_level, doc_text, exam_board, spec_code)

        # save to database if logged in
        session_id = None
        explanation_id = None

        if user_id:
            from models import LearningSession, Explanation
            from datetime import datetime

            # create session
            learning_session = LearningSession(
                user_id=user_id,
                topic=topic,
                initial_style=style,
                started_at=datetime.utcnow()
            )
            db.session.add(learning_session)
            db.session.flush()

            # create explanation
            explanation_record = Explanation(
                session_id=learning_session.id,
                style=style,
                prompt_sent=f"{education_level} | {style} | {topic}",
                response_text=explanation_text,
                attempt_number=1,
                model_used='claude-haiku-4-5-20251001'
            )
            db.session.add(explanation_record)
            db.session.commit()

            session_id = learning_session.id
            explanation_id = explanation_record.id

        return jsonify({
            'explanation': explanation_text,
            'style': style,
            'topic': topic,
            'session_id': session_id,
            'explanation_id': explanation_id,
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    
@app.route('/api/explanations/<int:explanation_id>/rag', methods=['PATCH'])
def rate_explanation(explanation_id):
    data = request.json
    rating = data.get('rating')

    if rating not in ['red', 'amber', 'green']:
        return jsonify({'error': 'Invalid rating'}), 400

    from models import Explanation
    explanation = Explanation.query.get(explanation_id)
    if not explanation:
        return jsonify({'error': 'Explanation not found'}), 404

    explanation.rag_rating = rating
    db.session.commit()

    return jsonify({
        'success': True,
        'next_action': 'quiz' if rating == 'green' else 'retry'
    })

@app.route('/api/quiz', methods=['POST'])
def quiz():
    data = request.json
    if not data or not data.get('explanation_text'):
        return jsonify({'error': 'Explanation text is required'}), 400
    explanation_text = data['explanation_text']
    num_questions = data.get('num_questions', 3)
    education_level = data.get('education_level')
    try:
        from services.claude_service import generate_quiz
        questions = generate_quiz(explanation_text, num_questions, education_level)
        return jsonify({'questions': questions, 'num_questions': num_questions})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/quiz/submit', methods=['POST'])
def submit_quiz():
    data = request.json
    explanation_id = data.get('explanation_id')
    answers = data.get('answers', [])
    questions = data.get('questions', [])

    if not explanation_id:
        return jsonify({'error': 'explanation_id required'}), 400

    try:
        from models import QuizResult, Explanation, LearningSession, UserStats
        import json

        correct_count = 0

        for i, question in enumerate(questions):
            user_answer = answers[i] if i < len(answers) else None
            is_correct = user_answer == question.get('correct_index')
            if is_correct:
                correct_count += 1

            result = QuizResult(
                explanation_id=explanation_id,
                question=question['question'],
                options=json.dumps(question['options']),
                correct_index=question['correct_index'],
                user_answer_index=user_answer,
                correct=is_correct
            )
            db.session.add(result)

        score_pct = round((correct_count / len(questions)) * 100) if questions else 0

        # update session score
        explanation = Explanation.query.get(explanation_id)
        if explanation:
            learning_session = LearningSession.query.get(explanation.session_id)
            if learning_session:
                learning_session.final_quiz_score = score_pct
                learning_session.completed_at = __import__('datetime').datetime.utcnow()

                # award XP
                xp_earned = max(5, 10 + max(0, score_pct - 60))
                learning_session.xp_earned = xp_earned

                # update user stats
                user_stats = UserStats.query.filter_by(
                    user_id=learning_session.user_id
                ).first()
                if user_stats:
                    user_stats.xp += xp_earned
                    user_stats.total_sessions += 1
                    user_stats.total_topics += 1
                
                # after updating user_stats xp


                if user_stats:
                    user_stats.xp += xp_earned
                    user_stats.total_sessions += 1
                    user_stats.total_topics += 1

    # update streak
                today = date.today()
                last = user_stats.last_active.date() if user_stats.last_active else None
                if last is None or last < today - timedelta(days=1):
                    user_stats.streak = 1
                elif last == today - timedelta(days=1):
                    user_stats.streak += 1
                # if last == today, streak stays same — already counted
                user_stats.last_active = __import__('datetime').datetime.utcnow()

        db.session.commit()

        return jsonify({
            'score_pct': score_pct,
            'correct_count': correct_count,
            'total': len(questions),
            'xp_earned': xp_earned if questions else 5
        })


    except Exception as e:
        return jsonify({'error': str(e)}), 500
@app.route('/api/extract', methods=['POST'])
def extract():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not logged in'}), 401
    from services.plans import can_use_documents
    if not can_use_documents(user_id):
        return jsonify({'error': 'Uploading a syllabus or document is a Premium feature.', 'code': 'premium_required'}), 402

    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    filename = file.filename
    ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''

    if ext not in ['pdf', 'pptx', 'txt', 'md']:
        return jsonify({'error': 'Unsupported file type'}), 400

    import tempfile
    import os

    with tempfile.NamedTemporaryFile(delete=False, suffix=f'.{ext}') as tmp:
        file.save(tmp.name)
        tmp_path = tmp.name

    try:
        # extract text
        text = ''
        if ext == 'pdf':
            import fitz
            doc = fitz.open(tmp_path)
            text = '\n'.join(page.get_text() for page in doc)
            doc.close()  # ← add this line to close before deleting
            if len(text.strip()) < 100:
                return jsonify({'error': 'PDF appears to be scanned — no text layer found'}), 400
        elif ext == 'pptx':
            from pptx import Presentation
            prs = Presentation(tmp_path)
            text = '\n'.join(
                tf.text for sl in prs.slides
                for sh in sl.shapes if sh.has_text_frame
                for tf in sh.text_frame.paragraphs
            )
        else:
            with open(tmp_path, encoding='utf-8') as f:
                text = f.read()

               # extract topics with Claude — chunked so long specs don't lose their back half
        import anthropic
        import re
        import json
        from concurrent.futures import ThreadPoolExecutor

        client = anthropic.Anthropic(api_key=os.getenv('ANTHROPIC_API_KEY'))

                

        CHUNK_SIZE = 15000
        chunks = [text[i:i + CHUNK_SIZE] for i in range(0, len(text), CHUNK_SIZE)]

        def extract_chunk(args):
            i, chunk = args
            prompt = f"""From this excerpt (part {i + 1} of {len(chunks)}) of an educational document, identify the main study topics — the level a student would title a revision session or flashcard deck around, not every individual sub-point, bullet, or numbered spec reference.
Group closely related sub-points together under one topic. Aim for roughly 3-10 topics per excerpt, not one per sentence.
Return ONLY a JSON array of short topic title strings, ordered logically.
No markdown, no preamble. If this excerpt is just a title page, contents page, or admin/copyright text with no real topics, return an empty array [].
Example: ["Multi-store model","Working memory","Encoding"]
Document excerpt: {chunk}"""
            message = client.messages.create(
                model='claude-haiku-4-5-20251001',
                max_tokens=2000,
                messages=[{'role': 'user', 'content': prompt}]
            )
            raw = message.content[0].text
            clean = re.sub(r'```json|```', '', raw).strip()
            start = clean.find('[')
            end = clean.rfind(']') + 1
            return json.loads(clean[start:end]) if start != -1 else []

        with ThreadPoolExecutor(max_workers=6) as executor:
            results = list(executor.map(extract_chunk, enumerate(chunks)))

        all_topics = [t for chunk_topics in results for t in chunk_topics]

        # dedupe while keeping order (case-insensitive)
        seen = set()
        topics = []
        for t in all_topics:
            key = t.strip().lower()
            if key and key not in seen:
                seen.add(key)
                topics.append(t.strip())
                # consolidate — chunk-level extraction still leaves near-duplicates and fragments
        if len(topics) > 30:
            consolidate_prompt = f"""Here is a raw list of topics extracted from a specification document. It's too granular and has overlap. Consolidate it into a clean list of well-scoped study topics a student would actually revise by — merge near-duplicates and closely related sub-points into single coherent topics, but don't merge genuinely distinct topics together.
Return ONLY a JSON array of the consolidated topic title strings, ordered logically. No markdown, no preamble.
Raw topics: {json.dumps(topics)}"""

            consolidate_message = client.messages.create(
                model='claude-haiku-4-5-20251001',
                max_tokens=4000,
                messages=[{'role': 'user', 'content': consolidate_prompt}]
            )
            raw = consolidate_message.content[0].text
            clean = re.sub(r'```json|```', '', raw).strip()
            start = clean.find('[')
            end = clean.rfind(']') + 1
            if start != -1:
                topics = json.loads(clean[start:end])

        return jsonify({
            'topics': topics,
            'doc_text': text[:8000],
            'filename': filename
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
    
app.register_blueprint(auth_bp)
app.register_blueprint(sessions_bp)
app.register_blueprint(user_bp)
app.register_blueprint(bookmarks_bp)
app.register_blueprint(courses_bp)
app.register_blueprint(password_reset_bp)
app.register_blueprint(plan_bp)

with app.app_context():
    db.create_all()
    print("Tables created!")



if __name__ == '__main__':
    app.run(debug=True)