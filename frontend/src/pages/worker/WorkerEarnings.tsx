import React, { useState, useEffect } from 'react';
import { 
  IndianRupee, Lock, CheckCircle2, ArrowDownLeft, 
  Clock, Shield, AlertCircle, Sparkles 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import api from '../../services/api';

export const WorkerEarnings: React.FC = () => {
  const [earningsData, setEarningsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { t } = useI18n();

  const fetchEarnings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/payments/earnings');
      setEarningsData(res.data);
    } catch (err: any) {
      setError("Could not load earnings data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  if (loading) {
    return <LoadingState message="Loading earnings & escrow vault details..." />;
  }

  if (error && !earningsData) {
    return <ErrorState message={error} onRetry={fetchEarnings} />;
  }

  const audioSummary = `Total earnings released to you: ₹${earningsData?.total_earnings_inr || 0}. Currently locked in Escrow vault: ₹${earningsData?.escrow_locked_inr || 0}. ${earningsData?.transactions_count || 0} total transactions recorded.`;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('earnings')}</h1>
            <AudioButton textToRead={audioSummary} />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Escrow-backed payment security • Transparent milestone releases • Instant bank simulation
          </p>
        </div>

        <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-forest-700" />
          <span>Zero Commission Platform</span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchEarnings} />}

      {/* Top Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Total Released Earnings */}
        <div className="p-6 bg-gradient-to-br from-emerald-700 to-forest-900 text-white rounded-3xl shadow-xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
            Total Released Earnings (कुल प्राप्त राशि)
          </span>
          <div className="text-3xl sm:text-4xl font-black flex items-baseline">
            <span>₹{(earningsData?.total_earnings_inr || 0).toLocaleString()}</span>
          </div>
          <p className="text-xs text-emerald-100/90 font-medium">
            Directly credited upon successful milestone sign-off.
          </p>
        </div>

        {/* Escrow Locked Amount */}
        <div className="p-6 bg-gradient-to-br from-blue-700 to-river-900 text-white rounded-3xl shadow-xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
            {t('escrow_locked')} (सुरक्षित एस्क्रो राशि)
          </span>
          <div className="text-3xl sm:text-4xl font-black flex items-baseline">
            <span>₹{(earningsData?.escrow_locked_inr || 0).toLocaleString()}</span>
          </div>
          <p className="text-xs text-blue-100/90 font-medium">
            Guaranteed by contractor before project kickoff.
          </p>
        </div>

      </div>

      {/* Demo Simulation Disclaimer */}
      <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-2xl flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">DEMO FINANCIAL NOTICE: </span>
          {earningsData?.simulation_disclaimer}
        </div>
      </div>

      {/* Transactions History */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
          Payment & Escrow Transaction Log ({earningsData?.history?.length || 0})
        </h3>

        {earningsData?.history?.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No payment transactions recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {earningsData?.history?.map((tx: any) => (
              <div 
                key={tx.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-forest-900 flex items-center justify-center shrink-0">
                    <IndianRupee className="w-5 h-5 text-forest-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{tx.job_title}</h4>
                    <p className="text-slate-500 font-mono text-[11px] mt-0.5">Ref: {tx.transaction_ref}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{tx.payment_method}</p>
                  </div>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-1">
                  <span className="font-black text-forest-950 text-base">
                    ₹{tx.amount.toLocaleString()}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                    tx.status === 'RELEASED' ? 'bg-emerald-100 text-emerald-900' : 'bg-blue-100 text-blue-900'
                  }`}>
                    {tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
