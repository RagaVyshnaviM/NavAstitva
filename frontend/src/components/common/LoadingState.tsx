import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message = "Loading details..." }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white/70 backdrop-blur-sm rounded-2xl border border-slate-100 shadow-sm min-h-[220px]">
      <div className="relative flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-forest-200 border-t-forest-700 animate-spin" />
        <Loader2 className="w-6 h-6 text-forest-700 absolute animate-pulse" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-600 animate-pulse">{message}</p>
    </div>
  );
};
