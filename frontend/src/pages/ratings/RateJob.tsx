import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  CheckCircle2,
  Award,
  ArrowLeft,
  AlertTriangle,
  MessageSquare,
  ShieldCheck,
  Zap
} from 'lucide-react';
import axios from 'axios';

export const RateJob: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const queryRateeId = searchParams.get('ratee_id') || '';
  const queryJobId = jobId || searchParams.get('job_id') || '';

  const [targetJobId, setTargetJobId] = useState(queryJobId);
  const [rateeId, setRateeId] = useState(queryRateeId);
  const [rateeName, setRateeName] = useState('Counterparty');
  const [jobTitle, setJobTitle] = useState('Job Contract');

  // The 4 Core Rating Pillars
  const [qualityRating, setQualityRating] = useState(5);
  const [punctualityRating, setPunctualityRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [professionalismRating, setProfessionalismRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any | null>(null);

  useEffect(() => {
    if (targetJobId) {
      fetchJobDetails();
    }
  }, [targetJobId]);

  const fetchJobDetails = async () => {
    try {
      const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
      const res = await axios.get(`/api/v1/jobs/${targetJobId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.data) {
        setJobTitle(res.data.title || 'Job Contract');
        // If rateeId not explicitly passed, pick the employer or worker
        const user = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
        const currentUserId = user?.id || localStorage.getItem('user_id');
        if (!rateeId) {
          if (res.data.employer?.user_id && res.data.employer.user_id !== currentUserId) {
            setRateeId(res.data.employer.user_id);
            setRateeName(res.data.employer.organization_name || 'Employer');
          } else if (res.data.selected_worker_id) {
            setRateeId(res.data.selected_worker_id);
            setRateeName('Craftsman');
          }
        }
      }
    } catch (err) {
      console.warn('Could not auto-fetch job metadata:', err);
    }
  };

  const calculateOverallScore = () => {
    return ((qualityRating + punctualityRating + communicationRating + professionalismRating) / 4.0).toFixed(1);
  };

  const renderStarSelector = (
    label: string,
    description: string,
    value: number,
    onChange: (val: number) => void
  ) => {
    return (
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <div>
            <h4 className="text-sm font-bold text-slate-800">{label}</h4>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                className="p-1 text-slate-300 hover:text-amber-400 focus:outline-none transition-transform hover:scale-110"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= value ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
            <span className="font-bold text-slate-700 text-xs w-6 text-right ml-1">
              {value}.0
            </span>
          </div>
        </div>
      </div>
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetJobId.trim()) {
      setErrorMsg('Please specify Job ID.');
      return;
    }
    if (!rateeId.trim()) {
      setErrorMsg('Please specify Ratee User ID.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
      const payload = {
        job_id: targetJobId,
        ratee_id: rateeId,
        quality_rating: qualityRating,
        punctuality_rating: punctualityRating,
        communication_rating: communicationRating,
        professionalism_rating: professionalismRating,
        review_text: reviewText.trim()
      };

      const res = await axios.post('/api/v1/ratings/', payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      setSuccessResult(res.data);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to submit rating';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successResult) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Mutual Rating Submitted!</h2>
        <p className="text-sm text-slate-600 mt-2">
          Your feedback has been verified and recorded on the immutable contract history.
        </p>

        <div className="my-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl max-w-sm mx-auto">
          <div className="flex items-center justify-between text-xs mb-1 text-slate-500">
            <span>Overall Score Given</span>
            <span className="font-bold text-slate-800">{successResult.score}★</span>
          </div>
          {successResult.updated_trust_score && (
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 pt-2 border-t border-slate-200">
              <span>Recalculated Trust Score</span>
              <span>{successResult.updated_trust_score}/100</span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/trust/explain"
            className="px-6 py-2.5 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition"
          >
            Inspect Trust Breakdown
          </Link>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 transition"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Back link */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-semibold border border-amber-200">
          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> Mutual Performance Evaluation
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="border-b border-slate-100 pb-5 mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Submit Rating for Completed Contract
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ratings directly calibrate explainable Trust Scores and unlock higher tier badges. Rate honestly across all 4 parameters.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Rating submission error</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Target contract and counterparty metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job ID <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={targetJobId}
                onChange={(e) => setTargetJobId(e.target.value)}
                placeholder="Enter Job ID"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ratee User ID <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={rateeId}
                onChange={(e) => setRateeId(e.target.value)}
                placeholder="User ID being rated"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* The 4 Core Rating Criteria */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
              Evaluate 4 Core Competencies
            </label>

            {renderStarSelector(
              'Quality of Work',
              'Craftsmanship accuracy, durability, and compliance with task requirements',
              qualityRating,
              setQualityRating
            )}

            {renderStarSelector(
              'Punctuality',
              'Arrival on schedule, adherence to milestones, and timely completion',
              punctualityRating,
              setPunctualityRating
            )}

            {renderStarSelector(
              'Communication',
              'Clarity, responsiveness to inquiries, and transparency throughout project',
              communicationRating,
              setCommunicationRating
            )}

            {renderStarSelector(
              'Professionalism',
              'Fair conduct, respectful demeanor, and adherence to safety protocols',
              professionalismRating,
              setProfessionalismRating
            )}
          </div>

          {/* Overall Score Banner */}
          <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              <div>
                <span className="font-bold text-slate-800 text-xs block">Synthesized Rating</span>
                <span className="text-[11px] text-slate-500">Average of all 4 competency scores</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-indigo-600 font-mono">
                {calculateOverallScore()}
              </span>
              <span className="text-xs text-slate-400 font-bold"> / 5.0★</span>
            </div>
          </div>

          {/* Review Text */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Public Review Comment <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              placeholder="Highlight standout craftsmanship, honesty, or specific recommendations..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 border border-slate-300 text-slate-700 text-xs font-medium rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Recording Rating...' : 'Submit Rating & Update Trust'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
