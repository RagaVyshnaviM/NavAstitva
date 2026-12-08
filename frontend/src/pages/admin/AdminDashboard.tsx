import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  Clock,
  Building2,
  Briefcase,
  CheckCircle2,
  Banknote,
  AlertTriangle,
  FileCheck,
  TrendingUp,
  RefreshCw,
  Zap,
  ChevronRight,
  Shield,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import api from '../../services/api';

interface DashboardStats {
  metrics: {
    total_workers: number;
    verified_workers: number;
    pending_verification: number;
    total_employers: number;
    active_jobs: number;
    completed_jobs: number;
    simulated_payments: number;
    payment_pending: number;
    open_disputes: number;
    evidence_awaiting_review: number;
  };
  charts: {
    workers_by_skill: { skill: string; count: number }[];
    jobs_by_category: { category: string; count: number }[];
    verification_status: { status: string; count: number }[];
    completed_jobs: { period: string; completed: number }[];
    trust_score_distribution: { badge: string; count: number }[];
    payment_status: { status: string; count: number }[];
    disputes_by_category: { category: string; count: number }[];
  };
  operational_analytics: {
    verification_backlog: number;
    avg_verification_time_hours: number;
    dispute_volume: number;
    completion_rate_pct: number;
    payment_release_rate_pct: number;
  };
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/dashboard-stats');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-indigo-500 border-t-transparent mb-3"></div>
          <p className="text-sm font-semibold text-slate-400">Loading PostgreSQL Operational Telemetry...</p>
        </div>
      </div>
    );
  }

  const { metrics, charts, operational_analytics } = data;

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1">
            <Activity className="w-3.5 h-3.5" /> PostgreSQL Operational Engine
          </div>
          <h1 className="text-2xl font-extrabold text-white">System Administration Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">
            Live database records monitoring: workers, verifications, contracts, simulated escrow payments, and dispute resolutions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchStats}
            className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Telemetry
          </button>
          <Link
            to="/admin/panchayats"
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            🏛️ Gram Panchayats <ChevronRight className="w-4 h-4" />
          </Link>
          <Link
            to="/admin/verifications"
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            Verify Evidence <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 10 Live Database KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Gram Panchayats', value: '5 Tied Up', icon: Building2, color: 'text-amber-400', link: '/admin/panchayats' },
          { label: 'Total Workers', value: metrics.total_workers, icon: Users, color: 'text-indigo-400', link: '/admin/users' },
          { label: 'Verified Workers', value: metrics.verified_workers, icon: ShieldCheck, color: 'text-emerald-400', link: '/admin/verifications' },
          { label: 'Pending Verification', value: metrics.pending_verification, icon: Clock, color: 'text-amber-400', link: '/admin/verifications' },
          { label: 'Total Employers', value: metrics.total_employers, icon: Building2, color: 'text-blue-400', link: '/admin/users' },
          { label: 'Active Jobs', value: metrics.active_jobs, icon: Briefcase, color: 'text-teal-400', link: '/admin/contracts' },
          { label: 'Completed Jobs', value: metrics.completed_jobs, icon: CheckCircle2, color: 'text-emerald-400', link: '/admin/contracts' },
          { label: 'Simulated Payments', value: metrics.simulated_payments, icon: Banknote, color: 'text-cyan-400', link: '/admin/payments' },
          { label: 'Payment Pending', value: metrics.payment_pending, icon: Clock, color: 'text-orange-400', link: '/admin/payments' },
          { label: 'Open Disputes', value: metrics.open_disputes, icon: AlertTriangle, color: 'text-rose-400', link: '/admin/disputes' },
        ].map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={idx}
              to={card.link}
              className="bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 p-4 rounded-2xl transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-[11px] font-medium leading-tight">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-white tracking-tight">{card.value}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Operational Analytics Panel */}
      <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-5">
        <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" /> Operational Efficiency Analytics
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Verification Backlog</span>
            <span className="text-lg font-bold text-amber-400">{operational_analytics.verification_backlog} items</span>
          </div>
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Avg Review Time</span>
            <span className="text-lg font-bold text-indigo-400">{operational_analytics.avg_verification_time_hours} hrs</span>
          </div>
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Dispute Volume</span>
            <span className="text-lg font-bold text-rose-400">{operational_analytics.dispute_volume} total</span>
          </div>
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Job Completion Rate</span>
            <span className="text-lg font-bold text-emerald-400">{operational_analytics.completion_rate_pct}%</span>
          </div>
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Payment Release Rate</span>
            <span className="text-lg font-bold text-cyan-400">{operational_analytics.payment_release_rate_pct}%</span>
          </div>
        </div>
      </div>

      {/* 7 Recharts Operational Visualizations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* 1. Workers by Skill */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">1. Workers by Trade Skill</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.workers_by_skill}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="skill" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Jobs by Category */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">2. Jobs by Category</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.jobs_by_category}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Verification Status */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">3. Verification Status Breakdown</h3>
          <div className="h-60 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.verification_status}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  label={({ status, count }) => `${status}: ${count}`}
                  labelLine={false}
                >
                  {charts.verification_status.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Completed Jobs Trend */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">4. Completed Jobs Trajectory</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.completed_jobs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="period" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="completed" stroke="#38bdf8" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Trust Score Distribution */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">5. Trust Score Tier Distribution</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.trust_score_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="badge" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Escrow Payment Status */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">6. Escrow Payment Status</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.payment_status}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  label={({ status, count }) => `${status}: ${count}`}
                  labelLine={false}
                >
                  {charts.payment_status.map((_, index) => (
                    <Cell key={`cell-pay-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7. Disputes by Category */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 md:col-span-2 lg:col-span-3">
          <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">7. Disputes Breakdown by Category</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.disputes_by_category}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};
