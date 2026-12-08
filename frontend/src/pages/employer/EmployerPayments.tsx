import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  CreditCard, IndianRupee, ShieldCheck, CheckCircle2,
  Clock, ArrowUpRight, AlertCircle, Sparkles, X
} from 'lucide-react';

interface PaymentItem {
  id: string;
  job_id: string;
  job_title: string;
  worker_name: string;
  amount: number;
  payment_type: string;
  status: string;
  transaction_id: string;
  simulation_badge: string;
  created_at: string;
}

export const EmployerPayments: React.FC = () => {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/employer/payments');
      setPayments(res.data);
    } catch (err) {
      console.error('Failed to load payments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleRelease = async (paymentId: string) => {
    setReleasingId(paymentId);
    try {
      const res = await api.post(`/employer/payments/${paymentId}/release`);
      setNotice(res.data.message || 'Payment released from escrow successfully.');
      await fetchPayments();
      setTimeout(() => setNotice(null), 5000);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to release payment.');
    } finally {
      setReleasingId(null);
    }
  };

  const totalEscrowed = payments
    .filter(p => p.status === 'ESCROWED')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalReleased = payments
    .filter(p => p.status === 'RELEASED')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Platform Escrow Guarantee
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Payments & Escrow Security
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Funds are safely earmarked in NavAstitva simulated smart escrow and only released to craftsmen upon confirmed milestone completion.
            </p>
          </div>

          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-full">
            SIH 2026 Guaranteed Settlement
          </span>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="font-bold">{notice}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Escrow Balance Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 block mb-1">Current Active Escrow</span>
            <h3 className="text-3xl font-black text-amber-600">₹{totalEscrowed.toLocaleString()}</h3>
            <span className="text-[11px] text-slate-500 font-medium">Protected against dispute or non-performance</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 block mb-1">Total Disbursed to Craftsmen</span>
            <h3 className="text-3xl font-black text-emerald-600">₹{totalReleased.toLocaleString()}</h3>
            <span className="text-[11px] text-slate-500 font-medium">Successfully completed project settlements</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Payment Transactions Table */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Transaction History & Escrow Records</h2>

        {loading ? (
          <div className="py-12 text-center">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading payment ledger...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <CreditCard className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">No payment records yet</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
              When you hire candidates, contract funds are allocated to escrow and displayed here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 pl-1">Txn ID / Date</th>
                  <th className="pb-3">Project & Worker</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Escrow Status</th>
                  <th className="pb-3 text-right pr-1">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 pl-1">
                      <span className="font-mono font-bold text-slate-900 block">{p.transaction_id}</span>
                      <span className="text-[10px] text-slate-400">{new Date(p.created_at).toLocaleDateString()}</span>
                    </td>
                    <td className="py-3.5">
                      <span className="font-bold text-slate-900 block">{p.job_title}</span>
                      <span className="text-[11px] text-slate-500">{p.worker_name}</span>
                    </td>
                    <td className="py-3.5 font-black text-slate-900">
                      ₹{p.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        p.status === 'RELEASED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {p.status}
                      </span>
                      <span className="block text-[9px] text-slate-400 mt-0.5">
                        {p.simulation_badge}
                      </span>
                    </td>
                    <td className="py-3.5 text-right pr-1">
                      {p.status === 'ESCROWED' ? (
                        <button
                          onClick={() => handleRelease(p.id)}
                          disabled={releasingId === p.id}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          {releasingId === p.id ? 'Releasing...' : 'Release Payment'}
                        </button>
                      ) : (
                        <span className="text-emerald-700 font-bold text-xs flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Disbursed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
export default EmployerPayments;
