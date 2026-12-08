import React, { useState, useEffect } from 'react';
import { 
  Shield, Lock, Eye, Trash2, CheckCircle2, 
  AlertTriangle, FileText, Sparkles, Clock 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { AudioButton } from '../../components/voice/AudioButton';
import api from '../../services/api';

export const WorkerPrivacy: React.FC = () => {
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletionReason, setDeletionReason] = useState('');
  const [requestingDeletion, setRequestingDeletion] = useState(false);
  const [deletionResult, setDeletionResult] = useState<any>(null);

  const { t } = useI18n();

  const fetchPrivacyLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/workers/privacy/access-logs');
      setAccessLogs(res.data);
    } catch (err) {
      console.warn(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrivacyLogs();
  }, []);

  const handleDeleteRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestingDeletion(true);
    try {
      const res = await api.post('/workers/privacy/delete-request', null, {
        params: { reason: deletionReason || "User DPDP data purge request" }
      });
      setDeletionResult(res.data);
    } catch (err: any) {
      console.warn(err);
    } finally {
      setRequestingDeletion(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('privacy')}</h1>
            <AudioButton textToRead="Worker Data Ownership & Privacy Center. In compliance with the Digital Personal Data Protection Act, you have full sovereignty over your digital credentials and audit logs." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Worker Data Sovereignty • DPDP Act Compliance • Tamper-evident profile access auditing
          </p>
        </div>

        <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-forest-700" />
          <span>Zero Aadhaar Public Exposure</span>
        </div>
      </div>

      {/* Privacy Safeguards Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2">
          <Lock className="w-6 h-6 text-forest-700" />
          <h4 className="font-extrabold text-slate-900 text-sm">Restricted Access</h4>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            Only authorized employers and verified field officers can inspect your credentials.
          </p>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2">
          <Eye className="w-6 h-6 text-blue-700" />
          <h4 className="font-extrabold text-slate-900 text-sm">Access Transparency</h4>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            Every document view or profile query is logged in immutable audit records below.
          </p>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2">
          <Shield className="w-6 h-6 text-emerald-700" />
          <h4 className="font-extrabold text-slate-900 text-sm">Right to Purge</h4>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            Request irreversible purge of your documents and evidence under DPDP guidelines.
          </p>
        </div>
      </div>

      {/* Access Audit Trail */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
            Who Accessed Your Portfolio / Documents ({accessLogs.length})
          </h3>
          <span className="text-[11px] font-mono text-slate-400">Real-Time DB Audit Log</span>
        </div>

        {loading ? (
          <LoadingState message="Loading audit trail..." />
        ) : accessLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No external access events recorded yet. All your records are private.
          </p>
        ) : (
          <div className="space-y-2.5">
            {accessLogs.map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs font-medium">
                <div>
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">IP: {log.ip_address} • {new Date(log.timestamp).toLocaleString()}</p>
                </div>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-900 text-[10px] font-bold rounded-full">
                  Logged
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right to Forget / Data Deletion Request */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-red-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-red-900 flex items-center gap-2">
          <Trash2 className="w-4 h-4 text-red-600" />
          <span>Request Data Deletion (DPDP Workflow)</span>
        </h3>
        <p className="text-xs text-slate-600 font-medium leading-relaxed">
          If you wish to remove your profile, uploaded certificates, and skill history from the platform, submit your request here.
        </p>

        {deletionResult ? (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs font-bold text-emerald-900">
            {deletionResult.message} (Reference: {deletionResult.request_id})
          </div>
        ) : (
          <form onSubmit={handleDeleteRequest} className="space-y-3">
            <input
              type="text"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder="Reason for deletion request (optional)..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:ring-2 focus:ring-red-600 outline-none"
            />
            <button
              type="submit"
              disabled={requestingDeletion}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs transition active:scale-95 disabled:opacity-50 touch-target"
            >
              {requestingDeletion ? "Registering Request..." : "Register Deletion Request"}
            </button>
          </form>
        )}
      </div>

    </div>
  );
};
