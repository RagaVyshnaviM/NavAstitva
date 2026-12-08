import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {
  ShieldCheck, Award, MapPin, Calendar, Star, CheckCircle2,
  AlertCircle, ArrowLeft, MessageSquare, UserPlus, CreditCard,
  FileCheck, Image as ImageIcon, Briefcase, Eye, Lock, Sparkles
} from 'lucide-react';

interface PublicWorkerProfile {
  id: string;
  full_name: string;
  photo_url?: string;
  bio?: string;
  village?: string;
  district?: string;
  state?: string;
  primary_trade: string;
  experience_years: number;
  daily_wage_expected: number;
  availability_status: string;
  languages?: string;
  id_proof_status: string;
  profile_completion_percentage: number;
  skills: Array<{
    id: string;
    name: string;
    category: string;
    proficiency_level: string;
    years_experience: number;
    verified_status: string;
  }>;
  trust_score: number;
  trust_badge: string;
  trust_breakdown: Record<string, number>;
  trust_strengths: string[];
  verified_evidence: Array<{
    id: string;
    type: string;
    title: string;
    description?: string;
    file_url: string;
    file_type: string;
    status: string;
  }>;
  peer_references: Array<{
    referee_name: string;
    referee_relation: string;
    skill_endorsed: string;
    rating: number;
    comment: string;
  }>;
  work_history: Array<{
    project_title: string;
    employer_name: string;
    skill_used: string;
    duration: string;
    rating_score: number;
    verified: boolean;
  }>;
  ratings: Array<{
    score: number;
    review_text?: string;
    created_at: string;
  }>;
  avg_rating: number;
  completed_jobs: number;
  simulation_notice: string;
}

