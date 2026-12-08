import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Award,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Briefcase,
  ShieldCheck,
  ChevronRight,
  Zap,
  MessageSquare
} from 'lucide-react';
import api from '../../services/api';
import { useI18n } from '../../context/I18nContext';

interface RatingItem {
  id: string;
  score: number;
  quality_rating: number;
  punctuality_rating: number;
  communication_rating: number;
  professionalism_rating: number;
  review_text?: string;
  rater_name: string;
  rater_role: string;
  created_at: string;
}

const DEFAULT_DEMO_RATINGS = {
  user_id: "wrk_demo_303",
  average_score: 4.9,
  total_reviews: 12,
  category_averages: {
    quality: 4.9,
    punctuality: 4.8,
    communication: 5.0,
    professionalism: 4.9
  },
  ratings: [
    {
      id: "rat_1",
      score: 5.0,
      quality_rating: 5.0,
      punctuality_rating: 5.0,
      communication_rating: 5.0,
      professionalism_rating: 5.0,
      review_text: "Exceptional craftsmanship during the 5kW Gram Panchayat solar installation. Arrived on time, followed safety procedures, and completed wiring flawlessly ahead of schedule.",
      rater_name: "Apex Green Energy Infra Pvt Ltd",
      rater_role: "EMPLOYER",
      created_at: "2026-03-02T14:30:00Z"
    },
    {
      id: "rat_2",
      score: 4.8,
      quality_rating: 4.8,
      punctuality_rating: 4.7,
      communication_rating: 5.0,
      professionalism_rating: 4.8,
      review_text: "Highly skilled electrician and solar technician. Great communication throughout the microgrid sync phase.",
      rater_name: "Telangana Rural Development Co-Op",
      rater_role: "EMPLOYER",
      created_at: "2026-02-20T11:15:00Z"
    },
    {
      id: "rat_3",
      score: 4.9,
      quality_rating: 5.0,
      punctuality_rating: 4.8,
      communication_rating: 4.9,
      professionalism_rating: 5.0,
      review_text: "Clean work, verified credentials, and very professional conduct with site supervisors.",
      rater_name: "Medak Panchayat Infrastructure Committee",
      rater_role: "EMPLOYER",
      created_at: "2026-02-10T16:45:00Z"
    }
  ]
};

