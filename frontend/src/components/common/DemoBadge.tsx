import React, { useState } from 'react';
import { Sparkles, Info, X, ShieldAlert, CheckCircle2 } from 'lucide-react';

export const DemoBadge: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Navbar Badge */}
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-500/30 rounded-full text-xs font-bold transition animate-pulse"
        title="Click to view Demo Mode Disclosures"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
        <span>DEMO MODE</span>
        <Info className="w-3 h-3 text-amber-600 opacity-80" />
      </button>

      {/* Info Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Sparkles className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">NavAstitva Demo Mode Disclosures</h3>
                  <p className="text-xs text-slate-500">SIH 2026 Competition & Evaluation Sandbox</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-medium text-amber-900">
                  This platform is configured in <strong>DEMO MODE</strong> for jury evaluation. Simulated components are strictly non-monetary and non-governmental.
                </p>
              </div>

              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>OTP Authentication Simulation:</strong> Demo OTP code <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-900">123456</code> is generated for instant testing.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Escrow Payment Simulation:</strong> Demo escrow deposits simulate real state transitions without moving real money.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Fair Wage Benchmark Data:</strong> Configurable regional wage benchmarks stored in PostgreSQL index.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Seeded Artisan Data:</strong> Pre-populated with realistic rural trade profiles for demonstration.</span>
                </li>
              </ul>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl"
              >
                Understand & Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
