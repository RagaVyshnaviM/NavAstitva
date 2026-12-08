import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldCheck, Mic, Award, IndianRupee, Users, CheckCircle2, 
  ArrowRight, Sparkles, MapPin, Wrench, FileCheck, Star,
  ShieldAlert, TrendingUp, Building2, Eye
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { AudioButton } from '../components/voice/AudioButton';

export const Home: React.FC = () => {
  const { t } = useI18n();

  const heroAudio = "Welcome to NavAstitva. Turning Skills into Trust. Connecting Talent to Opportunity. Built for SIH 2026 Rural Development. A complete platform for rural artisans, carpenters, electricians, solar technicians, and plumbers.";

  return (
    <div className="space-y-8 pb-20">
      

      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-forest-950 via-forest-900 to-forest-800 text-white rounded-3xl p-8 sm:p-14 shadow-2xl overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-emerald-300 border border-white/10 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>SIH 2026 Rural Development Initiative</span>
            </span>
            <AudioButton textToRead={heroAudio} className="bg-white/10 text-white border-white/20 hover:bg-white/20" />
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            Turning Skills into Trust. <br />
            <span className="text-emerald-400">Connecting Talent to Opportunity.</span>
          </h1>

          <p className="text-sm sm:text-base text-emerald-100/90 font-medium max-w-2xl leading-relaxed">
            NavAstitva empowers informal rural workers with **Explainable AI Trust Scoring**, **Audio-First Vernacular Portfolios**, **Escrow-Backed Fair Wage Contracts**, and tamper-evident skill verification.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/worker/dashboard"
              className="px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-extrabold rounded-2xl shadow-xl shadow-emerald-950/40 transition transform hover:scale-105 active:scale-95 flex items-center gap-2 touch-target"
            >
              <span>Enter Worker Dashboard (प्रवेश करें)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/worker/agreements"
              className="px-6 py-4 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-2xl border border-white/20 backdrop-blur-md transition touch-target flex items-center gap-2"
            >
              <FileCheck className="w-4 h-4 text-emerald-300" />
              <span>View Digital Contracts</span>
            </Link>
          </div>
        </div>

        {/* Decorative Background Accents */}
        <div className="absolute -right-16 -bottom-16 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-10 top-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 4 Pillars of Rural Trust Ecosystem */}
      <div className="space-y-4">
        <div className="text-center max-w-2xl mx-auto space-y-1">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            How NavAstitva Turns Rural Skills into Digital Trust
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Designed from the ground up for low-literacy rural artisans and regional contractors.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
          
          <Link to="/trust/explain" className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm space-y-3 hover:border-forest-300 transition group">
            <div className="w-12 h-12 rounded-2xl bg-forest-100 text-forest-900 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6 text-forest-700" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Explainable Trust Engine</h3>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Multi-factor 0-100 score combining NSDC certificates, voice quizzes, peer vouches, and employer reviews.
            </p>
            <span className="text-xs text-forest-800 font-bold flex items-center gap-1">Inspect Score Breakdown →</span>
          </Link>

          <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
              <Mic className="w-6 h-6 text-blue-700" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Vernacular Voice Assistant</h3>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Seamless voice navigation, audio questions, and speech-to-text answers in Hindi, Telugu, and English.
            </p>
          </div>

          <Link to="/worker/agreements" className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm space-y-3 hover:border-emerald-300 transition group">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <IndianRupee className="w-6 h-6 text-emerald-700" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Escrow-Backed Contracts</h3>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Employers lock payments in vault escrow before work starts, guaranteeing full wage release upon completion.
            </p>
            <span className="text-xs text-emerald-800 font-bold flex items-center gap-1">View Digital Contracts →</span>
          </Link>

          <Link to="/worker/disputes" className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm space-y-3 hover:border-red-300 transition group">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <ShieldAlert className="w-6 h-6 text-amber-700" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Disputes & Arbitration</h3>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              State-machine driven dispute resolution and evidence submission for worker protection.
            </p>
            <span className="text-xs text-amber-800 font-bold flex items-center gap-1">View Disputes Hub →</span>
          </Link>

        </div>
      </div>

    </div>
  );
};
