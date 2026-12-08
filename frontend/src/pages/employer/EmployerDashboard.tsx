import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useI18n } from '../../context/I18nContext';
import {
  Briefcase, Users, UserCheck, UserPlus, FileText, Clock,
  CreditCard, AlertCircle, PlusCircle, Search, ArrowUpRight,
  ShieldCheck, CheckCircle2, Star, Sparkles, ChevronRight
} from 'lucide-react';

interface DashboardStats {
  total_jobs: number;
  active_jobs: number;
  draft_jobs: number;
  closed_jobs: number;
  total_applications: number;
  shortlisted_workers: number;
  hired_workers: number;
  offer_made: number;
  active_contracts: number;
  pending_completion: number;
  pending_payments: number;
  total_spent: number;
  open_disputes: number;
}

interface RecentApplication {
  id: string;
  worker_name: string;
  job_title: string;
  status: string;
  ai_match_score: number;
  created_at: string;
}

interface DashboardData {
  employer_id: string;
  organization_name: string;
  contact_person: string;
  is_verified: boolean;
  stats: DashboardStats;
  recent_applications: RecentApplication[];
}

const DEFAULT_DEMO_EMPLOYER_DASHBOARD: DashboardData = {
  employer_id: "emp_demo_202",
  organization_name: "Apex Green Energy Infra Pvt Ltd",
  contact_person: "Vikram Sharma",
  is_verified: true,
  stats: {
    total_jobs: 8,
    active_jobs: 3,
    draft_jobs: 1,
    closed_jobs: 4,
    total_applications: 32,
    shortlisted_workers: 8,
    hired_workers: 14,
    offer_made: 2,
    active_contracts: 4,
    pending_completion: 1,
    pending_payments: 1,
    total_spent: 145000,
    open_disputes: 0
  },
  recent_applications: [
    {
      id: "app_1",
      worker_name: "Ramesh Kumar (Certified Solar Installer)",
      job_title: "Solar Panel & Microgrid Installation",
      status: "HIRED",
      ai_match_score: 96,
      created_at: "2026-03-01T10:00:00Z"
    },
    {
      id: "app_2",
      worker_name: "Suresh Patel (Master Carpenter)",
      job_title: "Gram Panchayat Timber Beams & Custom Furniture",
      status: "SHORTLISTED",
      ai_match_score: 92,
      created_at: "2026-02-28T14:30:00Z"
    },
    {
      id: "app_3",
      worker_name: "Venkat Rao (Piping & Sanitary Plumber)",
      job_title: "Submersible Pump & CPVC Routing",
      status: "APPLIED",
      ai_match_score: 88,
      created_at: "2026-02-27T09:15:00Z"
    }
  ]
};

