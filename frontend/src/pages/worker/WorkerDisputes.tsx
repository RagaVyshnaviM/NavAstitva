import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PlusCircle,
  Eye,
  ChevronRight,
  Briefcase,
  FileText,
  XCircle
} from 'lucide-react';
import api from '../../services/api';

interface DisputeSummary {
  id: string;
  job_id: string;
  job_title: string;
  agreement_id?: string;
  category: string;
  reason: string;
  status: string;
  evidence_count: number;
  created_at: string;
  raised_by: { id: string; name: string; role: string };
  against: { id: string; name: string; role: string };
  payment_amount?: number;
}

const DEMO_DISPUTES: DisputeSummary[] = [
  {
    id: "disp_demo_01",
    job_id: "job_demo_101",
    job_title: "Solar Panel & Microgrid Installation",
    agreement_id: "agr_demo_9824_sih2026",
    category: "PAYMENT",
    reason: "Delayed Escrow Release Approval",
    status: "RESOLVED",
    evidence_count: 3,
    created_at: "2026-02-15T10:00:00Z",
    raised_by: { id: "wrk_demo_303", name: "Ramesh Kumar", role: "WORKER" },
    against: { id: "emp_demo_202", name: "Apex Green Energy Infra Pvt Ltd", role: "EMPLOYER" },
    payment_amount: 17500
  }
];

export const WorkerDisputes: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    fetchMyDisputes();
  }, []);

  const fetchMyDisputes = async () => {
    setLoading(true);
    setErrorMsg(null);
    const user = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
    const isDemoRamesh = user?.phone === '9876543210' || user?.name === 'Ramesh Kumar';
    try {
      const res = await api.get('/disputes/');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setDisputes(res.data);
      } else {
        setDisputes(isDemoRamesh ? DEMO_DISPUTES : []);
      }
    } catch (err: any) {
      setDisputes(isDemoRamesh ? DEMO_DISPUTES : []);
    } finally {
      setLoading(false);
    }
  };

  const filteredDisputes = statusFilter === 'ALL'
    ? disputes
    : disputes.filter(d => d.status === statusFilter);

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      OPEN: 'bg-amber-100 text-amber-800',
      UNDER_REVIEW: 'bg-blue-100 text-blue-800',
      RESOLVED: 'bg-emerald-100 text-emerald-800',
      REJECTED: 'bg-rose-100 text-rose-800'
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${map[status] || 'bg-slate-100 text-slate-600'}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      PAYMENT: '💰',
      WORK_QUALITY: '🔨',
      CANCELLATION: '🚫',
      MISREPRESENTATION: '⚠️',
      CONTRACT_TERMS: '📄',
      OTHER: '❓'
    };
    return icons[category] || '❓';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <ShieldAlert className="w-7 h-7 text-amber-500" />
            My Disputes
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            File and track formal grievances about contracts, payments, or work quality. Escrow is locked during review.
          </p>
        </div>
        <Link
          to="/disputes/new"
          className="px-4 py-2.5 bg-rose-600 text-white font-semibold text-sm rounded-xl hover:bg-rose-700 transition flex items-center gap-2 shadow-sm whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" /> Raise New Dispute
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              statusFilter === st
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st.replace('_', ' ')}
            {st !== 'ALL' && (
              <span className="ml-1.5 text-[10px] opacity-70">
                ({disputes.filter(d => d.status === st).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Filed', value: disputes.length, color: 'text-slate-800' },
          { label: 'Open / Active', value: disputes.filter(d => d.status === 'OPEN').length, color: 'text-amber-700' },
          { label: 'Under Review', value: disputes.filter(d => d.status === 'UNDER_REVIEW').length, color: 'text-blue-700' },
          { label: 'Resolved', value: disputes.filter(d => d.status === 'RESOLVED').length, color: 'text-emerald-700' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <span className="block text-xs text-slate-400 font-medium mb-1">{stat.label}</span>
            <span className={`block text-2xl font-black ${stat.color}`}>{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Dispute List */}
      {loading ? (
        <div className="bg-white rounded-2xl p-16 border border-slate-200 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-500 border-t-transparent mb-3"></div>
          <p className="text-xs text-slate-500 font-medium">Loading dispute cases...</p>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h3 className="font-bold text-slate-900 text-sm">Unable to Load Disputes</h3>
          <p className="text-xs text-slate-500 mt-1">{errorMsg}</p>
          <button
            onClick={fetchMyDisputes}
            className="mt-4 px-5 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : filteredDisputes.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 border border-slate-200 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-900 text-sm">
            {statusFilter === 'ALL' ? 'No Disputes Filed' : `No ${statusFilter.replace('_', ' ')} Disputes`}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {statusFilter === 'ALL'
              ? 'Your platform record is clean. Raise a dispute if you face a contract or payment issue.'
              : 'No disputes in this status at this time.'}
          </p>
          {statusFilter === 'ALL' && (
            <Link
              to="/disputes/new"
              className="inline-flex mt-4 items-center gap-1.5 px-5 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Raise First Dispute
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDisputes.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-200 transition p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Left — Case details */}
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-center text-lg flex-shrink-0">
                    {getCategoryIcon(d.category)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] text-slate-400 font-semibold">
                        #{d.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold uppercase">
                        {d.category}
                      </span>
                      {getStatusBadge(d.status)}
                    </div>

                    <h3 className="font-bold text-slate-900 mt-1 text-sm">{d.reason}</h3>

                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1.5 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Briefcase className="w-3 h-3" /> {d.job_title}
                      </span>
                      {d.agreement_id && (
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" /> Agmt #{d.agreement_id.slice(0, 6)}
                        </span>
                      )}
                      {d.payment_amount && (
                        <span className="font-semibold text-emerald-700">₹{d.payment_amount.toLocaleString()} in escrow</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(d.created_at).toLocaleDateString('en-IN')}
                      </span>
                    </div>

                    <div className="mt-1 text-[11px] text-slate-500">
                      Against: <span className="font-semibold text-slate-700">{d.against.name}</span>
                      {' · '}{d.evidence_count} evidence item{d.evidence_count !== 1 ? 's' : ''} attached
                    </div>
                  </div>
                </div>

                {/* Right — actions */}
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <Link
                    to={`/disputes/${d.id}`}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Timeline
                  </Link>
                </div>
              </div>

              {/* Status progress hint */}
              {d.status === 'OPEN' && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-amber-700">
                  <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    Case is open. An admin compliance officer will assign review shortly. Escrow is locked.
                  </span>
                </div>
              )}
              {d.status === 'UNDER_REVIEW' && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-blue-700">
                  <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    Admin mediator has taken ownership of this case. They may request additional evidence.
                  </span>
                </div>
              )}
              {d.status === 'RESOLVED' && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    Case closed. Escrow resolution has been executed. Check your Trust Score update.
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
