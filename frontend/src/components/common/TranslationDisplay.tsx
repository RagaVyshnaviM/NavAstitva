import React from 'react';
import { AlertCircle, Languages, CheckCircle2 } from 'lucide-react';

interface TranslationDisplayProps {
  originalContent: string;
  originalLanguage?: string;
  translatedContent?: string;
  targetLanguage?: string;
  confidence?: number; // e.g., 0.75 for 75%
  domainTermsPreserved?: string[];
  className?: string;
}

export const TranslationDisplay: React.FC<TranslationDisplayProps> = ({
  originalContent,
  originalLanguage = 'Telugu',
  translatedContent,
  targetLanguage = 'English',
  confidence = 0.95,
  domainTermsPreserved = [],
  className = ''
}) => {
  const isLowConfidence = confidence < 0.80;

  return (
    <div className={`space-y-2.5 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl ${className}`}>
      {/* Original Message */}
      <div>
        <div className="flex items-center gap-1.5 mb-1">
          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 font-bold text-[10px] rounded uppercase">
            Original [{originalLanguage.toUpperCase()}]
          </span>
        </div>
        <p className="text-xs text-slate-800 font-medium whitespace-pre-wrap">
          {originalContent}
        </p>
      </div>

      {/* Translated Message */}
      {translatedContent && (
        <div className="pt-2 border-t border-slate-200">
          <div className="flex items-center justify-between gap-1.5 mb-1">
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded uppercase flex items-center gap-1">
              <Languages className="w-3 h-3 text-emerald-700" />
              Translation [{targetLanguage.toUpperCase()}]
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Confidence: {Math.round(confidence * 100)}%
            </span>
          </div>
          <p className="text-xs text-slate-700 italic whitespace-pre-wrap">
            {translatedContent}
          </p>

          {/* Low Confidence Warning Notice */}
          {isLowConfidence && (
            <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-amber-800 text-[11px]">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold">Translation confidence is low.</strong> Please verify manually before confirming agreement terms.
              </div>
            </div>
          )}

          {/* Domain Terminology Preserved Tag */}
          {domainTermsPreserved.length > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-emerald-700">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Technical terminology preserved: {domainTermsPreserved.join(', ')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
