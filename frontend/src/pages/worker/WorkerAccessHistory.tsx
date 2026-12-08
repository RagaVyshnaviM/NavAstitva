import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Eye,
  Clock,
  User,
  Building,
  RefreshCw,
  Lock,
  FileText
} from 'lucide-react';

interface AccessRecord {
  id: string;
  viewer_id?: string;
  viewer_name: string;
  viewer_role: string;
  resource_type: string;
  resource_id?: string;
  purpose: string;
  timestamp?: string;
}

export const WorkerAccessHistory: React.FC = () => {
  const [logs, setLogs] = useState<AccessRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAccessHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/evidence/access-history', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to fetch access audit history');
      const data = await res.json();
      setLogs(data);
    } catch (err: any) {
      setError(err.message || 'Error loading access history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccessHistory();
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Data Privacy & Access Audit
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Profile & Evidence Access History</h1>
            <p className="text-sm text-slate-300 max-w-xl mt-1">
              Transparent access record showing every employer or administrator who viewed your verified evidence documents or profile.
            </p>
          </div>
          <button
            onClick={fetchAccessHistory}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/40 rounded-2xl text-xs font-semibold text-white transition self-start md:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Audit
          </button>
        </div>
      </div>

      {/* Access History List */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
            Loading profile access logs...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600 text-sm">
            {error}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm space-y-2">
            <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="font-bold text-slate-800">No external profile views recorded yet.</p>
            <p className="text-xs text-slate-500">When contractors or administrators view your documents, they will be audited here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-2xl shrink-0">
                    {log.viewer_role === 'EMPLOYER' ? <Building className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">{log.viewer_name}</span>
                    <span className="text-xs text-slate-600 block mt-0.5">{log.purpose}</span>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[10px] rounded uppercase font-bold">
                        {log.resource_type}
                      </span>
                      <span className="text-[10px] text-indigo-600 font-semibold uppercase">
                        Role: {log.viewer_role}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right sm:text-right text-[11px] font-mono text-slate-400 flex items-center sm:block gap-1">
                  <Clock className="w-3.5 h-3.5 inline-block text-slate-400 mr-1 sm:hidden" />
                  {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
