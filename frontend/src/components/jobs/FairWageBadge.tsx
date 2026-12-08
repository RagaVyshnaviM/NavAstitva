import React from 'react';
import { AlertTriangle, CheckCircle2, Info, TrendingUp } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { AudioButton } from '../voice/AudioButton';

interface FairWageBadgeProps {
  offeredWage: number;
  minFairWage?: number;
  maxFairWage?: number;
  wageType?: string;
  isBelowBenchmark?: boolean;
}

export const FairWageBadge: React.FC<FairWageBadgeProps> = ({
  offeredWage,
  minFairWage = 600,
  maxFairWage = 850,
  wageType = 'DAILY',
  isBelowBenchmark = false,
}) => {
  const { t } = useI18n();

  const isBelow = isBelowBenchmark || offeredWage < minFairWage;
  const audioText = `Employer offered ₹${offeredWage} per ${wageType.toLowerCase()}. NavAstitva recommended fair wage range is ₹${minFairWage} to ₹${maxFairWage} per day based on regional trade benchmarks. ${isBelow ? 'Notice: Offered amount is below the recommended local range.' : 'Fair wage verified.'}`;

  return (
    <div className={`p-4 rounded-2xl border transition-all ${
      isBelow 
        ? 'bg-amber-50/90 border-amber-300 text-amber-950' 
        : 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
    }`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          {isBelow ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          <span className="text-xs font-bold uppercase tracking-wider">
            {isBelow ? "Wage Transparency Alert" : "Fair Wage Assured"}
          </span>
        </div>
        <AudioButton textToRead={audioText} size="sm" />
      </div>

      <div className="grid grid-cols-2 gap-3 my-2">
        <div className="p-2.5 bg-white/80 rounded-xl border border-slate-200/60 shadow-xs">
          <p className="text-[11px] text-slate-500 font-medium">{t('offered_wage')}</p>
          <p className="text-lg font-black text-slate-900 mt-0.5">
            ₹{offeredWage.toLocaleString()} <span className="text-xs font-semibold text-slate-500">/{wageType.toLowerCase()}</span>
          </p>
        </div>

        <div className="p-2.5 bg-white/80 rounded-xl border border-slate-200/60 shadow-xs">
          <p className="text-[11px] text-slate-500 font-medium">{t('fair_wage_range')}</p>
          <p className="text-lg font-black text-forest-900 mt-0.5">
            ₹{minFairWage} – ₹{maxFairWage}
          </p>
        </div>
      </div>

      {isBelow ? (
        <p className="text-xs text-amber-800 font-medium mt-2 flex items-center gap-1.5 leading-snug">
          <Info className="w-3.5 h-3.5 shrink-0 text-amber-700" />
          <span>{t('below_benchmark_alert')}</span>
        </p>
      ) : (
        <p className="text-xs text-emerald-800 font-medium mt-2 flex items-center gap-1.5 leading-snug">
          <TrendingUp className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
          <span>{t('fair_wage_explanation')}</span>
        </p>
      )}
    </div>
  );
};
