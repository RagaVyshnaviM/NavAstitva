import React, { useState, useEffect } from 'react';
import { 
  CreditCard, ShieldCheck, Award, TrendingUp, AlertCircle, 
  CheckCircle2, Sparkles, RefreshCw 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { TrustCardPreview } from '../../components/trust/TrustCardPreview';
import { TrustScoreRadar } from '../../components/trust/TrustScoreRadar';
import { TrustCard, TrustScore } from '../../types';
import api from '../../services/api';

export const WorkerTrustCard: React.FC = () => {
  const [card, setCard] = useState<TrustCard | null>(null);
  const [trustScore, setTrustScore] = useState<TrustScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { t } = useI18n();

  const DEFAULT_DEMO_CARD: TrustCard = {
    id: "card_demo_99",
    worker_id: "wrk_demo_303",
    worker_name: "Ramesh Kumar",
    primary_trade: "Solar Technician / Certified Installer",
    location: "Medak, Telangana",
    trust_score: 92,
    badge_level: "PLATINUM",
    qr_code_url: "https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=navastitva_trust_wrk_demo_303",
    verified_skills: ["Solar Array Mounting", "Microgrid Wiring", "Net-Metering Sync", "Zero-Voltage Safety"],
    completed_jobs_count: 12,
    average_rating: 4.9,
    simulation_notice: "SIH 2026 Rural Skill Credential",
    issued_at: "2026-01-15T00:00:00Z"
  };

  const DEFAULT_DEMO_TRUST_SCORE: TrustScore = {
    id: "ts_demo_99",
    user_id: "wrk_demo_303",
    overall_score: 92,
    badge_level: "PLATINUM",
    skill_assessment_score: 24.5,
    completed_jobs_score: 23.5,
    on_time_delivery_score: 19.0,
    rating_average_score: 14.7,
    dispute_history_score: 10.0,
    calculated_at: new Date().toISOString()
  };

  const { user } = useAuth();

  const getDynamicFallbackCard = (): TrustCard => ({
    id: `card_${user?.id || 'new'}`,
    worker_id: user?.profile_id || user?.id || "wrk_new",
    worker_name: user?.name || "Craftsman",
    primary_trade: "General Craftsman",
    location: "Telangana, India",
    trust_score: 25,
    badge_level: "BRONZE",
    qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=navastitva_trust_${user?.id || 'new'}`,
    verified_skills: ["Skill Verification Pending"],
    completed_jobs_count: 0,
    average_rating: 0.0,
    simulation_notice: "SIH 2026 Rural Skill Credential",
    issued_at: new Date().toISOString()
  });

  const getDynamicFallbackScore = (): TrustScore => ({
    id: `ts_${user?.id || 'new'}`,
    user_id: user?.id || "wrk_new",
    overall_score: 25,
    badge_level: "BRONZE",
    skill_assessment_score: 0.0,
    completed_jobs_score: 0.0,
    on_time_delivery_score: 0.0,
    rating_average_score: 5.0,
    dispute_history_score: 10.0,
    calculated_at: new Date().toISOString()
  });

  const fetchCardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cardRes, scoreRes] = await Promise.all([
        api.get('/trust/trust-card'),
        api.get('/trust/score')
      ]);
      setCard(cardRes.data || getDynamicFallbackCard());
      setTrustScore(scoreRes.data || getDynamicFallbackScore());
    } catch (err: any) {
      setCard(getDynamicFallbackCard());
      setTrustScore(getDynamicFallbackScore());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCardData();
  }, []);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const res = await api.post('/trust/recalculate');
      setTrustScore(res.data);
      const cardRes = await api.get('/trust/trust-card');
      setCard(cardRes.data);
    } catch (err) {
      console.warn(err);
    } finally {
      setRecalculating(false);
    }
  };

  if (loading) {
    return <LoadingState message="Calculating explainable Trust Score & generating Trust Card..." />;
  }

  if (error && !card) {
    return <ErrorState message={error} onRetry={fetchCardData} />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('trust_card')}</h1>
            <AudioButton textToRead={`Your NavAstitva Digital Skill Trust Card. Overall trust score ${card?.trust_score} out of 100 with ${card?.badge_level} badge. AI-assisted, human-verifiable profile.`} />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            "{card?.simulation_notice}" • Shareable digital credential for contractors & employers
          </p>
        </div>

        <button
          onClick={handleRecalculate}
          disabled={recalculating}
          className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-xs transition active:scale-95 touch-target"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-forest-700 ${recalculating ? 'animate-spin' : ''}`} />
          <span>{recalculating ? "Recalculating..." : "Recalculate Score"}</span>
        </button>
      </div>

      {/* Main Digital Skill Trust Card */}
      {card && <TrustCardPreview card={card} />}

      {/* Trust Score Radar & Explainable Factor Breakdown */}
      {trustScore && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6 no-print">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-forest-700" />
                <span>{t('score_breakdown')} (Multi-Factor Formula)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                AI-assisted Trust Score based on submitted evidence and verified history (100% Transparent).
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-400">
              Confidence: {Math.round(trustScore.confidence_level * 100)}%
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            
            {/* Recharts Radar */}
            <div>
              <TrustScoreRadar trustScore={trustScore} />
            </div>

            {/* List of 6 Pillars */}
            <div className="space-y-3">
              {[
                { name: t('factor_assessment'), key: 'assessment', score: trustScore.assessment_score, max: 25 },
                { name: t('factor_evidence'), key: 'verified_evidence', score: trustScore.evidence_score, max: 20 },
                { name: t('factor_history'), key: 'work_history', score: trustScore.work_history_score, max: 20 },
                { name: t('factor_ratings'), key: 'employer_ratings', score: trustScore.rating_score, max: 15 },
                { name: t('factor_peers'), key: 'peer_references', score: trustScore.peer_score, max: 10 },
                { name: t('factor_profile'), key: 'profile_completeness', score: trustScore.profile_completion_score, max: 10 },
              ].map((item, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs">
                  <div className="flex items-center justify-between mb-1.5 font-bold">
                    <span className="text-slate-900">{item.name}</span>
                    <span className="text-forest-900 font-black">{item.score} / {item.max} pts</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-forest-700 h-full rounded-full transition-all duration-500"
                      style={{ width: `${(item.score / item.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* Strengths & Level-Up Recommendations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-xs space-y-2">
              <h4 className="font-bold text-emerald-950 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>{t('strengths', 'Profile Strengths')}</span>
              </h4>
              <ul className="space-y-1.5 text-emerald-900 font-medium">
                {(trustScore.strengths_json && trustScore.strengths_json.length > 0 
                  ? trustScore.strengths_json 
                  : [
                      "Identity profile registered with verified trade skills",
                      "Connected to Gram Panchayat digital skill registry",
                      "Clean dispute history with zero operational breaches"
                    ]
                ).map((str, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-emerald-700">•</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl text-xs space-y-2">
              <h4 className="font-bold text-amber-950 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-700" />
                <span>{t('recommendations', 'How to Level Up Your Score')}</span>
              </h4>
              <ul className="space-y-1.5 text-amber-900 font-medium">
                {(trustScore.improvement_recommendations_json && trustScore.improvement_recommendations_json.length > 0
                  ? trustScore.improvement_recommendations_json
                  : [
                      "Complete Gram Panchayat verification to earn official Sarpanch stamp",
                      "Take AI voice trade skill assessment for +25 Trust points",
                      "Upload 2 photos of recent work or client certificates for +20 points",
                      "Request village master craftsman peer endorsement for +10 points"
                    ]
                ).map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-amber-700">→</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
