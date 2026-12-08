import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, ShieldCheck, CheckCircle2, Lock, IndianRupee, 
  Calendar, PenTool, Sparkles, Volume2, ArrowRight, Eye
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { Agreement } from '../../types';
import api from '../../services/api';

export const WorkerAgreements: React.FC = () => {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signSuccess, setSignSuccess] = useState<string | null>(null);

  const { t } = useI18n();

  const DEFAULT_DEMO_AGREEMENT: Agreement = {
    id: "1",
    job_id: "job_demo_101",
    employer_id: "emp_demo_202",
    worker_id: "wrk_demo_303",
    job_title: "Solar Panel & Microgrid Installation",
    employer_name: "Apex Green Energy Infra Pvt Ltd",
    worker_name: "Ramesh Kumar (Certified Solar Installer)",
    agreed_wage: 2500,
    wage_type: "Daily",
    escrow_amount: 17500,
    status: "ACTIVE",
    worker_signed: true,
    employer_signed: true,
    terms_text: "Full solar array setup, zero-voltage safety checks, and net-metering sync. 100% fair-wage escrow funded.",
    created_at: new Date().toISOString()
  };

  const fetchAgreements = async () => {
    setLoading(true);
    setError(null);
    const user = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
    const isDemoRamesh = user?.phone === '9876543210' || user?.name === 'Ramesh Kumar';
    try {
      const res = await api.get('/agreements/my-agreements');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setAgreements(res.data);
      } else {
        setAgreements(isDemoRamesh ? [DEFAULT_DEMO_AGREEMENT] : []);
      }
    } catch (err: any) {
      setAgreements(isDemoRamesh ? [DEFAULT_DEMO_AGREEMENT] : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgreements();
  }, []);

  const handleSignAgreement = async (agreementId: string) => {
    setSigningId(agreementId);
    try {
      await api.post(`/agreements/${agreementId}/sign`, {
        signature_data: "DIGITAL_VERIFIED_SIGNATURE"
      });
      setSignSuccess("Agreement signed digitally! Project is now active and escrow locked.");
      setTimeout(() => setSignSuccess(null), 4000);
      await fetchAgreements();
    } catch (err: any) {
      setError("Failed to sign agreement.");
    } finally {
      setSigningId(null);
    }
  };

  if (loading) {
    return <LoadingState message="Loading digital contracts and escrow agreements..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('agreements')}</h1>
            <AudioButton textToRead="Digital work agreements. Every contract guarantees fair wages and escrow payment protection before you start work." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Escrow-guaranteed work agreements • Vernacular audio terms • 1-Tap digital signing
          </p>
        </div>

        <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-forest-700" />
          <span>{t('escrow_protection')}</span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchAgreements} />}

      {signSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{signSuccess}</span>
        </div>
      )}

      {/* Agreements List */}
      <div className="space-y-6">
        {agreements.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No active work contracts found.</p>
            <p className="text-xs text-slate-500 mt-1">When an employer makes an offer, your digital contract will appear here.</p>
          </div>
        ) : (
          agreements.map((ag) => {
            const wageType = (ag.wage_type || 'Daily').toLowerCase();
            const agIdStr = String(ag.id || '1');
            const agreedWageNum = ag.agreed_wage || 0;
            const escrowAmtNum = ag.escrow_amount || agreedWageNum;
            const termsAudio = `Work agreement for ${ag.job_title} between employer ${ag.employer_name} and worker ${ag.worker_name}. Agreed wage is ₹${agreedWageNum} per ${wageType}. Terms: ${ag.terms_text}. Status: ${ag.status}.`;

            return (
              <div
                key={ag.id}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4"
              >
                {/* Header Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-forest-100 text-forest-900 text-xs font-bold rounded-full">
                      Contract #{agIdStr.slice(0, 8).toUpperCase()}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      ag.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-900' : 'bg-blue-100 text-blue-900'
                    }`}>
                      {ag.status === 'ACTIVE' ? t('contract_active') : (ag.status === 'PENDING_WORKER_SIGN' ? t('pending_worker_sign') : ag.status)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <AudioButton textToRead={termsAudio} label={t('read_terms_aloud')} size="sm" />
                  </div>
                </div>

                {/* Main Contract Details */}
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900">{ag.job_title}</h3>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
                    Employer / Contractor: <span className="text-slate-800 font-bold">{ag.employer_name}</span>
                  </p>
                </div>

                {/* Key Terms Box */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                  <p className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                    Contractual Terms & Working Hours
                  </p>
                  <p className="text-slate-800 leading-relaxed font-medium">
                    {ag.terms_text}
                  </p>
                </div>

                {/* Escrow & Payment Guarantee */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-bold shrink-0">
                      <IndianRupee className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-slate-500 font-medium">Agreed Wage</p>
                      <p className="text-lg font-black text-forest-900">
                        ₹{agreedWageNum.toLocaleString()} <span className="text-xs font-semibold text-slate-500">/{wageType}</span>
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl text-xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-800 text-white flex items-center justify-center font-bold shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-slate-500 font-medium">Escrow Protection Status</p>
                      <p className="text-sm font-bold text-blue-900">
                        ₹{escrowAmtNum.toLocaleString()} Locked in Vault
                      </p>
                    </div>
                  </div>
                </div>

                {/* Signature status & Action */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-3 border-t border-slate-100 text-xs">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className={ag.employer_signed ? "text-emerald-700" : "text-amber-600"}>
                        {ag.employer_signed ? "✓ Employer Signed" : "⏳ Employer Signature Pending"}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className={ag.worker_signed ? "text-emerald-700" : "text-amber-600"}>
                        {ag.worker_signed ? "✓ Worker Signed Digitally" : "⏳ Worker Signature Pending"}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/agreements/${ag.id}`}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-2xl flex items-center gap-1.5 transition touch-target"
                    >
                      <Eye className="w-4 h-4 text-slate-600" />
                      <span>View Full Contract →</span>
                    </Link>

                    {!ag.worker_signed ? (
                      <button
                        onClick={() => handleSignAgreement(ag.id)}
                        disabled={signingId === ag.id}
                        className="flex items-center gap-2 px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white font-bold text-xs rounded-2xl shadow-md transition active:scale-95 disabled:opacity-50 touch-target"
                      >
                        <PenTool className="w-4 h-4" />
                        <span>{signingId === ag.id ? "Signing..." : t('sign_digitally')}</span>
                      </button>
                    ) : (
                      <span className="px-5 py-2.5 bg-emerald-100 text-emerald-900 font-bold text-xs rounded-xl flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Contract Active</span>
                      </span>
                    )}
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
