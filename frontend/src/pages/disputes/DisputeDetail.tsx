import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  DollarSign,
  User,
  ShieldCheck,
  Send,
  PlusCircle,
  Paperclip,
  ExternalLink,
  MessageSquare
} from 'lucide-react';
import axios from 'axios';

interface TimelineItem {
  timestamp: string;
  event_type: string;
  title: string;
  actor: string;
  description: string;
  badge: string;
  media_urls?: string[];
}

export const DisputeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [dispute, setDispute] = useState<any>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New evidence form
  const [showAddEvidence, setShowAddEvidence] = useState(false);
  const [evidenceType, setEvidenceType] = useState('PHOTO');
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [isSubmittingEvidence, setIsSubmittingEvidence] = useState(false);

  useEffect(() => {
    if (id) {
      fetchDisputeDetails();
    }
  }, [id]);

  const fetchDisputeDetails = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
      const res = await axios.get(`/api/v1/disputes/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setDispute(res.data);
      if (res.data.timeline) {
        setTimeline(res.data.timeline);
      }
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to load dispute details';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceTitle.trim()) {
      alert('Please provide a title for the evidence.');
      return;
    }

    setIsSubmittingEvidence(true);
    try {
      const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
      const finalUrl = evidenceUrl.trim() || 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80';
      await axios.post(
        `/api/v1/disputes/${id}/evidence`,
        {
          evidence_type: evidenceType,
          title: evidenceTitle.trim(),
          url: finalUrl,
          notes: evidenceNotes.trim()
        },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );

      setEvidenceTitle('');
      setEvidenceUrl('');
      setEvidenceNotes('');
      setShowAddEvidence(false);
      fetchDisputeDetails();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to submit evidence');
    } finally {
      setIsSubmittingEvidence(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent mb-4"></div>
        <p className="text-slate-600 font-medium">Loading Chronological Evidence Timeline...</p>
      </div>
    );
  }

  if (errorMsg || !dispute) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Dispute Not Found</h2>
          <p className="text-sm text-slate-600 mt-1">{errorMsg || 'Unable to retrieve case timeline.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-6 px-5 py-2.5 bg-slate-800 text-white rounded-xl text-sm font-medium hover:bg-slate-900"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full font-bold text-xs">OPEN</span>;
      case 'UNDER_REVIEW':
        return <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-bold text-xs">UNDER REVIEW</span>;
      case 'RESOLVED':
        return <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-xs">RESOLVED</span>;
      case 'REJECTED':
        return <span className="px-3 py-1 bg-rose-100 text-rose-800 rounded-full font-bold text-xs">REJECTED</span>;
      default:
        return <span className="px-3 py-1 bg-slate-100 text-slate-800 rounded-full font-bold text-xs">{status}</span>;
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <div className="flex items-center gap-3">
          <Link
            to="/admin/disputes"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg transition"
          >
            Admin Dispute Queue
          </Link>
          {getStatusBadge(dispute.status)}
        </div>
      </div>

      {/* Case Header Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400">
              <span>DISPUTE CASE #{dispute.id.slice(0, 8).toUpperCase()}</span>
              <span>•</span>
              <span className="text-indigo-600 uppercase">{dispute.category}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{dispute.reason}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddEvidence(!showAddEvidence)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm"
            >
              <PlusCircle className="w-4 h-4" /> Submit Evidence
            </button>
          </div>
        </div>

        {/* Case Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-1">Claimant (Raised By)</span>
            <span className="font-bold text-slate-800 text-sm">{dispute.raised_by.name}</span>
            <span className="block text-slate-500 capitalize">{dispute.raised_by.role.toLowerCase()}</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-1">Counterparty (Against)</span>
            <span className="font-bold text-slate-800 text-sm">{dispute.against.name}</span>
            <span className="block text-slate-500 capitalize">{dispute.against.role.toLowerCase()}</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-1">Escrow at Stake</span>
            <span className="font-bold text-emerald-700 text-sm">₹{dispute.payment_amount?.toLocaleString()}</span>
            <span className="block text-amber-600 font-medium">Status: {dispute.payment_status}</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-1">Digital Contract</span>
            {dispute.agreement_id ? (
              <Link
                to={`/agreements/${dispute.agreement_id}`}
                className="font-bold text-indigo-600 hover:underline flex items-center gap-1 text-sm"
              >
                #{dispute.agreement_id.slice(0, 8)} <ExternalLink className="w-3 h-3" />
              </Link>
            ) : (
              <span className="text-slate-500 font-medium">No Contract Linked</span>
            )}
            <span className="block text-slate-500">{dispute.job_title}</span>
          </div>
        </div>

        {/* Description box */}
        <div className="mt-5 p-4 bg-amber-50/50 border border-amber-200/60 rounded-xl">
          <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-1">Claimant Statement</h3>
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{dispute.description}</p>
        </div>

        {/* Admin Decision if resolved */}
        {dispute.admin_decision && (
          <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                Admin Resolution: {dispute.admin_decision.replace(/_/g, ' ')}
              </h3>
            </div>
            <p className="text-sm text-emerald-800">{dispute.resolution_notes}</p>
          </div>
        )}
      </div>

      {/* Add Evidence Modal/Accordion */}
      {showAddEvidence && (
        <div className="bg-white rounded-2xl shadow-sm border border-indigo-200 p-6 mb-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Paperclip className="w-4 h-4 text-indigo-600" />
              Append New Chronological Evidence
            </h3>
            <button
              onClick={() => setShowAddEvidence(false)}
              className="text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleAddEvidence} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                <select
                  value={evidenceType}
                  onChange={(e) => setEvidenceType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="PHOTO">Photo Proof</option>
                  <option value="VIDEO">Video Evidence</option>
                  <option value="DOCUMENT">Document / Receipt</option>
                  <option value="MESSAGE">Chat Excerpt</option>
                  <option value="AUDIO">Voice Recording</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
                <input
                  type="text"
                  placeholder="e.g. Photo of damp wall after inspection"
                  value={evidenceTitle}
                  onChange={(e) => setEvidenceTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Media / File URL</label>
              <input
                type="text"
                placeholder="https://... or upload link"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Notes / Context</label>
              <textarea
                rows={2}
                placeholder="Explain what this evidence proves and the exact time it was taken."
                value={evidenceNotes}
                onChange={(e) => setEvidenceNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddEvidence(false)}
                className="px-4 py-2 text-xs border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingEvidence}
                className="px-5 py-2 text-xs bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSubmittingEvidence ? 'Appending...' : 'Save to Timeline'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Chronological Evidence Timeline Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="border-b border-slate-100 pb-4 mb-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            Chronological Evidence Timeline
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Complete sequential audit trail combining contracts, versions, escrow milestones, completion proofs, and in-dispute submissions.
          </p>
        </div>

        {timeline.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            No timeline events recorded yet.
          </div>
        ) : (
          <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-8">
            {timeline.map((item, idx) => {
              const dateStr = item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Recent';
              return (
                <div key={idx} className="relative group">
                  {/* Dot on line */}
                  <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-full group-hover:scale-125 transition-transform" />

                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 transition hover:border-indigo-300 hover:shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-200/60">
                          {item.badge || item.event_type}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                      </div>
                      <span className="text-xs text-slate-400">{dateStr}</span>
                    </div>

                    <div className="text-xs font-medium text-slate-500 mb-2">
                      Actor: <span className="text-slate-700 font-semibold">{item.actor}</span>
                    </div>

                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {item.description}
                    </p>

                    {/* Media Attachments */}
                    {item.media_urls && item.media_urls.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-200/60">
                        {item.media_urls.map((url, mIdx) => (
                          <a
                            key={mIdx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-indigo-600 hover:bg-indigo-50 font-medium transition"
                          >
                            <Paperclip className="w-3.5 h-3.5" /> View Proof Attachment {mIdx + 1}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
