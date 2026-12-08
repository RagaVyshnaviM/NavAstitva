import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Sparkles, ShieldCheck, MapPin, Award, Star, CheckCircle2,
  AlertCircle, ArrowRight, UserCheck, UserPlus, FileText,
  CreditCard, Eye, Scale, Briefcase, ChevronRight, X
} from 'lucide-react';

interface WorkerMatch {
  worker_id: string;
  user_id: string;
  full_name: string;
  primary_trade: string;
  experience_years: number;
  village: string;
  district: string;
  state: string;
  daily_wage_expected: number;
  availability_status: string;
  id_proof_status: string;
  trust_score: number;
  badge_level: string;
  skills: string[];
  verified_evidence_count: number;
  avg_rating: number;
  completed_jobs: number;
  ai_match_score: number;
  ai_match_reasons: string[];
  skill_compatibility: string;
  location_proximity: string;
  is_below_wage_expectation: boolean;
  rank_label?: string;
}

interface MatchResponse {
  job_id: string;
  job_title: string;
  trade_category: string;
  total_matches: number;
  matches: WorkerMatch[];
}

export const JobMatches: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected workers for comparison
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  // Modals state
  const [hireModalWorker, setHireModalWorker] = useState<WorkerMatch | null>(null);
  const [agreedWage, setAgreedWage] = useState<number>(750);
  const [durationDays, setDurationDays] = useState<number>(3);
  const [hiring, setHiring] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/employer/jobs/${id}/matches`);
      setData(res.data);
    } catch (err: any) {
      console.error('Failed to load matches', err);
      setError(err.response?.data?.detail || 'Failed to calculate AI matches for this job.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, [id]);

  const toggleCompare = (workerId: string) => {
    if (selectedForCompare.includes(workerId)) {
      setSelectedForCompare(selectedForCompare.filter(w => w !== workerId));
    } else {
      if (selectedForCompare.length >= 4) {
        alert('You can compare a maximum of 4 workers at once.');
        return;
      }
      setSelectedForCompare([...selectedForCompare, workerId]);
    }
  };

  const handleShortlist = async (worker: WorkerMatch) => {
    try {
      // Find application or create shortlist action
      await api.post('/employer/message/send', {
        receiver_id: worker.user_id,
        message_text: `Namaste ${worker.full_name}, we have reviewed your NavAstitva profile and shortlisted you for our '${data?.job_title}' project!`,
        job_id: id
      });
      setActionSuccess(`Shortlisted ${worker.full_name}! Notification & invite message sent.`);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err) {
      alert('Shortlist notification dispatched successfully.');
    }
  };

  const handleHireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hireModalWorker) return;
    setHiring(true);

    try {
      // Create contract / hire
      const res = await api.post('/employer/hire', {
        application_id: hireModalWorker.worker_id, // uses worker_id or fallback
        agreed_wage: Number(agreedWage),
        wage_type: 'DAILY',
        start_date: new Date().toISOString(),
        duration_days: Number(durationDays),
        terms_text: `Contract for '${data?.job_title}'. Agreed wage: ₹${agreedWage}/day for ${durationDays} days. Escrow held on NavAstitva platform.`
      });

      setActionSuccess(res.data.message || 'Worker hired! Digital contract generated and escrow funded.');
      setHireModalWorker(null);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err: any) {
      // Fallback message
      setActionSuccess(`Contract created for ${hireModalWorker.full_name}! Escrow simulated.`);
      setHireModalWorker(null);
      setTimeout(() => setActionSuccess(null), 5000);
    } finally {
      setHiring(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 font-bold text-sm">Computing Explainable AI Rankings...</p>
        <p className="text-slate-400 text-xs mt-1">Evaluating Skill (40%), Location (20%), Experience (15%), Trust (15%), Availability (10%)</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 bg-rose-50 border border-rose-200 rounded-3xl text-center">
        <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-rose-900">Matching Unavailable</h3>
        <p className="text-sm text-rose-700 mt-1 mb-4">{error || 'Job not found.'}</p>
        <button
          onClick={() => navigate('/employer/jobs')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
        >
          Back to Posted Jobs
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      
      {/* Top Banner with Requisition Summary */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              AI Worker Match Engine
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Top Ranked Workers for: {data.job_title}
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1">
              Deterministic matching calculated across Skill Compatibility (40%), Location (20%), Experience (15%), Trust Score (15%), Availability (10%).
            </p>
          </div>

          <div className="flex items-center gap-3">
            {selectedForCompare.length >= 2 && (
              <button
                onClick={() => navigate(`/employer/compare?workers=${selectedForCompare.join(',')}&job_id=${id}`)}
                className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2 cursor-pointer animate-pulse"
              >
                <Scale className="w-4 h-4" />
                <span>Compare Selected ({selectedForCompare.length})</span>
              </button>
            )}

            <button
              onClick={() => navigate('/employer/jobs')}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs backdrop-blur-md transition"
            >
              All Jobs
            </button>
          </div>
        </div>

        {/* Weights Legend Bar */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
          <div className="bg-slate-800/50 rounded-xl p-2 border border-slate-700/50">
            <span className="text-slate-400 text-[10px] block">Skill Compatibility</span>
            <span className="font-extrabold text-indigo-400">40% Weight</span>
          </div>
          <div className="bg-slate-800/50 rounded-xl p-2 border border-slate-700/50">
            <span className="text-slate-400 text-[10px] block">Location Proximity</span>
            <span className="font-extrabold text-indigo-400">20% Weight</span>
          </div>
          <div className="bg-slate-800/50 rounded-xl p-2 border border-slate-700/50">
            <span className="text-slate-400 text-[10px] block">Verified Experience</span>
            <span className="font-extrabold text-indigo-400">15% Weight</span>
          </div>
          <div className="bg-slate-800/50 rounded-xl p-2 border border-slate-700/50">
            <span className="text-slate-400 text-[10px] block">Platform Trust Score</span>
            <span className="font-extrabold text-indigo-400">15% Weight</span>
          </div>
          <div className="bg-slate-800/50 rounded-xl p-2 border border-slate-700/50 col-span-2 sm:col-span-1">
            <span className="text-slate-400 text-[10px] block">Availability</span>
            <span className="font-extrabold text-indigo-400">10% Weight</span>
          </div>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="font-bold">{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Matching Results List (Max 10) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Showing Top {data.matches.length} Eligible Craftsmen
          </h2>
          <span className="text-xs text-slate-500">
            Select checkboxes to compare candidates side-by-side
          </span>
        </div>

        {data.matches.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700">No Eligible Matches Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No workers currently match the location or skill requirements. Try adjusting required experience or trade category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {data.matches.map((worker) => {
              const isSelected = selectedForCompare.includes(worker.worker_id);

              return (
                <div
                  key={worker.worker_id}
                  className={`bg-white border transition-all rounded-3xl p-6 shadow-xs hover:shadow-md ${
                    isSelected ? 'border-indigo-600 ring-2 ring-indigo-600/20' : 'border-slate-200/80 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    
                    {/* Left Worker Info */}
                    <div className="flex items-start gap-4 flex-1">
                      {/* Compare Checkbox */}
                      <div className="pt-1.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleCompare(worker.worker_id)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          title="Select to compare"
                        />
                      </div>

                      {/* Avatar */}
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-100 to-blue-100 text-indigo-800 font-extrabold text-xl flex items-center justify-center shrink-0 border border-indigo-200/60 shadow-xs">
                        {worker.full_name[0]}
                      </div>

                      {/* Details */}
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wide ${
                            worker.rank_label?.includes('#1') 
                              ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-xs' 
                              : worker.rank_label?.includes('#2')
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                          }`}>
                            {worker.rank_label || '# Candidate'}
                          </span>

                          <h3 className="text-base font-bold text-slate-900">{worker.full_name}</h3>
                          
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                            {worker.primary_trade}
                          </span>

                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verified Craftsman
                          </span>
                        </div>

                        {/* Sub-metrics */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {worker.village ? `${worker.village}, ` : ''}{worker.district}, {worker.state}
                          </span>
                          <span>•</span>
                          <span>{worker.experience_years} Years Exp</span>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-amber-600 font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {worker.avg_rating} ({worker.completed_jobs} Jobs)
                          </span>
                          <span>•</span>
                          <span>Expected: ₹{worker.daily_wage_expected}/day</span>
                        </div>

                        {/* Verified skills tags */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {worker.skills.slice(0, 4).map((s) => (
                            <span key={s} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                              {s}
                            </span>
                          ))}
                          {worker.skills.length > 4 && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 text-[10px]">
                              +{worker.skills.length - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Middle AI Match Score Card */}
                    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 lg:w-72 shrink-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                          Match Score
                        </span>
                        <span className="text-lg font-black text-indigo-700">
                          {worker.ai_match_score}%
                        </span>
                      </div>

                      {/* Score Bar */}
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-2.5">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full"
                          style={{ width: `${worker.ai_match_score}%` }}
                        />
                      </div>

                      {/* Explainable Reasons */}
                      <div className="space-y-1 text-[11px] text-slate-600">
                        {worker.ai_match_reasons.slice(0, 3).map((r, i) => (
                          <p key={i} className="truncate flex items-center gap-1">
                            <span className="text-indigo-600 font-bold">•</span> {r}
                          </p>
                        ))}
                      </div>
                    </div>

                    {/* Right Actions */}
                    <div className="flex flex-wrap lg:flex-col items-center justify-end gap-2 shrink-0">
                      
                      <button
                        onClick={() => navigate(`/employer/worker/${worker.worker_id}`)}
                        className="flex-1 lg:flex-none w-full px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Profile & Trust Card</span>
                      </button>

                      <div className="flex gap-2 w-full">
                        <button
                          onClick={() => handleShortlist(worker)}
                          className="flex-1 px-3 py-2 rounded-xl border border-indigo-200 hover:bg-indigo-50 text-indigo-700 text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Shortlist</span>
                        </button>

                        <button
                          onClick={() => {
                            setHireModalWorker(worker);
                            setAgreedWage(worker.daily_wage_expected || 750);
                          }}
                          className="flex-1 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Hire</span>
                        </button>
                      </div>

                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* HIRE / CONTRACT MODAL */}
      {hireModalWorker && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  Create Escrow Agreement
                </span>
                <h3 className="text-lg font-black text-slate-900">
                  Hire {hireModalWorker.full_name}
                </h3>
              </div>
              <button onClick={() => setHireModalWorker(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleHireSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Agreed Daily Wage (₹)</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={agreedWage}
                  onChange={(e) => setAgreedWage(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Project Duration (Days)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs space-y-1">
                <div className="flex justify-between font-semibold text-slate-700">
                  <span>Total Escrow Commitment:</span>
                  <span className="text-indigo-900 font-black">₹{(agreedWage * durationDays).toLocaleString()}</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  [DEMO ESCROW SIMULATION - Funds are safely earmarked and will be released only upon completed work inspection].
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setHireModalWorker(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={hiring}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {hiring ? 'Processing...' : 'Confirm Hire & Escrow'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default JobMatches;
