import React, { useState, useEffect } from 'react';
import { 
  Briefcase, MapPin, Calendar, IndianRupee, Sparkles, 
  CheckCircle2, Users, Search, Filter, AlertCircle, ArrowRight 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { FairWageBadge } from '../../components/jobs/FairWageBadge';
import { Job, JobApplication } from '../../types';
import api from '../../services/api';

export const WorkerJobs: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [myApplications, setMyApplications] = useState<JobApplication[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [proposedWage, setProposedWage] = useState<number | undefined>(undefined);
  const [applying, setApplying] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { t } = useI18n();

  const fetchJobsData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        api.get('/jobs/recommendations'),
        api.get('/jobs/my-applications')
      ]);
      setJobs(jobsRes.data);
      setMyApplications(appsRes.data);
    } catch (err: any) {
      setError("Could not load recommended jobs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobsData();
  }, []);

  const handleApply = async (job: Job) => {
    setApplying(true);
    try {
      await api.post('/jobs/apply', {
        job_id: job.id,
        proposed_wage: proposedWage || job.wage_amount,
        cover_note: coverNote || "I am available and interested in this project."
      });

      setSelectedJob(null);
      setCoverNote('');
      setAppliedSuccess(`Application submitted for '${job.title}'!`);
      setTimeout(() => setAppliedSuccess(null), 4000);
      await fetchJobsData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to submit application.");
    } finally {
      setApplying(false);
    }
  };

  const isJobApplied = (jobId: string) => {
    return myApplications.some(app => app.job_id === jobId);
  };

  if (loading) {
    return <LoadingState message="Matching your skills and trust score with local jobs..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('jobs')}</h1>
            <AudioButton textToRead="Recommended jobs matched with your primary craft, district location, and verified Trust Score. Each job includes transparent fair wage analysis." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            AI-powered skill matching • Escrow-backed contracts • Regional wage transparency
          </p>
        </div>

        <div className="px-3 py-1.5 bg-forest-50 border border-forest-200 rounded-2xl text-xs font-bold text-forest-900 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-forest-700" />
          <span>{jobs.length} Matches Found</span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchJobsData} />}

      {appliedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{appliedSuccess}</span>
        </div>
      )}

      {/* Jobs List */}
      <div className="space-y-6">
        {jobs.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No open jobs matching your trade right now.</p>
            <p className="text-xs text-slate-500 mt-1">Check back soon or broaden your trade skills in profile.</p>
          </div>
        ) : (
          jobs.map((job) => {
            const hasApplied = isJobApplied(job.id);
            const jobAudio = `${job.title} posted by ${job.employer_name} in ${job.location_village || 'village'}, ${job.location_district}. Wage offered is ₹${job.wage_amount} per ${job.wage_type.toLowerCase()} for ${job.duration_days} days. AI match score is ${job.ai_match_score || 85} percent.`;

            return (
              <div 
                key={job.id}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all space-y-4 relative overflow-hidden"
              >
                {/* Top Badge Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-forest-100 text-forest-900 text-xs font-bold rounded-full">
                      {job.trade_category}
                    </span>
                    {job.escrow_funded && (
                      <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Escrow Funded (₹{job.escrow_amount.toLocaleString()})</span>
                      </span>
                    )}
                  </div>

                  {/* AI Match Score Badge */}
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1 bg-gradient-to-r from-emerald-600 to-forest-800 text-white rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-xs">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                      <span>{Math.round(job.ai_match_score || 85)}% AI Match</span>
                    </div>
                    <AudioButton textToRead={jobAudio} size="sm" />
                  </div>
                </div>

                {/* Job Title & Employer Info */}
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900">{job.title}</h3>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
                    Posted by <span className="text-slate-800 font-bold">{job.employer_name}</span>
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-2 leading-relaxed">
                    {job.description}
                  </p>
                </div>

                {/* Match Explainability Reasons */}
                {job.ai_match_reasons && job.ai_match_reasons.length > 0 && (
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/60 text-xs">
                    <p className="font-bold text-slate-700 text-[11px] uppercase tracking-wider mb-1">
                      Why this job matches you:
                    </p>
                    <div className="flex flex-wrap gap-2 text-forest-900 font-medium">
                      {job.ai_match_reasons.map((r, i) => (
                        <span key={i} className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200">
                          <span className="text-emerald-600">✓</span> {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Fair Wage Benchmark Component */}
                <FairWageBadge 
                  offeredWage={job.wage_amount}
                  minFairWage={job.recommended_wage_min}
                  maxFairWage={job.recommended_wage_max}
                  wageType={job.wage_type}
                  isBelowBenchmark={job.is_below_benchmark}
                />

                {/* Key Job Meta & Actions */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-forest-700" />
                      {job.location_village ? `${job.location_village}, ` : ''}{job.location_district}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4 text-forest-700" />
                      {job.duration_days} Days Project
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4 text-forest-700" />
                      {job.vacancies} Vacancy
                    </span>
                  </div>

                  <div>
                    {hasApplied ? (
                      <span className="px-6 py-2.5 bg-emerald-100 text-emerald-900 font-bold text-xs rounded-xl flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Application Submitted</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs rounded-2xl shadow-md transition active:scale-95 touch-target"
                      >
                        {t('apply_now')} →
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* Apply Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="text-xl font-black text-slate-900">
              Apply for {selectedJob.title}
            </h3>
            <p className="text-xs text-slate-500">
              Contractor: <span className="font-bold text-slate-800">{selectedJob.employer_name}</span>
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Your Proposed Daily Rate (INR)
              </label>
              <input
                type="number"
                defaultValue={selectedJob.wage_amount}
                onChange={(e) => setProposedWage(parseFloat(e.target.value))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Short Note / Availability (संदेश)
              </label>
              <textarea
                rows={3}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="e.g. I have 7 years of timber joinery experience and can start on Monday."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-forest-700 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleApply(selectedJob)}
                disabled={applying}
                className="px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs rounded-2xl shadow-md transition active:scale-95 disabled:opacity-50 touch-target"
              >
                {applying ? "Submitting..." : "Confirm 1-Tap Application"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
