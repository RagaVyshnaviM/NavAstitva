import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Camera, CheckCircle, AlertTriangle, RefreshCw, Upload,
  FileText, Calendar, ArrowLeft, Sparkles
} from 'lucide-react';

const API = 'http://127.0.0.1:8000/api/v1';

export const WorkerCompleteJob: React.FC = () => {
  const { id: jobId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const agreementId = searchParams.get('agreement');
  const navigate = useNavigate();

  const [notes, setNotes] = useState('');
  const [completionDate, setCompletionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [job, setJob] = useState<any>(null);

  const token = localStorage.getItem('navastitva_token') || localStorage.getItem('token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};


  useEffect(() => {
    if (jobId) {
      axios.get(`${API}/jobs/${jobId}`, { headers })
        .then(r => setJob(r.data))
        .catch(() => {});
    }
  }, [jobId]);

  const addPhotoUrl = () => {
    // In real: upload file and get URL. For demo, simulate a photo URL.
    const demoUrl = `https://navastitva.demo/evidence/photo_${Date.now()}.jpg`;
    setPhotoUrls(prev => [...prev, demoUrl]);
  };

  const removePhoto = (index: number) => {
    setPhotoUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreementId) {
      setError('No agreement ID. Please go back and try again.');
      return;
    }
    if (notes.trim().length < 10) {
      setError('Please provide at least 10 characters of completion notes.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await axios.post(
        `${API}/agreements/${agreementId}/submit-completion`,
        {
          completion_notes: notes,
          photo_urls: photoUrls,
          video_url: videoUrl || null,
          completion_date: completionDate,
        },
        { headers }
      );
      setSuccess(true);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed to submit completion. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="text-green-600" size={40} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">Completion Submitted!</h2>
        <p className="text-gray-600 mb-2">
          Your work completion has been submitted successfully.
        </p>
        <p className="text-gray-500 text-sm mb-6">
          The employer will review your submission and approve it. Once approved, the payment will be released to you.
        </p>
        <div className="bg-indigo-50 rounded-xl p-4 mb-6 text-left">
          <p className="text-sm font-semibold text-indigo-800 mb-2">Next Steps:</p>
          <ol className="text-sm text-indigo-700 space-y-1 list-decimal list-inside">
            <li>Employer reviews your completion evidence</li>
            <li>Employer approves completion</li>
            <li>Employer releases payment from escrow</li>
            <li>Payment credited to your account ✓</li>
          </ol>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate('/worker/agreements')}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold"
          >
            View My Agreements
          </button>
          <button
            onClick={() => navigate('/worker/earnings')}
            className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-xl font-semibold"
          >
            View Earnings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 mb-6 text-sm font-medium"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles size={24} />
          <h1 className="text-2xl font-bold">Submit Work Completion</h1>
        </div>
        <p className="text-purple-200">
          {job ? `Job: ${job.title}` : `Job ID: ${jobId}`}
        </p>
        <p className="text-purple-200 text-sm mt-1">
          Agreement: <span className="font-mono text-xs">{agreementId?.slice(0, 16)}...</span>
        </p>
      </div>

      {/* Important Note */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-amber-800 text-sm mb-6">
        <strong>⚠️ Before you submit:</strong> Make sure you have truly completed all the work described in the agreement scope. Once submitted, the employer will review your evidence.
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-2">
          <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Completion Notes */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <FileText size={16} className="text-indigo-500" />
            Completion Notes *
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={5}
            placeholder="Describe what work you completed, any challenges faced, materials used, and any relevant details the employer should know..."
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            required
          />
          <p className="text-xs text-gray-400 mt-1">{notes.length} characters (minimum 10)</p>
        </div>

        {/* Completion Date */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <Calendar size={16} className="text-indigo-500" />
            Completion Date
          </label>
          <input
            type="date"
            value={completionDate}
            onChange={e => setCompletionDate(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Photo Evidence */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <Camera size={16} className="text-indigo-500" />
            Completion Photos
            <span className="text-xs text-gray-400 font-normal">(demo: simulated upload)</span>
          </label>

          <div className="space-y-2">
            {photoUrls.map((url, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2">
                  <Camera size={16} className="text-green-600" />
                  <span className="text-sm text-green-700 truncate max-w-xs">Photo {i + 1} (Simulated)</span>
                </div>
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  className="text-red-500 hover:text-red-700 text-xs"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addPhotoUrl}
            className="mt-3 flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-indigo-300 text-indigo-600 rounded-xl hover:bg-indigo-50 text-sm font-medium w-full justify-center"
          >
            <Upload size={16} />
            Add Photo Evidence (Demo)
          </button>
          <p className="text-xs text-gray-400 mt-2">
            In production, this would upload real photos. For demo, clicking "Add Photo" simulates a successful upload.
          </p>
        </div>

        {/* Optional Video */}
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Video Evidence URL <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            type="url"
            value={videoUrl}
            onChange={e => setVideoUrl(e.target.value)}
            placeholder="https://video-link-to-your-work..."
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || notes.trim().length < 10}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold text-base hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <RefreshCw size={20} className="animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <CheckCircle size={20} />
              Submit Work Completion
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default WorkerCompleteJob;
