import React, { useState, useEffect } from 'react';
import {
  Banknote,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building2,
  User,
  ExternalLink,
  Info,
  ChevronRight,
  Eye,
  X
} from 'lucide-react';
import api from '../../services/api';

interface PaymentItem {
  id: string;
  transaction_id: string;
  job_id: string;
  job_title: string;
  worker_id: string;
  worker_name: string;
  employer_id: string;
  employer_name: string;
  amount: number;
  payment_type: string;
  status: string;
  payment_method: string;
  simulation_badge: string;
  created_at: string;
  funded_at: string | null;
  released_at: string | null;
}

export const AdminPayments: React.FC = () => {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPayment, setSelectedPayment] = useState<PaymentItem | null>(null);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/payments');
      if (Array.isArray(res.data)) {
        setPayments(res.data);
      }
    } catch (err) {
      console.error('Error fetching admin payments:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = payments.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.transaction_id.toLowerCase().includes(q) ||
      p.job_title.toLowerCase().includes(q) ||
      p.worker_name.toLowerCase().includes(q) ||
      p.employer_name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1">
            <Banknote className="w-3.5 h-3.5" /> Simulated Escrow Telemetry
          </div>
          <h1 className="text-2xl font-extrabold text-white">Escrow & Payment Telemetry</h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time escrow state tracking for simulated job deposits, work completion approvals, and final releases.
          </p>
        </div>

        {/* Demo Disclaimer Badge */}
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs font-semibold flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          <span>DEMO PAYMENT — No real money is transferred.</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-400 font-semibold">Payment State:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All States</option>
            <option value="FUNDED">FUNDED</option>
            <option value="COMPLETION_PENDING">COMPLETION_PENDING</option>
            <option value="PAYMENT_PENDING">PAYMENT_PENDING</option>
            <option value="PAYMENT_RELEASED">PAYMENT_RELEASED / RELEASED</option>
            <option value="REFUNDED">REFUNDED</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search transaction ID, worker, job..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Payments Table */}
      {loading ? (
        <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/60">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mb-3"></div>
          <p className="text-xs text-slate-400">Loading simulated escrow payment records...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/60">
          <Banknote className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No Payments Found</h3>
          <p className="text-xs text-slate-400 mt-1">No payment transactions match your query.</p>
        </div>
      ) : (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-700/60">
                <tr>
                  <th className="p-4">Transaction Ref</th>
                  <th className="p-4">Job Title</th>
                  <th className="p-4">Worker</th>
                  <th className="p-4">Employer</th>
                  <th className="p-4">Escrow Amount</th>
                  <th className="p-4">Payment State</th>
                  <th className="p-4">Badge Notice</th>
                  <th className="p-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-700/30 transition">
                    <td className="p-4 font-mono font-bold text-cyan-400">
                      {item.transaction_id.slice(0, 12)}...
                    </td>
                    <td className="p-4 font-semibold text-white">{item.job_title}</td>
                    <td className="p-4 text-slate-200">{item.worker_name}</td>
                    <td className="p-4 text-slate-200">{item.employer_name}</td>
                    <td className="p-4 font-bold text-emerald-400">₹{item.amount.toLocaleString()}</td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          item.status === 'PAYMENT_RELEASED' || item.status === 'RELEASED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : item.status === 'FUNDED'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-[10px] text-amber-300">DEMO PAYMENT</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedPayment(item)}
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

      {/* Payment Inspection Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider block">
                  Simulated Escrow Payment Inspection
                </span>
                <h2 className="text-lg font-bold text-white font-mono">{selectedPayment.transaction_id}</h2>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
              <div>
                <span className="text-slate-400 block">Job Title</span>
                <span className="font-bold text-white text-sm">{selectedPayment.job_title}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Amount</span>
                <span className="font-bold text-emerald-400 text-sm">₹{selectedPayment.amount.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Worker Beneficiary</span>
                <span className="font-semibold text-slate-200">{selectedPayment.worker_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Employer Funder</span>
                <span className="font-semibold text-slate-200">{selectedPayment.employer_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment Method</span>
                <span className="font-mono text-slate-300">{selectedPayment.payment_method}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment State</span>
                <span className="font-bold text-cyan-300">{selectedPayment.status}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Funded Timestamp</span>
                <span className="text-slate-300">{selectedPayment.funded_at ? new Date(selectedPayment.funded_at).toLocaleString() : 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Released Timestamp</span>
                <span className="text-slate-300">{selectedPayment.released_at ? new Date(selectedPayment.released_at).toLocaleString() : 'N/A'}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">{selectedPayment.simulation_badge}</span>
                <span className="text-[11px] text-amber-200/80">
                  This transaction is simulated for system demonstration. Direct arbitrary payment releases without employer completion approval are prevented by backend state machine policy.
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedPayment(null)}
                className="px-5 py-2 bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-700"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
