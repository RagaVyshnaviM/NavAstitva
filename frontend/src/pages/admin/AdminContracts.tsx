import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Search,
  Lock,
  Calendar,
  User,
  Building2,
  Banknote,
  AlertTriangle,
  ChevronRight,
  Shield,
  Eye,
  X
} from 'lucide-react';
import api from '../../services/api';

interface ContractItem {
  id: string;
  job_id: string;
  job_title: string;
  worker_id: string;
  worker_name: string;
  employer_id: string;
  employer_name: string;
  agreed_wage: number;
  wage_type: string;
  amount: number;
  status: string;
  modification_locked: boolean;
  version_number: number;
  start_date: string | null;
  completion_status: string;
  payment_status: string;
  created_at: string;
}

export const AdminContracts: React.FC = () => {
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedContract, setSelectedContract] = useState<ContractItem | null>(null);

  useEffect(() => {
    fetchContracts();
  }, []);

  const fetchContracts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/contracts');
      if (Array.isArray(res.data)) {
        setContracts(res.data);
      }
    } catch (err) {
      console.error('Error fetching admin contracts:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = contracts.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.job_title.toLowerCase().includes(q) ||
      c.worker_name.toLowerCase().includes(q) ||
      c.employer_name.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1">
            <FileCheck className="w-3.5 h-3.5" /> Immutable Digital Contract Audit
          </div>
          <h1 className="text-2xl font-extrabold text-white">Contract Monitoring & Governance</h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspect live agreement state machines, locked term snapshots, mutual signature histories, and escrow payment dependencies.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-400 font-semibold">Contract Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PENDING_EMPLOYER_CONFIRM">PENDING_EMPLOYER_CONFIRM</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="COMPLETION_PENDING">COMPLETION_PENDING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search job, worker, employer, contract ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Contracts Table */}
      {loading ? (
        <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/60">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mb-3"></div>
          <p className="text-xs text-slate-400">Loading digital contract database records...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/60">
          <FileCheck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No Contracts Found</h3>
          <p className="text-xs text-slate-400 mt-1">No digital agreements match your filter criteria.</p>
        </div>
      ) : (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-700/60">
                <tr>
                  <th className="p-4">Agreement ID</th>
                  <th className="p-4">Job Title</th>
                  <th className="p-4">Worker</th>
                  <th className="p-4">Employer</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Agreement Status</th>
                  <th className="p-4">Payment Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-700/30 transition">
                    <td className="p-4 font-mono font-bold text-indigo-400">
                      #{item.id.slice(0, 8)}
                      {item.modification_locked && (
                        <Lock className="w-3 h-3 text-amber-400 inline ml-1.5" title="Terms Locked" />
                      )}
                    </td>
                    <td className="p-4 font-semibold text-white">{item.job_title}</td>
                    <td className="p-4 text-slate-200">{item.worker_name}</td>
                    <td className="p-4 text-slate-200">{item.employer_name}</td>
                    <td className="p-4 font-bold text-emerald-400">₹{item.amount.toLocaleString()}</td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          item.status === 'ACTIVE'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : item.status === 'COMPLETED'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-slate-300">{item.payment_status}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedContract(item)}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contract Detail Inspection Modal */}
      {selectedContract && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider block">
                  Contract Audit & State Machine View
                </span>
                <h2 className="text-lg font-bold text-white">Agreement #{selectedContract.id}</h2>
              </div>
              <button
                onClick={() => setSelectedContract(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
              <div>
                <span className="text-slate-400 block">Job Title</span>
                <span className="font-bold text-white text-sm">{selectedContract.job_title}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Total Agreed Amount</span>
                <span className="font-bold text-emerald-400 text-sm">₹{selectedContract.amount.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Worker Party</span>
                <span className="font-semibold text-slate-200">{selectedContract.worker_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Employer Party</span>
                <span className="font-semibold text-slate-200">{selectedContract.employer_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Agreement Version</span>
                <span className="font-mono text-slate-300">v{selectedContract.version_number}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Modification Lock</span>
                <span className="font-bold text-amber-300">
                  {selectedContract.modification_locked ? 'LOCKED (Terms Frozen)' : 'UNLOCKED (Pending Activation)'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Completion Status</span>
                <span className="font-semibold text-indigo-300">{selectedContract.completion_status}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment State</span>
                <span className="font-semibold text-cyan-300">{selectedContract.payment_status}</span>
              </div>
            </div>

            {/* Policy Notice */}
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-xs text-indigo-300 space-y-1">
              <span className="font-bold block uppercase tracking-wider text-[10px]">Admin Governance Policy:</span>
              <p>
                Admins can inspect contract versioning and dispute timelines, but should not casually override active contract state machines without formal arbitration pre-clearance.
              </p>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedContract(null)}
                className="px-5 py-2 bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-700"
              >
                Close Audit View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
