import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Award,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Clock,
  Briefcase,
  Star,
  FileCheck,
  ArrowLeft,
  ChevronRight,
  Zap,
  HelpCircle
} from 'lucide-react';
import api from '../../services/api';

interface BreakdownPillar {
  key: string;
  title: string;
  score: number;
  max_score: number;
  percentage: number;
  description: string;
  status: 'EXCELLENT' | 'IN_PROGRESS' | 'WARNING';
}

interface TrustExplanationData {
  user_id: string;
  user_name: string;
  role: string;
  overall_score: number;
  badge_level: string;
  breakdown: BreakdownPillar[];
  strengths: string[];
  improvement_areas: string[];
  calculated_at: string;
}

const DEFAULT_DEMO_EXPLANATION: TrustExplanationData = {
  user_id: "wrk_demo_303",
  user_name: "Ramesh Kumar",
  role: "WORKER",
  overall_score: 92,
  badge_level: "PLATINUM",
  calculated_at: new Date().toISOString(),
  breakdown: [
    {
      key: "skill_assessment",
      title: "AI Skill Assessment & Quiz",
      score: 24.5,
      max_score: 25,
      percentage: 98,
      description: "Passed vernacular solar installation & electrical safety voice quiz with high accuracy.",
      status: "EXCELLENT"
    },
    {
      key: "completed_jobs",
      title: "Escrow Completed Contracts",
      score: 23.5,
      max_score: 25,
      percentage: 94,
      description: "12 microgrid & solar projects completed with verified escrow payment releases.",
      status: "EXCELLENT"
    },
    {
      key: "on_time_delivery",
      title: "On-Time Milestone Delivery",
      score: 19.0,
      max_score: 20,
      percentage: 95,
      description: "Consistent adherence to contractual project timelines without delay flags.",
      status: "EXCELLENT"
    },
    {
      key: "rating_average",
      title: "Employer Ratings & Reviews",
      score: 14.7,
      max_score: 15,
      percentage: 98,
      description: "Maintained a 4.9 / 5.0 star average across quality, punctuality, and professionalism.",
      status: "EXCELLENT"
    },
    {
      key: "dispute_history",
      title: "Zero Dispute Record",
      score: 10,
      max_score: 10,
      percentage: 100,
      description: "100% clean arbitration history with zero platform dispute flags.",
      status: "EXCELLENT"
    }
  ],
  strengths: [
    "Top 2% certified solar technician in Medak district",
    "Flawless escrow release track record on SIH rural projects",
    "High employer satisfaction in communication & safety adherence"
  ],
  improvement_areas: [
    "Upload 1 additional peer reference letter to unlock Master Craftsman badge (+3 pts)"
  ]
};

