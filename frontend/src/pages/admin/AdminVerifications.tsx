import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Filter,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Eye,
  FileText,
  AlertTriangle,
  FileCode2,
  UserCheck,
  X,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import api from '../../services/api';

interface VerificationItem {
  id: string;
  worker_id: string;
  worker_name: string;
  worker_trade: string;
  evidence_type: string;
  title: string;
  description: string;
  file_url: string;
  file_path: string;
  file_type: string;
  file_hash: string;
  status: string;
  ai_flagged_for_review: boolean;
  ai_anomaly_note: string | null;
  ai_disclosure: string;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  reviewer: string | null;
  review_comment: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export const AdminVerifications: React.FC = () => {
  const [items, setItems] = useState<VerificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected item modal
  const [selectedItem, setSelectedItem] = useState<VerificationItem | null>(null);
  const [actionStatus, setActionStatus] = useState<'VERIFIED' | 'REJECTED' | 'REQUIRES_REVIEW'>('VERIFIED');
  const [reviewerComment, setReviewerComment] = useState('');
  const [reviewerName, setReviewerName] = useState('Admin Verification Officer');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchQueue();
  }, [statusFilter, typeFilter, riskFilter]);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (typeFilter !== 'ALL') params.evidence_type = typeFilter;
      if (riskFilter !== 'ALL') params.risk = riskFilter;

      const res = await api.get('/admin/verifications', { params });
      if (Array.isArray(res.data)) {
        setItems(res.data);
      }
    } catch (err) {
      console.error('Error fetching verification queue:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReview = (item: VerificationItem, action: 'VERIFIED' | 'REJECTED' | 'REQUIRES_REVIEW') => {
    setSelectedItem(item);
    setActionStatus(action);
    setReviewerComment(item.review_comment || '');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const submitReview = async () => {
    if (!selectedItem) return;

    if ((actionStatus === 'REJECTED' || actionStatus === 'REQUIRES_REVIEW') && (!reviewerComment || reviewerComment.trim().length < 5)) {
      setErrorMessage('A mandatory comment (at least 5 characters) is required for rejections or evidence requests.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const res = await api.post(`/admin/verifications/${selectedItem.id}/review`, {
        status: actionStatus,
        reviewer_comment: reviewerComment,
        reviewer_name: reviewerName
      });

      if (res.data && res.data.success) {
        setSuccessMessage(`Decision '${actionStatus}' recorded for ${selectedItem.worker_name}.`);
        setTimeout(() => {
          setSelectedItem(null);
          fetchQueue();
        }, 1200);
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.detail || 'Failed to record verification decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredItems = items.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.worker_name.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.worker_trade.toLowerCase().includes(q) ||
      (item.file_hash && item.file_hash.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" /> Human-in-the-Loop Verification Desk
          </div>
          <h1 className="text-2xl font-extrabold text-white">Pending Document & Evidence Verification</h1>
          <p className="text-xs text-slate-400 mt-1">
            AI provides risk scores and flags anomalies, but <span className="text-amber-300 font-semibold">only human administrators</span> certify worker credentials.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses (Pending/Review)</option>
            <option value="PENDING">PENDING</option>
            <option value="UNDER_REVIEW">UNDER_REVIEW</option>
            <option value="REQUIRES_REVIEW">REQUIRES_REVIEW</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="REJECTED">REJECTED</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Evidence Types</option>
            <option value="ID_PROOF">Identity Proof (Aadhaar/Govt ID)</option>
            <option value="WORK_PHOTO">Craftsmanship Work Photo</option>
            <option value="WORK_VIDEO">Craftsmanship Video</option>
            <option value="CERTIFICATE">Trade Certificate</option>
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH">HIGH Risk (AI Flagged / Duplicate)</option>
            <option value="MEDIUM">MEDIUM Risk</option>
            <option value="LOW">LOW Risk</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search worker, hash, trade..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Queue Grid */}
      {loading ? (
        <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/60">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mb-3"></div>
          <p className="text-xs text-slate-400">Loading evidence queue from PostgreSQL database...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-slate-800/40 rounded-2xl p-16 text-center border border-slate-700/60">
          <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">Verification Queue Clear</h3>
          <p className="text-xs text-slate-400 mt-1">No evidence submissions matching selected filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-slate-800/60 rounded-2xl p-5 border border-slate-700/60 flex flex-col justify-between hover:border-slate-600 transition"
            >
              <div>
                {/* Top Badge Info */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-700">
                    {item.evidence_type}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.risk_level === 'HIGH'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : item.risk_level === 'MEDIUM'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {item.risk_level} RISK
                  </span>
                </div>

                {/* Worker Info & Title */}
                <h3 className="font-bold text-white text-sm line-clamp-1">{item.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Worker: <span className="font-semibold text-slate-200">{item.worker_name}</span> ({item.worker_trade})
                </p>

                {/* AI Human Verification Rule Notice */}
                <div className="mt-3 p-2.5 bg-slate-900/80 border border-slate-700/80 rounded-xl text-[11px] text-slate-300 space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-[10px] uppercase">
                    <AlertTriangle className="w-3 h-3" /> {item.ai_disclosure}
                  </div>
                  {item.ai_anomaly_note && (
                    <p className="text-slate-400 text-[11px] italic">{item.ai_anomaly_note}</p>
                  )}
                  {item.file_hash && (
                    <div className="font-mono text-[10px] text-slate-500 truncate">
                      SHA256: {item.file_hash}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-slate-700/60 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenReview(item, 'VERIFIED')}
                  className="flex-1 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  onClick={() => handleOpenReview(item, 'REQUIRES_REVIEW')}
                  className="flex-1 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1"
                >
                  <AlertCircle className="w-3.5 h-3.5" /> Request Info
                </button>
                <button
                  onClick={() => handleOpenReview(item, 'REJECTED')}
                  className="px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Evidence Review Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider block">
                  Human Verification Audit Modal
                </span>
                <h2 className="text-lg font-bold text-white">{selectedItem.title}</h2>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Media Preview Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-center">
              {selectedItem.file_url ? (
                selectedItem.file_type?.includes('video') ? (
                  <video src={selectedItem.file_url} controls className="max-h-64 mx-auto rounded-lg" />
                ) : (
                  <img src={selectedItem.file_url} alt={selectedItem.title} className="max-h-64 object-contain mx-auto rounded-lg" />
                )
              ) : (
                <div className="py-8 text-slate-500 text-xs font-mono">
                  Document Preview URL: {selectedItem.file_path || 'Local Upload Record'}
                </div>
              )}
            </div>

            {/* Document Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50">
              <div>
                <span className="text-slate-400 block">Worker</span>
                <span className="font-bold text-white">{selectedItem.worker_name} ({selectedItem.worker_trade})</span>
              </div>
              <div>
                <span className="text-slate-400 block">Evidence Type</span>
                <span className="font-bold text-indigo-300">{selectedItem.evidence_type}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Submitted At</span>
                <span className="text-slate-200">{new Date(selectedItem.submitted_at).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">File Hash</span>
                <span className="font-mono text-[10px] text-slate-300 truncate block">{selectedItem.file_hash || 'SHA256_COMPUTED'}</span>
              </div>
            </div>

            {/* AI Human Verification Rule Notice */}
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 space-y-1">
              <span className="font-bold block uppercase tracking-wider text-[10px]">Mandatory Human Authority Rule:</span>
              <p>"{selectedItem.ai_disclosure}"</p>
              <p className="text-[11px] text-amber-200/80">
                AI cannot independently certify or permanently reject workers. Final certification authority rests with the human administrator.
              </p>
            </div>

            {/* Decision Select & Comment Form */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-white block">Select Human Admin Decision:</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'VERIFIED', label: 'Approve & Certify', color: 'bg-emerald-600 text-white' },
                  { id: 'REQUIRES_REVIEW', label: 'Request More Evidence', color: 'bg-amber-600 text-white' },
                  { id: 'REJECTED', label: 'Reject Submission', color: 'bg-rose-600 text-white' }
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActionStatus(d.id as any)}
                    className={`py-2 rounded-xl text-xs font-bold transition border ${
                      actionStatus === d.id
                        ? `${d.color} border-transparent shadow-sm`
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs font-bold text-white block mb-1">
                  Reviewer Comment {actionStatus !== 'VERIFIED' && <span className="text-rose-400">* (Mandatory)</span>}:
                </label>
                <textarea
                  rows={3}
                  value={reviewerComment}
                  onChange={(e) => setReviewerComment(e.target.value)}
                  placeholder="Provide explicit reasons for your verification decision..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
                  {errorMessage}
                </div>
              )}
              {successMessage && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300">
                  {successMessage}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={submitReview}
                disabled={submitting}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition disabled:opacity-50"
              >
                {submitting ? 'Persisting Decision...' : 'Save Decision & Audit Log'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