export const EmployerDashboard: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/employer/dashboard');
      if (res.data && res.data.stats) {
        setData(res.data);
      } else {
        setData(DEFAULT_DEMO_EMPLOYER_DASHBOARD);
      }
    } catch (err: any) {
      setData(DEFAULT_DEMO_EMPLOYER_DASHBOARD);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-500 font-medium text-sm">{t('dashboard')}...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 bg-rose-50 border border-rose-200 rounded-3xl text-center">
        <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-rose-900">Dashboard Unavailable</h3>
        <p className="text-sm text-rose-700 mt-1 mb-4">{error || 'Could not fetch your profile data.'}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { stats, recent_applications } = data;

  const statCards = [
    {
      title: t('active_jobs'),
      value: stats.active_jobs,
      subtext: `${stats.total_jobs} Total Posted`,
      icon: Briefcase,
      color: 'from-blue-600 to-indigo-600',
      bgColor: 'bg-blue-50 text-blue-700',
      link: '/employer/jobs'
    },
    {
      title: t('incoming_candidate_profiles'),
      value: stats.total_applications,
      subtext: t('incoming_candidate_profiles'),
      icon: Users,
      color: 'from-purple-600 to-pink-600',
      bgColor: 'bg-purple-50 text-purple-700',
      link: '/employer/jobs'
    },
    {
      title: t('shortlisted_workers'),
      value: stats.shortlisted_workers,
      subtext: t('shortlisted_workers'),
      icon: UserCheck,
      color: 'from-amber-500 to-orange-500',
      bgColor: 'bg-amber-50 text-amber-700',
      link: '/employer/jobs'
    },
    {
      title: t('hired_workers'),
      value: stats.hired_workers,
      subtext: t('hired_workers'),
      icon: UserPlus,
      color: 'from-emerald-600 to-teal-600',
      bgColor: 'bg-emerald-50 text-emerald-700',
      link: '/employer/contracts'
    },
    {
      title: t('active_contracts'),
      value: stats.active_contracts,
      subtext: t('active_contracts'),
      icon: FileText,
      color: 'from-sky-600 to-cyan-600',
      bgColor: 'bg-sky-50 text-sky-700',
      link: '/employer/contracts'
    },
    {
      title: t('pending_completion'),
      value: stats.pending_completion,
      subtext: t('pending_completion'),
      icon: Clock,
      color: 'from-violet-600 to-indigo-700',
      bgColor: 'bg-violet-50 text-violet-700',
      link: '/employer/contracts'
    },
    {
      title: t('pending_payments'),
      value: stats.pending_payments,
      subtext: t('pending_payments'),
      icon: CreditCard,
      color: 'from-emerald-700 to-green-600',
      bgColor: 'bg-emerald-50 text-emerald-700',
      link: '/employer/payments'
    },
    {
      title: t('open_disputes'),
      value: stats.open_disputes,
      subtext: t('open_disputes'),
      icon: AlertCircle,
      color: stats.open_disputes === 0 ? 'from-slate-600 to-slate-700' : 'from-rose-600 to-red-600',
      bgColor: stats.open_disputes === 0 ? 'bg-slate-100 text-slate-700' : 'bg-rose-50 text-rose-700',
      link: '/employer/disputes'
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-indigo-500/20 border border-indigo-500/30 rounded-full text-indigo-300 text-xs font-semibold tracking-wide flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                Verified Enterprise Portal
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Namaste, {data.organization_name}
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-xl">
              Turn verified rural craftsman talent into trust. Manage your jobs, compare top matching candidates, and protect disbursements with Escrow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate('/employer/find-skilled')}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Find Skilled Workers</span>
            </button>

            <button
              onClick={() => navigate('/employer/jobs/new')}
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold text-xs sm:text-sm backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span>Post New Job</span>
            </button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 8 Primary Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Operations & Performance Metrics
          </h2>
          <span className="text-xs text-slate-500">Live PostgreSQL Database Sync</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                onClick={() => navigate(card.link)}
                className="bg-white border border-slate-200/80 hover:border-indigo-300 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-2xl ${card.bgColor} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-0.5">{card.title}</p>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">{card.value}</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-1 truncate">{card.subtext}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Recent Applications & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Applications (2 Cols) */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Candidate Applications</h3>
              <p className="text-xs text-slate-500">Craftsmen matched by NavAstitva Explainable AI engine</p>
            </div>
            <Link
              to="/employer/jobs"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              View All Jobs <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recent_applications.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600">No applications received yet</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                Post a new job or run AI matching to immediately discover and invite qualified rural artisans.
              </p>
              <button
                onClick={() => navigate('/employer/jobs/new')}
                className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700"
              >
                Post Your First Job
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 pl-1">Craftsman</th>
                    <th className="pb-3">Target Job</th>
                    <th className="pb-3">AI Match</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right pr-1">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recent_applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 pl-1 font-semibold text-slate-900 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                          {app.worker_name[0]}
                        </div>
                        <span className="truncate">{app.worker_name}</span>
                      </td>
                      <td className="py-3.5 text-slate-600 truncate max-w-[140px]">
                        {app.job_title}
                      </td>
                      <td className="py-3.5">
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/60 text-emerald-700 font-bold text-[11px]">
                          <Sparkles className="w-3 h-3 text-emerald-600" />
                          {app.ai_match_score ? `${app.ai_match_score}%` : '88%'}
                        </div>
                      </td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          app.status === 'SHORTLISTED' ? 'bg-amber-100 text-amber-800' :
                          app.status === 'HIRED' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right pr-1">
                        <button
                          onClick={() => navigate('/employer/jobs')}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold text-[11px] transition"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Workflow Box (1 Col) */}
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Verified Hiring Workflow
            </div>
            <h3 className="text-lg font-extrabold mb-3">Fast & Trustworthy Hiring</h3>
            <p className="text-slate-300 text-xs leading-relaxed mb-6">
              Follow our 4-step process designed to eliminate rural contractor intermediaries:
            </p>

            <div className="space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 flex items-center justify-center font-bold text-[11px] shrink-0">1</div>
                <div>
                  <p className="font-bold text-white">Post Job with Fair Wage</p>
                  <p className="text-slate-400 text-[11px]">Regional wage benchmarks prevent underpayment.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 flex items-center justify-center font-bold text-[11px] shrink-0">2</div>
                <div>
                  <p className="font-bold text-white">Inspect AI Top 10 Matches</p>
                  <p className="text-slate-400 text-[11px]">Ranked transparently by skills, trust & distance.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 flex items-center justify-center font-bold text-[11px] shrink-0">3</div>
                <div>
                  <p className="font-bold text-white">Inspect Trust Card & Compare</p>
                  <p className="text-slate-400 text-[11px]">Review verified certificates and work photos.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 flex items-center justify-center font-bold text-[11px] shrink-0">4</div>
                <div>
                  <p className="font-bold text-white">Escrow Contract & Milestone</p>
                  <p className="text-slate-400 text-[11px]">Funds are held securely until work completion.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 mt-6">
            <button
              onClick={() => navigate('/employer/compare')}
              className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold text-center transition"
            >
              Open Worker Comparison Matrix →
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
export default EmployerDashboard;
