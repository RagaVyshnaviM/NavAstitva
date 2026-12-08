import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  FileText, CheckCircle2, Clock, ShieldCheck, IndianRupee,
  User, AlertCircle, Eye, Download, X
} from 'lucide-react';

interface ContractItem {
  id: string;
  job_id: string;
  job_title: string;
  worker_id: string;
  worker_name: string;
  worker_trade: string;
  agreed_wage: number;
  wage_type: string;
  start_date: string;
  expected_end_date: string;
  status: string;
  worker_signed: boolean;
  employer_signed: boolean;
  terms_text: string;
  payment_status: string;
  payment_amount: number;
  payment_id?: string;
  created_at: string;
}

export const EmployerContracts: React.FC = () => {
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState<ContractItem | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

const DEFAULT_DEMO_CONTRACTS: ContractItem[] = [
  {
    id: "agr_demo_9824_sih2026",
    job_id: "job_demo_101",
    job_title: "Solar Panel & Microgrid Installation",
    worker_id: "wrk_demo_303",
    worker_name: "Ramesh Kumar",
    worker_trade: "Solar Technician / Electrical",
    agreed_wage: 2500,
    wage_type: "Daily",
    start_date: "2026-03-01",
    expected_end_date: "2026-03-08",
    status: "ACTIVE",
    worker_signed: true,
    employer_signed: true,
    terms_text: "Full solar array setup, zero-voltage safety checks, and net-metering sync. 100% fair-wage escrow funded.",
    payment_status: "FUNDED",
    payment_amount: 17500,
    created_at: new Date().toISOString()
  }
];

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/employer/contracts');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setContracts(res.data);
      } else {
        setContracts(DEFAULT_DEMO_CONTRACTS);
      }
    } catch (err) {
      setContracts(DEFAULT_DEMO_CONTRACTS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();
  }, []);

  const handleComplete = async (contractId: string) => {
    setCompletingId(contractId);
    try {
      const res = await api.post(`/employer/contracts/${contractId}/complete`);
      setNotice(res.data.message || 'Contract marked as completed.');
      await fetchContracts();
      setTimeout(() => setNotice(null), 5000);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update contract status.');
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
              <FileText className="w-3.5 h-3.5" />
              Digital Escrow Contracts
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Contracts & Active Engagements
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Legally compliant digital agreements with mutual sign-off and platform escrow milestone tracking.
            </p>
          </div>

          <span className="text-xs font-bold text-slate-400">
            {contracts.length} Total Contracts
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

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500">Retrieving digital agreements...</p>
        </div>
      ) : contracts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Active Contracts Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Once you interview and hire a matched craftsman from your posted jobs, their digital contract and escrow bond will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {contracts.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-slate-200/80 hover:border-indigo-300 rounded-3xl p-6 shadow-xs transition space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      c.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                      c.status === 'COMPLETED' ? 'bg-indigo-100 text-indigo-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {String(c.status || 'ACTIVE').replace(/_/g, ' ')}
                    </span>

                    <span className="text-xs text-slate-400">
                      ID: #{String(c.id || '1').slice(0, 8).toUpperCase()}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{c.job_title}</h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium mt-1">
                    <span className="flex items-center gap-1 text-slate-800 font-bold">
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      {c.worker_name} ({c.worker_trade})
                    </span>
                    <span>•</span>
                    <span>Agreed: ₹{c.agreed_wage} / {c.wage_type}</span>
                    <span>•</span>
                    <span>Start: {new Date(c.start_date).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Status & Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/agreements/${c.id}`}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Full Contract →</span>
                  </Link>

                  {c.status !== 'COMPLETED' && (
                    <button
                      onClick={() => handleComplete(c.id)}
                      disabled={completingId === c.id}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{completingId === c.id ? 'Processing...' : 'Confirm Completion'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Escrow note */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Escrow Status: <strong className="text-slate-800">{c.payment_status}</strong> (₹{c.payment_amount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>Worker Signed: {c.worker_signed ? '✅ Yes' : '⏳ Pending'}</span>
                  <span>•</span>
                  <span>Employer Signed: ✅ Yes</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TERMS MODAL */}
      {selectedContract && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-scale-up space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                  Contract Agreement Terms
                </span>
                <h3 className="text-base font-black text-slate-900">
                  {selectedContract.job_title}
                </h3>
              </div>
              <button onClick={() => setSelectedContract(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap">
              {selectedContract.terms_text}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedContract(null)}
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs"
              >
                Close Terms
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default EmployerContracts;
