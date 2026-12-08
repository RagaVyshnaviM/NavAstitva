import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  UserCheck,
  Search,
  Filter,
  DollarSign,
  Briefcase,
  FileText,
  Eye,
  ChevronRight,
  Split,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import api from '../../services/api';

interface DisputeItem {
  id: string;
  job_id: string;
  job_title: string;
  agreement_id?: string;
  agreement_amount: number;
  category: string;
  reason: string;
  description: string;
  status: string;
  timeline_status: string;
  raised_by: { id: string; name: string; role: string };
  against: { id: string; name: string; role: string };
  evidence_count: number;
  admin_decision?: string;
  created_at: string;
}

export const AdminDisputes: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [filteredDisputes, setFilteredDisputes] = useState<DisputeItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Selected dispute modal for actions
  const [selectedDispute, setSelectedDispute] = useState<any>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Action form state
  const [actionType, setActionType] = useState('RELEASE_ESCROW_TO_WORKER');
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [requestEvidenceNotes, setRequestEvidenceNotes] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'DETAILS' | 'RESOLVE' | 'REQUEST_EVIDENCE' | 'REJECT'>('DETAILS');

  useEffect(() => {
    fetchDisputes();
  }, []);

  useEffect(() => {
    let result = disputes;
    if (statusFilter !== 'ALL') {
      result = result.filter((d) => d.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (d) =>
          d.reason.toLowerCase().includes(q) ||
          d.job_title.toLowerCase().includes(q) ||
          d.raised_by.name.toLowerCase().includes(q) ||
          d.against.name.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q)
      );
    }
    setFilteredDisputes(result);
  }, [disputes, statusFilter, searchQuery]);

  const fetchDisputes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/disputes/');
      if (Array.isArray(res.data)) {
        setDisputes(res.data);
      }
    } catch (err) {
      console.error('Error fetching disputes:', err);
    } finally {
      setLoading(false);
    }
  };

  const openDisputeModal = async (disputeId: string) => {
    setModalLoading(true);
    try {
      const res = await api.get(`/disputes/${disputeId}`);
      setSelectedDispute(res.data);
      setActiveTab('DETAILS');
      setResolutionNotes('');
    } catch (err) {
      alert('Could not load dispute details');
    } finally {
      setModalLoading(false);
    }
  };

  const handleAssignReview = async () => {
    if (!selectedDispute) return;
    setIsProcessing(true);
    try {
      await api.post(`/disputes/${selectedDispute.id}/assign-review`, {});
      alert('Review assigned! Status changed to UNDER_REVIEW.');
      openDisputeModal(selectedDispute.id);
      fetchDisputes();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to assign review');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNotes.trim()) {
      alert('Please explain the administrative findings in Resolution Notes.');
      return;
    }
    setIsProcessing(true);
    try {
      await api.post(`/disputes/${selectedDispute.id}/resolve`, {
        action: actionType,
        resolution_notes: resolutionNotes,
        split_ratio: splitRatio
      });
      alert('Dispute resolved successfully. Escrow updated and trust scores recalibrated.');
      openDisputeModal(selectedDispute.id);
      fetchDisputes();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to resolve dispute');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRequestEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestEvidenceNotes.trim()) {
      alert('Please specify what evidence is missing.');
      return;
    }
    setIsProcessing(true);
    try {
      await api.post(`/disputes/${selectedDispute.id}/request-evidence?notes=${encodeURIComponent(requestEvidenceNotes)}`, {});
      alert('Evidence request recorded on timeline.');
      setRequestEvidenceNotes('');
      openDisputeModal(selectedDispute.id);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to request evidence');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectNotes.trim()) {
      alert('Please state the grounds for rejecting this claim.');
      return;
    }
    setIsProcessing(true);
    try {
      await api.post(`/disputes/${selectedDispute.id}/reject?notes=${encodeURIComponent(rejectNotes)}`, {});
      alert('Dispute dismissed as REJECTED.');
      setRejectNotes('');
      openDisputeModal(selectedDispute.id);
      fetchDisputes();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to reject dispute');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-600 bg-rose-50 px-3 py-1 rounded-full w-fit mb-2">
            <ShieldAlert className="w-3.5 h-3.5" /> Administrative Compliance & Mediation
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Admin Dispute Review Hub
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Resolve contract breaches, escrow freezes, and deliverable quality claims with chronological evidence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/anomalies"
            className="px-4 py-2 bg-amber-500 text-white font-semibold text-xs rounded-xl hover:bg-amber-600 transition flex items-center gap-1.5 shadow-xs"
          >
            <AlertTriangle className="w-4 h-4" /> AI Anomaly Detection
          </Link>
          <Link
            to="/disputes/new"
            className="px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-xl hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-xs"
          >
            Raise Demo Dispute
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Status Pill Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by ID, party or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Disputes Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent mb-2"></div>
            <p className="text-xs text-slate-500">Loading dispute cases...</p>
          </div>
        ) : filteredDisputes.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-emerald-400" />
            <p className="font-semibold text-sm text-slate-700">No Disputes in this filter</p>
            <p className="text-xs text-slate-400 mt-0.5">Platform compliance standing is clear.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Case / Category</th>
                  <th className="p-4">Job & Contract</th>
                  <th className="p-4">Claimant</th>
                  <th className="p-4">Counterparty</th>
                  <th className="p-4">Escrow Value</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDisputes.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4">
                      <div className="font-mono text-slate-400 font-semibold">#{d.id.slice(0, 8)}</div>
                      <div className="font-bold text-slate-900 mt-0.5 max-w-[200px] truncate">{d.reason}</div>
                      <span className="inline-block mt-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded font-semibold text-[10px] uppercase">
                        {d.category}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-slate-800">{d.job_title}</div>
                      {d.agreement_id ? (
                        <span className="text-slate-400 text-[11px]">Agmt #{d.agreement_id.slice(0, 6)}</span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Direct Job</span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800">{d.raised_by.name}</div>
                      <div className="text-slate-400 capitalize">{d.raised_by.role.toLowerCase()}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800">{d.against.name}</div>
                      <div className="text-slate-400 capitalize">{d.against.role.toLowerCase()}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-emerald-700 font-mono">
                        ₹{d.agreement_amount ? d.agreement_amount.toLocaleString() : '0'}
                      </div>
                      <div className="text-[10px] text-slate-400">{d.evidence_count} proofs attached</div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold text-[10px] inline-block ${
                          d.status === 'OPEN'
                            ? 'bg-amber-100 text-amber-800'
                            : d.status === 'UNDER_REVIEW'
                            ? 'bg-blue-100 text-blue-800'
                            : d.status === 'RESOLVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {d.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/disputes/${d.id}`}
                          className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-medium"
                          title="View Public Timeline"
                        >
                          <Clock className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => openDisputeModal(d.id)}
                          className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold flex items-center gap-1"
                        >
                          Admin Review <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Action / Detail Drawer Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400">
                  <span>DISPUTE #{selectedDispute.id.slice(0, 8)}</span>
                  <span>•</span>
                  <span className="text-indigo-600 uppercase">{selectedDispute.category}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{selectedDispute.reason}</h2>
              </div>
              <button
                onClick={() => setSelectedDispute(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-200 bg-white px-5 gap-4 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('DETAILS')}
                className={`py-3 border-b-2 transition ${
                  activeTab === 'DETAILS'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Case Overview & Evidence
              </button>
              <button
                onClick={() => setActiveTab('RESOLVE')}
                className={`py-3 border-b-2 transition ${
                  activeTab === 'RESOLVE'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Execute Resolution Actions
              </button>
              <button
                onClick={() => setActiveTab('REQUEST_EVIDENCE')}
                className={`py-3 border-b-2 transition ${
                  activeTab === 'REQUEST_EVIDENCE'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Request Evidence
              </button>
              <button
                onClick={() => setActiveTab('REJECT')}
                className={`py-3 border-b-2 transition ${
                  activeTab === 'REJECT'
                    ? 'border-rose-600 text-rose-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Reject Case
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 text-xs space-y-6">
              {activeTab === 'DETAILS' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-slate-400 block mb-0.5">Current Status</span>
                      <span className="font-bold text-slate-800">{selectedDispute.status}</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-slate-400 block mb-0.5">Escrow at Stake</span>
                      <span className="font-bold text-emerald-700">₹{selectedDispute.payment_amount?.toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-slate-400 block mb-0.5">Claimant</span>
                      <span className="font-bold text-slate-800">{selectedDispute.raised_by?.name}</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl">
                      <span className="text-slate-400 block mb-0.5">Counterparty</span>
                      <span className="font-bold text-slate-800">{selectedDispute.against?.name}</span>
                    </div>
                  </div>

                  {selectedDispute.status === 'OPEN' && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between">
                      <div>
                        <p className="font-bold text-amber-900">Case is currently unassigned</p>
                        <p className="text-amber-700 mt-0.5">Move to UNDER_REVIEW to take formal ownership of mediation.</p>
                      </div>
                      <button
                        onClick={handleAssignReview}
                        disabled={isProcessing}
                        className="px-4 py-2 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700"
                      >
                        {isProcessing ? 'Assigning...' : 'Assign Review'}
                      </button>
                    </div>
                  )}

                  <div>
                    <h4 className="font-bold text-slate-800 mb-1">Grievance Statement</h4>
                    <p className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 leading-relaxed">
                      {selectedDispute.description}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">
                      Timeline & Chronological Records ({selectedDispute.timeline?.length || 0})
                    </h4>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-2">
                      {selectedDispute.timeline?.map((t: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800">{t.title}</span>
                            <span className="text-[10px] text-slate-400">
                              {t.timestamp ? new Date(t.timestamp).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <p className="text-slate-600 text-[11px] mt-0.5">{t.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* RESOLUTION ACTIONS TAB */}
              {activeTab === 'RESOLVE' && (
                <form onSubmit={handleResolve} className="space-y-5">
                  <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl">
                    <h4 className="font-bold text-indigo-900 mb-1">Dispute Resolution Options</h4>
                    <p className="text-indigo-700 text-xs">
                      Choose an escrow execution model. The smart contract state machine will immediately release/refund simulation funds and adjust the parties' Trust Scores.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="font-semibold text-slate-800 block">Select Resolution Outcome</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { id: 'RELEASE_ESCROW_TO_WORKER', title: 'Release Escrow to Worker', desc: '100% of escrow disbursed to worker. Upheld for worker.' },
                        { id: 'REFUND_EMPLOYER', title: 'Refund Employer', desc: '100% of escrow refunded to employer. Upheld for employer.' },
                        { id: 'SPLIT_PAYMENT', title: 'Split Payment (Compromise)', desc: 'Custom percentage split between worker and employer.' },
                        { id: 'CANCEL_CONTRACT', title: 'Cancel Contract', desc: 'Void contract terms and cancel ongoing obligations.' }
                      ].map((opt) => (
                        <label
                          key={opt.id}
                          className={`p-3 border rounded-xl cursor-pointer block transition ${
                            actionType === opt.id
                              ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="actionType"
                              value={opt.id}
                              checked={actionType === opt.id}
                              onChange={(e) => setActionType(e.target.value)}
                              className="text-indigo-600"
                            />
                            <span className="font-bold text-slate-800">{opt.title}</span>
                          </div>
                          <span className="block text-slate-500 text-[11px] mt-1 ml-5">{opt.desc}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {actionType === 'SPLIT_PAYMENT' && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="flex justify-between font-semibold text-slate-800">
                        <span>Worker Share: {Math.round(splitRatio * 100)}%</span>
                        <span>Employer Refund: {Math.round((1 - splitRatio) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="0.9"
                        step="0.05"
                        value={splitRatio}
                        onChange={(e) => setSplitRatio(parseFloat(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  )}

                  <div>
                    <label className="font-semibold text-slate-800 block mb-1">
                      Administrative Findings & Resolution Notes <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Detail the conclusive evidence analyzed and reason for this ruling..."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition disabled:opacity-50"
                  >
                    {isProcessing ? 'Executing Resolution...' : 'Confirm Resolution & Recalibrate Trust Scores'}
                  </button>
                </form>
              )}

              {/* REQUEST EVIDENCE TAB */}
              {activeTab === 'REQUEST_EVIDENCE' && (
                <form onSubmit={handleRequestEvidence} className="space-y-4">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                    <h4 className="font-bold text-blue-900 mb-1">Request Additional Documentation</h4>
                    <p className="text-blue-700 text-xs">
                      Send a notice to both parties requiring specific supplementary proof (e.g. higher-res photos, measurement drawings, GPS checks).
                    </p>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-800 block mb-1">Required Evidence Details</label>
                    <textarea
                      rows={4}
                      placeholder="Specify exactly what proof is requested and the deadline..."
                      value={requestEvidenceNotes}
                      onChange={(e) => setRequestEvidenceNotes(e.target.value)}
                      className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-2.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isProcessing ? 'Sending...' : 'Post Evidence Request to Timeline'}
                  </button>
                </form>
              )}

              {/* REJECT TAB */}
              {activeTab === 'REJECT' && (
                <form onSubmit={handleReject} className="space-y-4">
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
                    <h4 className="font-bold text-rose-900 mb-1">Dismiss Dispute as Unfounded / Frivolous</h4>
                    <p className="text-rose-700 text-xs">
                      Rejection closes the case without escrow deduction. The active contract will resume normal lifecycle.
                    </p>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-800 block mb-1">Rejection Grounds</label>
                    <textarea
                      rows={4}
                      placeholder="Explain why this claim lacks standing or evidence..."
                      value={rejectNotes}
                      onChange={(e) => setRejectNotes(e.target.value)}
                      className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-2.5 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 disabled:opacity-50"
                  >
                    {isProcessing ? 'Rejecting...' : 'Formally Reject Dispute'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