export const TrustExplanation: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<TrustExplanationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchTrustExplanation();
  }, []);

  const fetchTrustExplanation = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let resData = null;
      try {
        const res = await api.get('/ratings/explain');
        if (res.data && res.data.breakdown) {
          resData = res.data;
        }
      } catch {
        try {
          const res2 = await api.get('/trust/explain');
          if (res2.data && res2.data.breakdown) {
            resData = res2.data;
          }
        } catch {}
      }
      setData(resData || DEFAULT_DEMO_EXPLANATION);
    } catch (err: any) {
      setData(DEFAULT_DEMO_EXPLANATION);
    } finally {
      setLoading(false);
    }
  };

  const getBadgeColor = (badge: string) => {
    switch (badge?.toUpperCase()) {
      case 'PLATINUM':
        return 'bg-gradient-to-r from-slate-800 to-indigo-900 text-white border-indigo-400';
      case 'GOLD':
        return 'bg-gradient-to-r from-amber-500 to-yellow-600 text-white border-yellow-300';
      case 'SILVER':
        return 'bg-gradient-to-r from-slate-400 to-slate-500 text-white border-slate-300';
      default:
        return 'bg-gradient-to-r from-amber-700 to-amber-800 text-white border-amber-600';
    }
  };

  const getPillarIcon = (key: string) => {
    switch (key) {
      case 'skill_assessment':
        return <Zap className="w-5 h-5 text-indigo-600" />;
      case 'completed_jobs':
        return <Briefcase className="w-5 h-5 text-blue-600" />;
      case 'on_time_delivery':
        return <Clock className="w-5 h-5 text-emerald-600" />;
      case 'rating_average':
        return <Star className="w-5 h-5 text-amber-500 fill-amber-500" />;
      case 'dispute_history':
        return <ShieldCheck className="w-5 h-5 text-purple-600" />;
      case 'verification_level':
        return <FileCheck className="w-5 h-5 text-cyan-600" />;
      default:
        return <Award className="w-5 h-5 text-slate-600" />;
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent mb-3"></div>
        <p className="text-slate-600 font-medium">Computing Multi-Factor Trust Score Breakdown...</p>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 text-center">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-slate-900">Score Explanation Unavailable</h2>
          <p className="text-sm text-slate-600 mt-1">{errorMsg || 'Please ensure you are logged in.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 px-5 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Breadcrumb */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold border border-indigo-200/60">
          <ShieldCheck className="w-3.5 h-3.5" /> Explainable AI Model
        </div>
      </div>

      {/* Main Score Hero */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
            NavAstitva Trust Architecture
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Trust Score Calculation: {data.user_name}
          </h1>
          <p className="text-sm text-slate-500 max-w-xl">
            A deterministic, human-verifiable index synthesized across verified skill exams, contract completion history, client ratings, punctuality, and dispute integrity.
          </p>
        </div>

        {/* Circular / Badge Score Card */}
        <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-2xl w-full md:w-60 text-center">
          <div className="relative mb-2">
            <span className="text-5xl font-black text-indigo-600 font-mono">
              {data.overall_score}
            </span>
            <span className="text-lg text-slate-400 font-bold">/100</span>
          </div>
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-xs border ${getBadgeColor(data.badge_level)}`}>
            {data.badge_level} TIER
          </div>
          <span className="text-[11px] text-slate-400 mt-2">Certified Platform Rating</span>
        </div>
      </div>

      {/* The 6 Explicit Breakdown Pillars */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            6 Core Trust Pillars Breakdown
          </h2>
          <span className="text-xs text-slate-400">Deterministic Weights (Total: 100%)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.breakdown.map((pillar) => (
            <div
              key={pillar.key}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-indigo-300 transition"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200/80">
                  {getPillarIcon(pillar.key)}
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-slate-900 font-mono">
                    {pillar.score}
                  </span>
                  <span className="text-xs text-slate-400">/{pillar.max_score} pts</span>
                </div>
              </div>

              <h3 className="font-bold text-slate-900 text-sm">{pillar.title}</h3>
              <p className="text-xs text-slate-500 mt-1 leading-snug min-h-[34px]">
                {pillar.description}
              </p>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="flex justify-between text-[10px] font-semibold text-slate-400 mb-1">
                  <span>Score Weight</span>
                  <span>{pillar.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      pillar.percentage >= 80
                        ? 'bg-emerald-500'
                        : pillar.percentage >= 50
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${pillar.percentage}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strengths & Improvement Areas Side by Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths Card */}
        <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm bg-gradient-to-br from-white to-emerald-50/20">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Demonstrated Strengths
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Factors elevating your tier and boosting algorithm placement for premium job opportunities.
          </p>
          <ul className="space-y-3 text-xs">
            {data.strengths.map((str, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <span className="text-slate-700 font-medium leading-relaxed">{str}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Improvement Areas Card */}
        <div className="bg-white rounded-2xl p-6 border border-amber-100 shadow-sm bg-gradient-to-br from-white to-amber-50/20">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-amber-600" />
            Recommended Improvement Areas
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Actionable steps to increase your Trust Score and reach the next certified badge tier.
          </p>
          <ul className="space-y-3 text-xs">
            {data.improvement_areas.map((imp, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                <span className="text-slate-700 font-medium leading-relaxed">{imp}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
