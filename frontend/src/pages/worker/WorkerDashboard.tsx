import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, Award, Briefcase, IndianRupee, CheckCircle, 
  ArrowRight, Mic, Sparkles, AlertCircle, Clock, FileCheck, 
  TrendingUp, Users, ChevronRight, CheckCircle2, Star,
  ShieldAlert, FileText, Image as ImageIcon, Scale, Volume2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { useVoice } from '../../context/VoiceContext';
import { AudioButton } from '../../components/voice/AudioButton';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import api from '../../services/api';

export const WorkerDashboard: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availabilityUpdating, setAvailabilityUpdating] = useState(false);

  const { user } = useAuth();
  const { t, language } = useI18n();
  const { startListening, isListening, speak } = useVoice();
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/workers/dashboard-summary');
      setSummary(res.data);
    } catch (err: any) {
      console.warn("Failed to load dashboard summary:", err);
      setError("Could not connect to backend server. Please check your network and retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleAvailabilityChange = async (newStatus: string) => {
    setAvailabilityUpdating(true);
    try {
      await api.put(`/workers/availability?status=${newStatus}`);
      setSummary((prev: any) => ({ ...prev, current_availability: newStatus }));
    } catch (err) {
      console.warn(err);
    } finally {
      setAvailabilityUpdating(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading your NavAstitva Dashboard..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={fetchDashboardData} />;
  }

  const workerName = summary?.worker_name || user?.name || "Craftsman";
  const greetingAudio = `${t('namaste')}, ${workerName}. Your Trust Score is ${Math.round(summary?.trust_score || 0)} out of 100 with ${summary?.trust_badge || 'Bronze'} badge. You have ${summary?.active_jobs_count || 0} active jobs and ₹${summary?.total_earnings_inr || 0} total earnings. How can NavAstitva assist you today?`;

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Banner / Welcome Area */}
      <div className="bg-gradient-to-r from-forest-900 via-forest-800 to-forest-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-emerald-300 border border-white/10 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>SIH 2026 Rural Development</span>
              </span>
              <AudioButton textToRead={greetingAudio} size="sm" className="bg-white/20 text-white border-white/30 hover:bg-white/30" />
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              {t('namaste')}, {workerName} 🙏
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-emerald-100/90 font-medium">
              {summary?.primary_trade} • {summary?.location}
            </p>

            {/* Profile Completion Bar */}
            <div className="mt-4 flex items-center gap-3 max-w-sm">
              <div className="flex-1 bg-black/30 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${summary?.profile_completion_percentage || 40}%` }}
                />
              </div>
              <span className="text-xs font-bold text-emerald-200">
                {summary?.profile_completion_percentage}% Profile
              </span>
            </div>
          </div>

          {/* Quick Voice Assistant Trigger Button */}
          <div className="flex flex-col items-center sm:items-end w-full sm:w-auto">
            <button
              onClick={() => startListening()}
              className="w-full sm:w-auto flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-extrabold text-sm rounded-2xl shadow-xl shadow-emerald-950/30 transition transform hover:scale-105 active:scale-95 touch-target"
            >
              <Mic className={`w-6 h-6 ${isListening ? 'animate-pulse text-amber-200' : ''}`} />
              <span>{isListening ? t('listening') : t('ask_navastitva')}</span>
            </button>
            <p className="text-[11px] text-emerald-200 mt-2 text-center sm:text-right font-medium">
              Say "{t('cmd_jobs')}" or "{t('cmd_trust')}"
            </p>
          </div>
        </div>
      </div>

      {/* Primary Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Trust Score Card */}
        <Link 
          to="/worker/trust-card"
          className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-forest-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('trust_score_title')}</span>
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-xl group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-5 h-5 text-forest-700" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-3xl sm:text-4xl font-black text-slate-900 flex items-baseline">
              <span>{Math.round(summary?.trust_score || 0)}</span>
              <span className="text-sm font-bold text-slate-400">/100</span>
            </div>
            <span className="inline-block mt-1 px-2.5 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
              {summary?.trust_badge} Badge
            </span>
          </div>
          <span className="text-xs text-forest-800 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            View Trust Card <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {/* Total Earnings & Escrow */}
        <Link 
          to="/worker/earnings"
          className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-forest-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('total_earnings')}</span>
            <div className="p-2 bg-blue-50 text-blue-800 rounded-xl group-hover:scale-110 transition-transform">
              <IndianRupee className="w-5 h-5 text-blue-700" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 truncate">
              ₹{(summary?.total_earnings_inr || 0).toLocaleString()}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              ₹{(summary?.escrow_locked_inr || 0).toLocaleString()} in Escrow Vault
            </p>
          </div>
          <span className="text-xs text-blue-800 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            Earnings History <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {/* Digital Contracts */}
        <Link 
          to="/worker/agreements"
          className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-purple-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('agreements')}</span>
            <div className="p-2 bg-purple-50 text-purple-800 rounded-xl group-hover:scale-110 transition-transform">
              <FileText className="w-5 h-5 text-purple-700" />
            </div>
          </div>
          <div className="my-2">
            <div className="text-3xl sm:text-4xl font-black text-slate-900">
              {summary?.active_jobs_count || 0}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              Escrow Guaranteed Contracts
            </p>
          </div>
          <span className="text-xs text-purple-800 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            View Contracts <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {/* Ratings & Reviews */}
        <Link 
          to="/worker/ratings"
          className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-amber-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('ratings')}</span>
            <div className="p-2 bg-amber-50 text-amber-800 rounded-xl group-hover:scale-110 transition-transform">
              <Star className="w-5 h-5 text-amber-600 fill-amber-500" />
            </div>
          </div>
            <div className="text-3xl sm:text-4xl font-black text-slate-900 flex items-baseline gap-1">
              <span>{(summary?.ratings_count && summary?.ratings_count > 0) ? Number(summary.average_rating).toFixed(1) : "0.0"}</span>
              <span className="text-xs font-bold text-slate-400">/ 5.0</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {(summary?.ratings_count && summary?.ratings_count > 0) ? `${summary.ratings_count} Employer Reviews` : "No Ratings Yet (New Profile)"}
            </p>
          <span className="text-xs text-amber-800 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            View Ratings <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      {/* Availability Status Management Component */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-forest-700" />
              <span>{t('current_availability')}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Control when contractors and village co-operatives can match with you.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleAvailabilityChange('AVAILABLE')}
              disabled={availabilityUpdating}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition touch-target ${
                summary?.current_availability === 'AVAILABLE'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              🟢 {t('available_now')}
            </button>
            <button
              onClick={() => handleAvailabilityChange('BUSY')}
              disabled={availabilityUpdating}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition touch-target ${
                summary?.current_availability === 'BUSY'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              🟡 {t('busy')}
            </button>
            <button
              onClick={() => handleAvailabilityChange('NOT_AVAILABLE')}
              disabled={availabilityUpdating}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition touch-target ${
                summary?.current_availability === 'NOT_AVAILABLE'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              🔴 {t('not_available')}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div>
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">
          {t('quick_actions')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          
          <Link
            to="/worker/agreements"
            className="p-5 bg-gradient-to-br from-purple-50 to-indigo-100/60 border border-purple-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <FileText className="w-6 h-6 text-purple-300" />
            </div>
            <div>
              <h4 className="font-bold text-purple-950 text-sm">{t('agreements')}</h4>
              <p className="text-xs text-purple-800 mt-0.5 font-medium">Digital contracts & escrow</p>
            </div>
          </Link>

          <Link
            to="/worker/ratings"
            className="p-5 bg-gradient-to-br from-amber-50 to-orange-100/60 border border-amber-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <Star className="w-6 h-6 text-amber-300 fill-amber-300" />
            </div>
            <div>
              <h4 className="font-bold text-amber-950 text-sm">{t('ratings')}</h4>
              <p className="text-xs text-amber-800 mt-0.5 font-medium">Employer reviews & feedback</p>
            </div>
          </Link>

          <Link
            to="/worker/disputes"
            className="p-5 bg-gradient-to-br from-red-50 to-rose-100/60 border border-red-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-red-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <ShieldAlert className="w-6 h-6 text-red-300" />
            </div>
            <div>
              <h4 className="font-bold text-red-950 text-sm">{t('disputes')}</h4>
              <p className="text-xs text-red-800 mt-0.5 font-medium">Arbitration & payment help</p>
            </div>
          </Link>

          <Link
            to="/trust/explain"
            className="p-5 bg-gradient-to-br from-teal-50 to-emerald-100/60 border border-teal-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-teal-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <TrendingUp className="w-6 h-6 text-teal-300" />
            </div>
            <div>
              <h4 className="font-bold text-teal-950 text-sm">{t('trust_breakdown')}</h4>
              <p className="text-xs text-teal-800 mt-0.5 font-medium">Explainable AI score details</p>
            </div>
          </Link>

          <Link
            to="/worker/jobs"
            className="p-5 bg-gradient-to-br from-forest-50 to-emerald-100/60 border border-forest-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-forest-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <Briefcase className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h4 className="font-bold text-forest-950 text-sm">{t('apply_jobs')}</h4>
              <p className="text-xs text-forest-800 mt-0.5 font-medium">AI match & fair wage range</p>
            </div>
          </Link>

          <Link
            to="/worker/assessment"
            className="p-5 bg-gradient-to-br from-blue-50 to-sky-100/60 border border-blue-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <Award className="w-6 h-6 text-sky-300" />
            </div>
            <div>
              <h4 className="font-bold text-blue-950 text-sm">AI Skill Quiz</h4>
              <p className="text-xs text-blue-800 mt-0.5 font-medium">Voice trade quiz (+25 pts)</p>
            </div>
          </Link>

          <Link
            to="/worker/onboarding"
            className="p-5 bg-gradient-to-br from-emerald-50 to-teal-100/60 border border-emerald-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <Mic className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-950 text-sm">{t('voice_onboarding')}</h4>
              <p className="text-xs text-emerald-800 mt-0.5 font-medium">Voice profile & trade setup</p>
            </div>
          </Link>

          <Link
            to="/worker/evidence"
            className="p-5 bg-gradient-to-br from-indigo-50 to-violet-100/60 border border-indigo-200 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <Sparkles className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <h4 className="font-bold text-indigo-950 text-sm">{t('upload_proof')}</h4>
              <p className="text-xs text-indigo-800 mt-0.5 font-medium">Add certificate or work photo</p>
            </div>
          </Link>

          <Link
            to="/worker/portfolio"
            className="p-5 bg-gradient-to-br from-slate-100 to-slate-200/60 border border-slate-300 rounded-3xl hover:shadow-md transition flex flex-col justify-between group"
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform mb-3">
              <ImageIcon className="w-6 h-6 text-slate-300" />
            </div>
            <div>
              <h4 className="font-bold text-slate-950 text-sm">{t('portfolio')}</h4>
              <p className="text-xs text-slate-700 mt-0.5 font-medium">Vernacular audio showcase</p>
            </div>
          </Link>

        </div>

      </div>

    </div>
  );
};
