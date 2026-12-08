import React, { useState, useEffect } from 'react';
import { 
  Award, Mic, MicOff, Volume2, CheckCircle2, AlertCircle, 
  ArrowRight, RotateCcw, Sparkles, Check, ChevronRight, CheckCircle 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { useVoice } from '../../context/VoiceContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { AssessmentQuestion } from '../../types';
import api from '../../services/api';

export const WorkerAssessment: React.FC = () => {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { language, t } = useI18n();
  const { isListening, isSupported, startListening, stopListening, speak } = useVoice();

  const fetchAssessments = async () => {
    setLoading(true);
    try {
      const [listRes, histRes] = await Promise.all([
        api.get('/assessments/list'),
        api.get('/assessments/my-history')
      ]);
      setAssessments(listRes.data);
      setHistory(histRes.data);
      if (listRes.data.length > 0) {
        const firstId = listRes.data[0].id;
        setSelectedAssessmentId(firstId);
        handleSelectAssessment(firstId);
      }
    } catch (err: any) {
      setError("Could not load assessments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, []);

  useEffect(() => {
    if (selectedAssessmentId) {
      handleSelectAssessment(selectedAssessmentId);
    }
  }, [language]);

  const formatQuestionAudio = (q: AssessmentQuestion) => {
    if (language === 'te') {
      return `${q.question_text}. ఆప్షన్ ఏ: ${q.option_a}. ఆప్షన్ బి: ${q.option_b}. ఆప్షన్ సి: ${q.option_c}. ఆప్షన్ డి: ${q.option_d}`;
    } else if (language === 'hi') {
      return `${q.question_text}। विकल्प A: ${q.option_a}। विकल्प B: ${q.option_b}। विकल्प C: ${q.option_c}। विकल्प D: ${q.option_d}`;
    }
    return `${q.question_text}. Option A: ${q.option_a}. Option B: ${q.option_b}. Option C: ${q.option_c}. Option D: ${q.option_d}`;
  };

  const handleSelectAssessment = async (assessmentId: string) => {
    setSelectedAssessmentId(assessmentId);
    setResult(null);
    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setSpokenTranscript('');
    try {
      const res = await api.get(`/assessments/${assessmentId}/questions?language=${language}`);
      setQuestions(res.data);
      if (res.data.length > 0) {
        speak(formatQuestionAudio(res.data[0]));
      }
    } catch (err) {
      console.warn(err);
    }
  };

  const currentQuestion = questions[currentQuestionIndex];

  useEffect(() => {
    if (currentQuestion) {
      speak(formatQuestionAudio(currentQuestion));
      setSpokenTranscript(userAnswers[currentQuestion.id] || '');
    }
  }, [currentQuestionIndex]);

  const handleVoiceAnswer = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening((text) => {
        setSpokenTranscript(text);
        if (currentQuestion) {
          setUserAnswers(prev => ({ ...prev, [currentQuestion.id]: text }));
        }
      });
    }
  };

  const handleOptionClick = (optionKey: string) => {
    if (!currentQuestion) return;
    setUserAnswers(prev => ({ ...prev, [currentQuestion.id]: optionKey }));
    setSpokenTranscript(`Option ${optionKey}`);
  };

  const handleSubmitQuiz = async () => {
    if (!selectedAssessmentId) return;
    setSubmitting(true);
    try {
      const submissions = questions.map(q => ({
        question_id: q.id,
        answer_text_or_option: userAnswers[q.id] || "B"
      }));

      const res = await api.post(`/assessments/${selectedAssessmentId}/submit`, {
        submissions,
        language
      });
      setResult(res.data);
      await fetchAssessments();
    } catch (err: any) {
      setError("Failed to submit assessment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading trade skill assessments..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('assessment')}</h1>
            <AudioButton textToRead="AI-assisted trade skill assessment. Answer questions by voice or touch to verify your craftsmanship knowledge and gain up to 25 Trust points." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Voice-friendly trade knowledge checks • Deterministic explainable scoring
          </p>
        </div>

        <div className="px-3 py-1.5 bg-forest-50 border border-forest-200 rounded-2xl text-xs font-bold text-forest-900 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-forest-700" />
          <span>AI-Assisted Assessment</span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchAssessments} />}

      {/* Trade Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {assessments.map((a) => (
          <button
            key={a.id}
            onClick={() => handleSelectAssessment(a.id)}
            className={`p-4 rounded-3xl border text-left transition active:scale-98 touch-target ${
              selectedAssessmentId === a.id
                ? 'bg-forest-800 text-white border-forest-900 shadow-lg'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                selectedAssessmentId === a.id ? 'bg-white/20 text-emerald-200' : 'bg-slate-100 text-slate-600'
              }`}>
                {a.skill_name}
              </span>
              <Award className={`w-4 h-4 ${selectedAssessmentId === a.id ? 'text-emerald-300' : 'text-slate-400'}`} />
            </div>
            <h4 className="font-extrabold text-sm truncate">{a.title}</h4>
            <p className={`text-xs mt-1 ${selectedAssessmentId === a.id ? 'text-emerald-100' : 'text-slate-500'}`}>
              {a.total_questions} Questions • {a.passing_score}% Pass
            </p>
          </button>
        ))}
      </div>

      {/* Assessment Question Box or Result */}
      {result ? (
        /* Result Screen */
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6 animate-fadeIn">
          <div className="text-center py-4">
            <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center text-white mb-3 shadow-lg ${
              result.passed ? 'bg-forest-800' : 'bg-amber-600'
            }`}>
              {result.passed ? <CheckCircle className="w-8 h-8 text-emerald-300" /> : <AlertCircle className="w-8 h-8" />}
            </div>
            <h3 className="text-2xl font-black text-slate-900">
              {result.passed ? t('quiz_passed') : 'Assessment Completed'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mt-1">
              {result.feedback}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-50 text-forest-900 border border-emerald-200 rounded-full font-black text-xl">
              <span>{Math.round(result.score)}% Score</span>
              <span className="text-xs font-semibold text-emerald-700">({result.correct_count} of {result.total_questions} Correct)</span>
            </div>
          </div>

          {/* Breakdown of questions */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Question Evaluation Details
            </h4>
            {result.answers_detail?.map((detail: any, idx: number) => (
              <div 
                key={idx}
                className={`p-4 rounded-2xl border text-left text-xs ${
                  detail.is_correct ? 'bg-emerald-50/70 border-emerald-200 text-slate-900' : 'bg-red-50/70 border-red-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold">Q{idx + 1}: {detail.question_text}</span>
                  <span className={`font-bold px-2 py-0.5 rounded-md text-[10px] ${detail.is_correct ? 'bg-emerald-200 text-emerald-900' : 'bg-red-200 text-red-900'}`}>
                    {detail.is_correct ? 'Correct' : 'Needs Review'}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">
                  <span className="font-semibold">Your Answer:</span> {detail.submitted_answer}
                </p>
                <p className="text-slate-700 font-medium mt-1">
                  <span className="font-semibold">Explanation:</span> {detail.feedback}
                </p>
              </div>
            ))}
          </div>

          <div className="flex justify-center pt-4">
            <button
              onClick={() => handleSelectAssessment(selectedAssessmentId!)}
              className="px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs rounded-2xl shadow-md transition touch-target"
            >
              Take Another Assessment
            </button>
          </div>
        </div>
      ) : questions.length > 0 && currentQuestion ? (
        /* Active Quiz Question Screen */
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          
          {/* Progress header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-slate-100 text-slate-800 text-xs font-bold rounded-full">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              <AudioButton
                textToRead={formatQuestionAudio(currentQuestion)}
                label="Listen Question & Options 🔊"
              />
            </div>

            <span className="text-xs font-bold text-slate-400 uppercase">
              Difficulty: {currentQuestion.difficulty}
            </span>
          </div>

          {/* Question Text */}
          <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
            {currentQuestion.question_text}
          </h3>

          {/* Voice Answering Hub */}
          <div className="p-6 bg-gradient-to-br from-forest-50 to-emerald-50 border border-forest-100 rounded-3xl text-center shadow-inner">
            <button
              onClick={handleVoiceAnswer}
              className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center shadow-lg transition-all transform active:scale-95 ${
                isListening ? 'bg-red-600 text-white animate-pulse' : 'bg-forest-800 text-white hover:bg-forest-900'
              }`}
            >
              {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            <p className="text-xs font-bold text-slate-800 mt-2">
              {isListening ? "Listening... Speak your explanation" : t('speak_your_answer')}
            </p>

            {spokenTranscript && (
              <div className="mt-3 p-3 bg-white border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 italic">
                "{spokenTranscript}"
              </div>
            )}
          </div>

          {/* Multiple Choice Touch Options */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Or Tap to Select Correct Option:
            </p>
            {[
              { key: 'A', text: currentQuestion.option_a },
              { key: 'B', text: currentQuestion.option_b },
              { key: 'C', text: currentQuestion.option_c },
              { key: 'D', text: currentQuestion.option_d },
            ].map((opt) => (
              <button
                key={opt.key}
                onClick={() => handleOptionClick(opt.key)}
                className={`w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 transition touch-target ${
                  userAnswers[currentQuestion.id] === opt.key || spokenTranscript.includes(opt.key)
                    ? 'bg-forest-800 text-white border-forest-900 shadow-md'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900'
                }`}
              >
                <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                  userAnswers[currentQuestion.id] === opt.key
                    ? 'bg-white text-forest-900'
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {opt.key}
                </span>
                <span className="text-xs font-semibold leading-snug">{opt.text}</span>
              </button>
            ))}
          </div>

          {/* Quiz Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30"
            >
              Previous
            </button>

            {currentQuestionIndex < questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                className="flex items-center gap-2 px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold rounded-2xl shadow-md transition touch-target"
              >
                <span>Next Question</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                disabled={submitting}
                className="flex items-center gap-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-2xl shadow-lg transition touch-target"
              >
                <span>{submitting ? "Evaluating with AI..." : "Submit AI Assessment"}</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
          <p className="text-sm text-slate-600">Select a trade assessment above to begin the voice skill quiz.</p>
        </div>
      )}

      {/* Past Assessment History */}
      {history.length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
            Past AI-Assisted Assessment Scores
          </h3>
          <div className="space-y-3">
            {history.map((h) => (
              <div key={h.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{h.skill_name}</h4>
                  <p className="text-slate-500 mt-0.5">{h.feedback}</p>
                </div>
                <div className="text-right">
                  <span className={`px-2.5 py-1 rounded-full font-bold text-xs ${h.passed ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                    {Math.round(h.score)}% Score
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
