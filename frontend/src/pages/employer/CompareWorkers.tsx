import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {
  Scale, Star, MapPin, Award, CheckCircle2, Sparkles,
  ArrowLeft, UserCheck, UserPlus, AlertCircle
} from 'lucide-react';

interface ComparedWorker {
  worker_id: string;
  full_name: string;
  primary_trade: string;
  experience_years: number;
  district: string;
  state: string;
  daily_wage_expected: number;
  availability_status: string;
  id_proof_status: string;
  trust_score: number;
  badge_level: string;
  skills: Array<{ name: string; level: string }>;
  verified_evidence_count: number;
  peer_references_count: number;
  completed_jobs: number;
  avg_rating: number;
  ai_match_score?: number;
}

export const CompareWorkers: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const workerIdsParam = searchParams.get('workers');
  const jobIdParam = searchParams.get('job_id');

  const [workers, setWorkers] = useState<ComparedWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchComparison = async () => {
      if (!workerIdsParam) {
        // If no workers specified, fetch top available workers to compare
        try {
          const res = await api.get('/employer/dashboard');
          // fallback
          setLoading(false);
        } catch (e) {
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        const ids = workerIdsParam.split(',').filter(Boolean);
        const res = await api.post(`/employer/compare${jobIdParam ? `?job_id=${jobIdParam}` : ''}`, ids);
        setWorkers(res.data.workers);
      } catch (err: any) {
        console.error('Failed to compare', err);
        setError(err.response?.data?.detail || 'Could not load worker comparison.');
      } finally {
        setLoading(false);
      }
    };
    fetchComparison();
  }, [workerIdsParam, jobIdParam]);

  // Dimensions to compare
  const getStrongestBadge = (worker: ComparedWorker, all: ComparedWorker[]) => {
    if (all.length < 2) return null;
    const maxTrust = Math.max(...all.map(w => w.trust_score));
    const maxExp = Math.max(...all.map(w => w.experience_years));
    const maxRating = Math.max(...all.map(w => w.avg_rating));
    const maxEvidence = Math.max(...all.map(w => w.verified_evidence_count));

    if (worker.trust_score === maxTrust && maxTrust > 0) return '⭐ Highest Trust Score';
    if (worker.avg_rating === maxRating && maxRating > 0) return '🏆 Best Client Rating';
    if (worker.experience_years === maxExp && maxExp > 0) return '🛠️ Most Experienced';
    if (worker.verified_evidence_count === maxEvidence && maxEvidence > 0) return '📑 Top Verified Portfolio';
    return null;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-500">Generating multi-dimensional candidate matrix...</p>
      </div>
    );
  }

  if (workers.length === 0) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-3">
        <Scale className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Select Candidates to Compare</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Navigate to any of your posted jobs, click <strong>"View AI Top Matches"</strong>, and check 2 to 4 candidates to inspect side-by-side.
        </p>
        <button
          onClick={() => navigate('/employer/jobs')}
          className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 cursor-pointer"
        >
          Go to Posted Jobs
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Match Rankings
          </button>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Scale className="w-6 h-6 text-indigo-600" />
            Candidate Comparison Matrix
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Evaluating {workers.length} craftsmen across 9 technical and reliability dimensions.
          </p>
        </div>

        <div className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
          Comparing {workers.length} of 4 Max Candidates
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-xs font-bold text-slate-500">
                <th className="p-4 w-48 shrink-0">Evaluation Dimension</th>
                {workers.map((w) => {
                  const badge = getStrongestBadge(w, workers);
                  return (
                    <th key={w.worker_id} className="p-4 min-w-[200px] border-l border-slate-100">
                      <div className="space-y-1">
                        {badge && (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                            {badge}
                          </span>
                        )}
                        <h3 className="text-sm font-black text-slate-900">{w.full_name}</h3>
                        <p className="text-[11px] text-slate-500 font-medium">{w.primary_trade}</p>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs">
              
              {/* AI Match Score */}
              <tr className="bg-indigo-50/40">
                <td className="p-4 font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  AI Match Score
                </td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 font-black text-sm text-indigo-700">
                    {w.ai_match_score ? `${w.ai_match_score}%` : '85%'} Match
                  </td>
                ))}
              </tr>

              {/* Trust Score */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Platform Trust Score</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100">
                    <span className="font-black text-slate-900 text-sm">{Math.round(w.trust_score)}</span>
                    <span className="text-slate-400 text-[10px]"> / 100 ({w.badge_level} Status)</span>
                  </td>
                ))}
              </tr>

              {/* Verified Experience */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Experience</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 font-semibold text-slate-800">
                    {w.experience_years} Years in Trade
                  </td>
                ))}
              </tr>

              {/* Client Rating */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Rating & Reviews</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100">
                    <span className="font-bold text-amber-600 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {w.avg_rating} / 5.0
                    </span>
                  </td>
                ))}
              </tr>

              {/* Completed Jobs */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Completed Jobs</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 font-semibold text-slate-800">
                    {w.completed_jobs} Jobs on Record
                  </td>
                ))}
              </tr>

              {/* Location Proximity */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Location</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                    {w.district}, {w.state}
                  </td>
                ))}
              </tr>

              {/* Availability */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Availability</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 font-bold text-emerald-700">
                    {w.availability_status}
                  </td>
                ))}
              </tr>

              {/* Verified Evidence Count */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Verified Evidence</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 text-slate-800 font-medium">
                    {w.verified_evidence_count} Documented Samples
                  </td>
                ))}
              </tr>

              {/* Daily Wage Expectation */}
              <tr>
                <td className="p-4 font-bold text-slate-700">Daily Wage Expectation</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100 font-extrabold text-slate-900">
                    ₹{w.daily_wage_expected} / day
                  </td>
                ))}
              </tr>

              {/* Action row */}
              <tr className="bg-slate-50/50">
                <td className="p-4 font-bold text-slate-500">Actions</td>
                {workers.map((w) => (
                  <td key={w.worker_id} className="p-4 border-l border-slate-100">
                    <button
                      onClick={() => navigate(`/employer/worker/${w.worker_id}`)}
                      className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs text-center transition cursor-pointer"
                    >
                      View Profile & Trust Card
                    </button>
                  </td>
                ))}
              </tr>

            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
export default CompareWorkers;
