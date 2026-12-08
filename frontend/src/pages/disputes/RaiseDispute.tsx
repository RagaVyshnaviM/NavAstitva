import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  AlertTriangle,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  Paperclip,
  HelpCircle,
  Clock,
  Briefcase
} from 'lucide-react';
import axios from 'axios';

const DISPUTE_CATEGORIES = [
  { id: 'PAYMENT', label: 'Payment', desc: 'Disputes over escrow releases, unpaid wages, deductions or rate differences' },
  { id: 'WORK_QUALITY', label: 'Work Quality', desc: 'Work not delivered to agreed craftsmanship standards or specifications' },
  { id: 'CANCELLATION', label: 'Cancellation', desc: 'Unilateral abandonment or refusal without acceptable terms' },
  { id: 'MISREPRESENTATION', label: 'Misrepresentation', desc: 'Inaccurate skill claims, false experience, or fake job scope' },
  { id: 'CONTRACT_TERMS', label: 'Contract Terms', desc: 'Breach of deadlines, materials agreements, or safety rules' },
  { id: 'OTHER', label: 'Other', desc: 'Any other platform or field grievance requiring mediation' },
];

export const RaiseDispute: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('job_id') || '';
  const initialAgreementId = searchParams.get('agreement_id') || '';

  const [jobId, setJobId] = useState(initialJobId);
  const [agreementId, setAgreementId] = useState(initialAgreementId);
  const [category, setCategory] = useState('PAYMENT');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  
  // Evidence attachments
  const [attachments, setAttachments] = useState<Array<{ type: string; title: string; url: string }>>([]);
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceType, setEvidenceType] = useState('PHOTO');
  const [evidenceUrl, setEvidenceUrl] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successDisputeId, setSuccessDisputeId] = useState<string | null>(null);

  // Available jobs for selector
  const [jobs, setJobs] = useState<Array<any>>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setIsLoadingJobs(true);
    try {
      const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
      const res = await axios.get('/api/v1/jobs/', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (Array.isArray(res.data)) {
        setJobs(res.data);
        if (!jobId && res.data.length > 0) {
          setJobId(res.data[0].id);
        }
      }
    } catch (err) {
      console.warn('Could not auto-fetch jobs:', err);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const handleAddAttachment = () => {
    if (!evidenceTitle.trim()) {
      alert('Please provide an evidence title.');
      return;
    }
    const finalUrl = evidenceUrl.trim() || `https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80`;
    setAttachments(prev => [
      ...prev,
      { type: evidenceType, title: evidenceTitle.trim(), url: finalUrl }
    ]);
    setEvidenceTitle('');
    setEvidenceUrl('');
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId.trim()) {
      setErrorMsg('Please select or specify a Job ID.');
      return;
    }
    if (!reason.trim()) {
      setErrorMsg('Please state a brief dispute summary / reason.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Please provide a detailed description of the dispute.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
      const payload = {
        job_id: jobId,
        agreement_id: agreementId || null,
        category,
        reason,
        description,
        evidence_attachments: attachments
      };

      const res = await axios.post('/api/v1/disputes/', payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (res.data && res.data.dispute_id) {
        setSuccessDisputeId(res.data.dispute_id);
      } else {
        navigate('/employer/disputes');
      }
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to submit dispute';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successDisputeId) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Dispute Raised Successfully</h2>
        <p className="text-slate-600 mt-2">
          Dispute Case <span className="font-mono font-bold text-indigo-600">#{successDisputeId.slice(0, 8)}</span> is now <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold text-xs">OPEN</span>.
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Escrow on this agreement has been locked to protect both parties. An admin compliance officer will review your chronological evidence.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={`/disputes/${successDisputeId}`}
            className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition"
          >
            View Evidence Timeline
          </Link>
          <Link
            to="/admin/disputes"
            className="px-6 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition"
          >
            Admin Dispute Hub
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-semibold">
          <ShieldAlert className="w-3.5 h-3.5" /> Fair Mediation Engine
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="border-b border-slate-100 pb-5 mb-6">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <AlertTriangle className="w-7 h-7 text-amber-500" />
            Raise a Dispute
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Submit a formal dispute regarding a contract, escrow release, or quality defect. Both parties will be heard fairly with verified evidence.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to raise dispute</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Job Selection */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Associated Job <span className="text-rose-500">*</span>
            </label>
            {jobs.length > 0 ? (
              <select
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} (₹{j.wage_amount} • {j.trade_category || 'General'})
                  </option>
                ))}
              </select>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter Job ID (e.g. job_12345)"
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            )}
            <p className="text-xs text-slate-400 mt-1">The job contract under grievance.</p>
          </div>

          {/* Agreement ID (optional) */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Agreement / Contract ID <span className="text-xs font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. ag-8e9a2f..."
              value={agreementId}
              onChange={(e) => setAgreementId(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            <p className="text-xs text-slate-400 mt-1">If provided, this agreement's escrow funds will be locked immediately.</p>
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Dispute Category <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DISPUTE_CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`text-left p-3.5 rounded-xl border transition flex flex-col justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className={`text-sm font-semibold ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                        {cat.label}
                      </span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                    </div>
                    <span className="text-xs text-slate-500 leading-snug">{cat.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dispute Summary Reason */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Dispute Summary / Subject <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Employer withheld last milestone despite verified plastering completion"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          {/* Detailed Description */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Detailed Statement & Timeline of Events <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              placeholder="Explain clearly what was agreed, what actually occurred, dates of communication, and what specific remedy you seek (e.g. 100% escrow release, refund, replacement work)."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>

          {/* Evidence Attachments */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4 text-slate-500" /> Evidence Attachments
                </h3>
                <p className="text-xs text-slate-500">Upload photos, videos, inspection reports or chat excerpts.</p>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                {attachments.length} attached
              </span>
            </div>

            {/* List current attachments */}
            {attachments.length > 0 && (
              <div className="space-y-2 mb-4">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 font-semibold rounded uppercase">
                        {att.type}
                      </span>
                      <span className="font-medium text-slate-800">{att.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(idx)}
                      className="text-rose-500 hover:text-rose-700 font-medium ml-3"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add new attachment box */}
            <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Evidence Type</label>
                  <select
                    value={evidenceType}
                    onChange={(e) => setEvidenceType(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="PHOTO">Photo / Image</option>
                    <option value="VIDEO">Video Walkthrough</option>
                    <option value="DOCUMENT">Document / Receipt</option>
                    <option value="MESSAGE">Chat Excerpt</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Document / Proof Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Photo of finished masonry wall on North side"
                    value={evidenceTitle}
                    onChange={(e) => setEvidenceTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Media File URL <span className="text-slate-400 font-normal">(Leave blank to use verified demo media)</span>
                </label>
                <input
                  type="text"
                  placeholder="https://... or /uploads/evidence_1.jpg"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddAttachment}
                  className="px-4 py-2 bg-slate-800 text-white text-xs font-medium rounded-lg hover:bg-slate-900 transition flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5" /> Attach Evidence
                </button>
              </div>
            </div>
          </div>

          {/* Submit buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 transition flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <AlertTriangle className="w-4 h-4" />
              {isSubmitting ? 'Submitting Dispute...' : 'File Formal Dispute (OPEN)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
