import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  AlertCircle, ShieldAlert, PlusCircle, CheckCircle2,
  Clock, X, ArrowRight, HelpCircle
} from 'lucide-react';

interface DisputeItem {
  id: string;
  job_id: string;
  job_title: string;
  reason: string;
  description: string;
  status: string;
  resolution_notes?: string;
  created_at: string;
}

export const EmployerDisputes: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [jobs, setJobs] = useState<Array<{ id: string; title: string }>>([]);

  const [formData, setFormData] = useState({
    job_id: '',
    reason: 'Non-attendance / Abandonment of site',
    description: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/employer/disputes');
      setDisputes(res.data);
    } catch (err) {
      console.error('Failed to load disputes', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await api.get('/employer/jobs');
      setJobs(res.data.map((j: any) => ({ id: j.id, title: j.title })));
      if (res.data.length > 0) {
        setFormData(prev => ({ ...prev, job_id: res.data[0].id }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDisputes();
    fetchJobs();
  }, []);

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.description.trim()) return;
    setSubmitting(true);

    try {
      const res = await api.post('/employer/disputes', formData);
      setNotice(res.data.message || 'Dispute lodged successfully.');
      setShowModal(false);
      setFormData(prev => ({ ...prev, description: '' }));
      await fetchDisputes();
      setTimeout(() => setNotice(null), 5000);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to lodge dispute.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldAlert className="w-3.5 h-3.5" />
              Dispute Resolution & Fair Arbitration
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Disputes & Mediation Support
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              NavAstitva rural grievance council provides neutral arbitration and protects escrow funds against non-performance.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-rose-600/20 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Raise New Dispute</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="font-bold">{notice}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Disputes List */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Active Grievance Cases</h2>

        {loading ? (
          <div className="py-12 text-center">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Retrieving arbitration cases...</p>
          </div>
        ) : disputes.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">Zero Open Disputes</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
              All active contracts and craftsman engagements are in good standing.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {disputes.map((d) => (
              <div key={d.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    d.status === 'OPEN' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {d.status}
                  </span>
                  <span className="text-xs text-slate-400">{new Date(d.created_at).toLocaleDateString()}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">{d.reason}</h4>
                <p className="text-xs text-slate-600">{d.description}</p>
                {d.resolution_notes && (
                  <div className="p-3 rounded-xl bg-indigo-50 text-indigo-900 text-xs mt-2">
                    <strong>Mediation Resolution:</strong> {d.resolution_notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RAISE DISPUTE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-scale-up space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                  Platform Arbitration
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Lodge Project Grievance
                </h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRaiseDispute} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Related Job *</label>
                <select
                  value={formData.job_id}
                  onChange={(e) => setFormData({ ...formData, job_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-600"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>{j.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Dispute *</label>
                <select
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-600"
                >
                  <option value="Non-attendance / Abandonment of site">Non-attendance / Abandonment of site</option>
                  <option value="Quality below technical specifications">Quality below technical specifications</option>
                  <option value="Violation of agreed start date">Violation of agreed start date</option>
                  <option value="Safety standard violation">Safety standard violation</option>
                  <option value="Other grievance">Other grievance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Explanation *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe what occurred, dates, and what resolution you seek..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Grievance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default EmployerDisputes;