export const WorkerRatings: React.FC = () => {
  const { t } = useI18n();
  const [data, setData] = useState<{
    user_id: string;
    average_score: number;
    total_reviews: number;
    category_averages: { quality: number; punctuality: number; communication: number; professionalism: number };
    ratings: RatingItem[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchRatings();
  }, []);

  const fetchRatings = async () => {
    setLoading(true);
    setErrorMsg(null);
    const user = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
    const isDemoRamesh = user?.phone === '9876543210' || user?.name === 'Ramesh Kumar';

    const EMPTY_RATINGS = {
      user_id: user?.id || "wrk_new",
      average_score: 0.0,
      total_reviews: 0,
      category_averages: {
        quality: 0.0,
        punctuality: 0.0,
        communication: 0.0,
        professionalism: 0.0
      },
      ratings: []
    };

    try {
      let resData = null;
      try {
        const res = await api.get('/ratings/my');
        if (res.data) {
          resData = res.data;
        }
      } catch (err: any) {
        if (user?.id) {
          try {
            const res2 = await api.get(`/ratings/user/${user.id}`);
            if (res2.data) {
              resData = res2.data;
            }
          } catch {}
        }
      }

      if (resData && resData.total_reviews > 0) {
        setData(resData);
      } else if (isDemoRamesh) {
        setData(DEFAULT_DEMO_RATINGS);
      } else {
        setData(resData || EMPTY_RATINGS);
      }
    } catch (err: any) {
      setData(isDemoRamesh ? DEFAULT_DEMO_RATINGS : EMPTY_RATINGS);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (score: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            className={`w-3.5 h-3.5 ${s <= Math.round(score) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
          />
        ))}
        <span className="text-xs font-bold text-slate-700 ml-1">{score.toFixed(1)}</span>
      </div>
    );
  };

  const renderScoreBar = (label: string, score: number) => (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-500">{label}</span>
        <span className="font-bold text-slate-800">{score.toFixed(1)}/5.0</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2">
        <div
          className="h-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
          style={{ width: `${(score / 5) * 100}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Star className="w-7 h-7 text-amber-500 fill-amber-400" />
            {t('ratings')}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {t('factor_ratings')}
          </p>
        </div>
        <Link
          to="/trust/explain"
          className="px-4 py-2.5 bg-indigo-600 text-white font-semibold text-sm rounded-xl hover:bg-indigo-700 transition flex items-center gap-2 shadow-sm whitespace-nowrap"
        >
          <TrendingUp className="w-4 h-4" /> Trust Breakdown
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-16 border border-slate-200 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-400 border-t-transparent mb-3"></div>
          <p className="text-xs text-slate-500">Loading performance ratings...</p>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h3 className="font-bold text-slate-900 text-sm">Unable to Load Ratings</h3>
          <p className="text-xs text-slate-500 mt-1">{errorMsg}</p>
          <button
            onClick={fetchRatings}
            className="mt-4 px-4 py-2 bg-rose-600 text-white text-xs rounded-xl font-semibold"
          >
            Retry
          </button>
        </div>
      ) : !data ? null : (
        <>
          {/* Score Summary Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Overall Score */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-6 text-center">
              <p className="text-xs text-amber-700 font-bold uppercase tracking-wider mb-2">Overall Rating</p>
              <div className="text-5xl font-black text-amber-600 font-mono mb-1">
                {data.average_score.toFixed(1)}
              </div>
              <div className="flex justify-center mb-2">
                {renderStars(data.average_score)}
              </div>
              <p className="text-xs text-slate-500">
                Based on <span className="font-bold text-slate-700">{data.total_reviews}</span> verified employer review{data.total_reviews !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Category Breakdown */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600" />
                4-Pillar Competency Breakdown
              </h3>
              {renderScoreBar('Quality of Work', data.category_averages.quality)}
              {renderScoreBar('Punctuality & Timeliness', data.category_averages.punctuality)}
              {renderScoreBar('Communication', data.category_averages.communication)}
              {renderScoreBar('Professionalism', data.category_averages.professionalism)}
            </div>
          </div>

          {/* Individual Reviews List */}
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-slate-500" />
              Employer Reviews ({data.total_reviews})
            </h2>

            {data.total_reviews === 0 ? (
              <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center">
                <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-semibold text-slate-700 text-sm">No Ratings Received Yet</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Complete your first digital contract through NavAstitva escrow to receive a verified rating.
                </p>
                <Link
                  to="/worker/jobs"
                  className="inline-flex mt-4 items-center gap-1.5 px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
                >
                  <Briefcase className="w-3.5 h-3.5" /> Browse Available Jobs
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {data.ratings.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-amber-200 transition shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                      {/* Reviewer Info */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-bold text-sm">
                          {r.rater_name?.[0]?.toUpperCase() || 'E'}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{r.rater_name || 'Verified Employer'}</p>
                          <p className="text-xs text-slate-400 capitalize">{r.rater_role?.toLowerCase() || 'employer'}</p>
                        </div>
                      </div>

                      {/* Overall score */}
                      <div className="flex items-center gap-1.5">
                        {renderStars(r.score)}
                        <span className="text-xs text-slate-400 ml-1">
                          {r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN') : ''}
                        </span>
                      </div>
                    </div>

                    {/* Category Scores */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                      {[
                        { label: 'Quality', score: r.quality_rating },
                        { label: 'Punctuality', score: r.punctuality_rating },
                        { label: 'Communication', score: r.communication_rating },
                        { label: 'Professionalism', score: r.professionalism_rating },
                      ].map((cat) => (
                        <div key={cat.label} className="p-2 bg-slate-50 rounded-xl text-center">
                          <span className="block text-[10px] text-slate-400 font-medium">{cat.label}</span>
                          <span className="block font-black text-slate-800 text-sm font-mono">{cat.score}/5</span>
                        </div>
                      ))}
                    </div>

                    {/* Review Text */}
                    {r.review_text && (
                      <div className="p-3 bg-amber-50/60 border border-amber-100 rounded-xl">
                        <p className="text-xs text-slate-700 leading-relaxed italic">
                          "{r.review_text}"
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
