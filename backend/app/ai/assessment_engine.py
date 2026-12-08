import re
from typing import Dict, Any, List, Tuple
from sqlalchemy.orm import Session
from backend.app.models.models import AssessmentQuestion, AssessmentAnswer, Assessment
from backend.app.ai.trust_engine import compute_trust_score

def evaluate_answer(
    question: AssessmentQuestion,
    answer_input: str,
    language: str = "en"
) -> Tuple[bool, float, str]:
    """
    Evaluates worker's response (either selected option A/B/C/D or spoken transcript).
    Returns (is_correct, confidence, explanation_feedback)
    """
    cleaned_input = answer_input.strip().upper()

    # 1. Direct Option match (A, B, C, D)
    if cleaned_input in ["A", "B", "C", "D", "OPTION A", "OPTION B", "OPTION C", "OPTION D"]:
        option_letter = cleaned_input[-1]
        is_correct = (option_letter == question.correct_option)
        confidence = 0.95
        feedback = question.explanation or ("Correct answer!" if is_correct else f"Incorrect. Correct option was {question.correct_option}.")
        return is_correct, confidence, feedback

    # 2. Semantic / Keyword Concept matching for spoken transcript
    expected_concepts = question.expected_concepts or []
    correct_option_text = getattr(question, f"option_{question.correct_option.lower()}", "").lower()
    spoken_text = answer_input.lower()

    matched_keywords = [
        kw for kw in expected_concepts
        if kw.lower() in spoken_text
    ]

    # If option text overlaps significantly or concepts match
    concept_match_ratio = len(matched_keywords) / max(len(expected_concepts), 1) if expected_concepts else 0.0
    text_overlap = any(word in spoken_text for word in correct_option_text.split() if len(word) > 3)

    if concept_match_ratio >= 0.5 or (text_overlap and len(spoken_text) > 5):
        is_correct = True
        confidence = min(0.70 + (concept_match_ratio * 0.25), 0.95)
        feedback = f"AI-assisted assessment verified your explanation covering key concepts: {', '.join(matched_keywords) if matched_keywords else 'Core trade knowledge'}."
    else:
        is_correct = False
        confidence = 0.85
        feedback = f"Key trade concepts were missing in response. {question.explanation or ''}"

    return is_correct, confidence, feedback

def calculate_assessment_result(
    db: Session,
    worker_id: str,
    assessment_id: str,
    submissions: List[Dict[str, Any]],
    language: str = "en"
) -> AssessmentAnswer:
    """
    Evaluates all submitted answers for an assessment, calculates total score %,
    saves record in DB and triggers Trust Score recalculation.
    """
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise ValueError("Assessment not found")

    total_questions = len(submissions)
    if total_questions == 0:
        raise ValueError("No answers submitted")

    correct_count = 0
    detailed_answers = []

    for item in submissions:
        q_id = item.get("question_id")
        ans_input = item.get("answer_text_or_option", "")
        
        q = db.query(AssessmentQuestion).filter(AssessmentQuestion.id == q_id).first()
        if not q:
            continue

        is_correct, conf, feedback = evaluate_answer(q, ans_input, language)
        if is_correct:
            correct_count += 1

        detailed_answers.append({
            "question_id": q_id,
            "question_text": q.question_text,
            "submitted_answer": ans_input,
            "correct_option": q.correct_option,
            "is_correct": is_correct,
            "confidence": conf,
            "feedback": feedback
        })

    score_percentage = (correct_count / total_questions) * 100.0
    passed = score_percentage >= assessment.passing_score

    # Save AssessmentAnswer
    answer_record = AssessmentAnswer(
        worker_id=worker_id,
        assessment_id=assessment_id,
        score=round(score_percentage, 1),
        confidence=0.90,
        passed=passed,
        language=language,
        answers_json={"submissions": detailed_answers, "correct_count": correct_count, "total": total_questions},
        feedback_notes=f"AI-assisted trade assessment scored {score_percentage:.0f}%. Status: {'PASSED' if passed else 'ACTION_RECOMMENDED'}"
    )
    db.add(answer_record)
    db.commit()
    db.refresh(answer_record)

    # Recalculate Trust Score
    compute_trust_score(db, worker_id)

    return answer_record