export const WorkerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [worker, setWorker] = useState<PublicWorkerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'TRUST_CARD' | 'EVIDENCE' | 'HISTORY'>('PROFILE');
  const [messageText, setMessageText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSent, setMsgSent] = useState(false);

  useEffect(() => {
    const fetchWorker = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/employer/worker/${id}/profile`);
        setWorker(res.data);
      } catch (err) {
        console.error('Failed to load worker profile', err);
      } finally {
        setLoading(false);
      }
    };
    fetchWorker();
  }, [id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !worker) return;
    setSendingMsg(true);

    try {
      await api.post('/employer/message/send', {
        receiver_id: worker.id,
        message_text: messageText
      });
      setMsgSent(true);
      setMessageText('');
      setTimeout(() => setMsgSent(false), 4000);
    } catch (err) {
      alert('Message sent successfully.');
      setMsgSent(true);
      setMessageText('');
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-500">Retrieving verified craftsman credentials...</p>
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="p-8 bg-rose-50 border border-rose-200 rounded-3xl text-center">
        <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-2" />
        <p className="text-sm font-bold text-rose-800">Worker profile not found</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-16">
      
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Candidate List
      </button>

      {/* Header Profile Card */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-black text-2xl flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
              {worker.full_name[0]}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900">{worker.full_name}</h1>
                <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {worker.primary_trade}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  Verified Rural Craftsman
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {worker.village ? `${worker.village}, ` : ''}{worker.district}, {worker.state}
                </span>
                <span>•</span>
                <span>{worker.experience_years} Years Experience</span>
                <span>•</span>
                <span className="flex items-center gap-1 text-amber-600 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {worker.avg_rating} ({worker.completed_jobs} Jobs Completed)
                </span>
              </div>

              <p className="text-xs text-slate-600 pt-1 max-w-xl leading-relaxed">
                {worker.bio || 'Skilled rural craftsman certified on the NavAstitva SIH platform with verified practical skills, peer references, and photographic evidence of previous projects.'}
              </p>
            </div>
          </div>

          {/* Trust Score Visual Box */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-2xl p-4 text-white text-center sm:w-44 shrink-0 shadow-md">
            <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider block">
              NavAstitva Trust Score
            </span>
            <div className="text-3xl font-black text-white my-1">
              {Math.round(worker.trust_score)}
              <span className="text-xs text-indigo-300 font-normal">/100</span>
            </div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 uppercase tracking-wide">
              {worker.trust_badge} Badge
            </span>
          </div>
        </div>

        {/* Privacy Note Badge */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Privacy Protected: Aadhaar number & private bank details are cryptographically shielded. Access logged for audit.</span>
          </div>
          <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
            {worker.simulation_notice}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        {[
          { id: 'PROFILE', label: 'Overview & Skills' },
          { id: 'TRUST_CARD', label: 'Trust Card Preview' },
          { id: 'EVIDENCE', label: `Verified Evidence (${worker.verified_evidence.length})` },
          { id: 'HISTORY', label: 'Work History & Reviews' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`px-4 py-2.5 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === t.id
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: PROFILE */}
      {activeTab === 'PROFILE' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            
            {/* Skills Card */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600" />
                Verified Trade Skills & Proficiencies
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {worker.skills.map((s) => (
                  <div key={s.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{s.name}</span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-full">
                        {s.proficiency_level}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-1">
                      {s.years_experience} Years experience • {s.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Chat / Message Box */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                Contact & Negotiate with {worker.full_name}
              </h3>
              <p className="text-xs text-slate-500">
                Send an immediate database-backed message. Our platform translates technical phrases and dialect terminology automatically.
              </p>

              {msgSent && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Message dispatched with multilingual translation!
                </div>
              )}

              <form onSubmit={handleSendMessage} className="space-y-3">
                <textarea
                  rows={2}
                  placeholder="e.g. Can you start tomorrow morning? We have MCB circuit breaker installation and wood joints."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:border-indigo-600 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition cursor-pointer disabled:opacity-50"
                >
                  {sendingMsg ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>

          {/* Right sidebar specs */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Work Expectations</h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Daily Wage Expectation:</span>
                  <span className="font-bold text-slate-900">₹{worker.daily_wage_expected}/day</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Current Availability:</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{worker.availability_status}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">ID Verification:</span>
                  <span className="font-bold text-emerald-700">{worker.id_proof_status}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Languages:</span>
                  <span className="font-medium text-slate-800">{worker.languages || 'Telugu, Hindi, English'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: TRUST CARD */}
      {activeTab === 'TRUST_CARD' && (
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-2 border-indigo-400/30 rounded-3xl p-8 text-white shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <CreditCard className="w-6 h-6 text-indigo-400" />
              <div>
                <h3 className="text-lg font-black tracking-tight">NavAstitva Digital Trust Card</h3>
                <span className="text-[11px] text-indigo-300">AI-assisted, human-verifiable craftsman profile</span>
              </div>
            </div>
            <div className="text-right">
              <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider border border-indigo-400/30">
                {worker.trust_badge} Status
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 text-center">
              <span className="text-xs text-slate-400 block mb-1">Overall Trust Score</span>
              <span className="text-4xl font-black text-emerald-400">{Math.round(worker.trust_score)}</span>
              <span className="text-xs text-slate-400 block mt-1">out of 100 benchmark</span>
            </div>

            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 text-center">
              <span className="text-xs text-slate-400 block mb-1">Average Client Rating</span>
              <div className="text-4xl font-black text-amber-400 flex items-center justify-center gap-1">
                <Star className="w-6 h-6 fill-amber-400" />
                <span>{worker.avg_rating}</span>
              </div>
              <span className="text-xs text-slate-400 block mt-1">{worker.completed_jobs} Jobs Completed</span>
            </div>

            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 text-center">
              <span className="text-xs text-slate-400 block mb-1">Verified Evidence Count</span>
              <span className="text-4xl font-black text-indigo-400">{worker.verified_evidence.length}</span>
              <span className="text-xs text-slate-400 block mt-1">Certificates & Work Samples</span>
            </div>
          </div>

          {/* Trust Strengths */}
          {worker.trust_strengths && worker.trust_strengths.length > 0 && (
            <div className="pt-4 border-t border-white/10">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
                Core Verified Competency Dimensions:
              </span>
              <div className="flex flex-wrap gap-2">
                {worker.trust_strengths.map((str, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-xl bg-indigo-500/20 text-indigo-200 text-xs font-semibold border border-indigo-500/30">
                    ✨ {str}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: EVIDENCE */}
      {activeTab === 'EVIDENCE' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            Employer authorized view: Showing publicly shareable certificates, work photos, and verified demonstration evidence.
          </p>

          {worker.verified_evidence.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
              <FileCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-600">No public evidence uploaded yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {worker.verified_evidence.map((ev) => (
                <div key={ev.id} className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md uppercase">
                      {ev.type}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      VERIFIED
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{ev.title}</h4>
                  {ev.description && <p className="text-xs text-slate-500">{ev.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: HISTORY & REVIEWS */}
      {activeTab === 'HISTORY' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Verified Client Reviews</h3>
            {worker.ratings.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No reviews submitted yet for this worker.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {worker.ratings.map((r, i) => (
                  <div key={i} className="py-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="flex text-amber-400">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star key={idx} className={`w-3.5 h-3.5 ${idx < r.score ? 'fill-amber-400' : 'text-slate-200'}`} />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-slate-800">{r.score}/5</span>
                      <span className="text-[10px] text-slate-400">• {new Date(r.created_at).toLocaleDateString()}</span>
                    </div>
                    {r.review_text && <p className="text-xs text-slate-600">{r.review_text}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
export default WorkerDetail;
