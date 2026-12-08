import React, { useState, useEffect } from 'react';
import { 
  FileCheck, Upload, Trash2, CheckCircle2, AlertCircle, 
  Clock, Shield, Sparkles, FileText, Image as ImageIcon, Video 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { EvidenceItem } from '../../types';
import api from '../../services/api';

export const WorkerEvidence: React.FC = () => {
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>([]);
  const [breakdown, setBreakdown] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [type, setType] = useState('CERTIFICATE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const { t } = useI18n();

  const fetchEvidenceData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statusRes] = await Promise.all([
        api.get('/evidence/list'),
        api.get('/evidence/status-breakdown')
      ]);
      setEvidenceList(listRes.data);
      setBreakdown(statusRes.data);
    } catch (err: any) {
      setError("Could not load evidence records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvidenceData();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !title.trim()) {
      setError("Please select a file and enter a title.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('type', type);
      formData.append('title', title.trim());
      if (description) formData.append('description', description.trim());

      await api.post('/evidence/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSelectedFile(null);
      setTitle('');
      setDescription('');
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 4000);
      await fetchEvidenceData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "File upload failed. Supported types: PDF, JPG, PNG, MP4 up to 25MB.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/evidence/${id}`);
      await fetchEvidenceData();
    } catch (err: any) {
      console.warn(err);
    }
  };

  if (loading) {
    return <LoadingState message="Loading verification records and documents..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('evidence')}</h1>
            <AudioButton textToRead="Upload skill certificates, trade licenses, or work photos. All documents undergo SHA256 digital verification and field inspection to boost your Trust Score." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Verifiable digital evidence & certificates • Anomaly protection & audit trail
          </p>
        </div>

        <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-forest-700" />
          <span>Tamper-Evident Storage</span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchEvidenceData} />}

      {/* 5-Step Visual Status Overview Cards */}
      {breakdown && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
            {t('verification_overview')}
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            
            {/* Identity */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Identity</span>
              <h4 className="font-extrabold text-sm text-slate-900 mt-1">
                {breakdown.identity?.status === 'VERIFIED' ? 'Verified' : (breakdown.identity?.status === 'UNDER_REVIEW' ? 'Under Review' : 'Pending Upload')}
              </h4>
              <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full ${
                breakdown.identity?.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {breakdown.identity?.status === 'VERIFIED' ? 'Verified ID' : 'Pending Check'}
              </span>
            </div>

            {/* Documents */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Documents</span>
              <h4 className="font-extrabold text-sm text-slate-900 mt-1">
                {(breakdown.documents?.verified_count !== undefined && breakdown.documents?.verified_count !== null) ? breakdown.documents.verified_count : 0} Verified
              </h4>
              <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full ${
                (breakdown.documents?.verified_count || 0) > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
              }`}>
                {(breakdown.documents?.verified_count || 0) > 0 ? 'NSDC Valid' : 'No Certificates'}
              </span>
            </div>

            {/* Work Evidence */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Work Proofs</span>
              <h4 className="font-extrabold text-sm text-slate-900 mt-1">
                {(breakdown.work_evidence?.verified_count !== undefined && breakdown.work_evidence?.verified_count !== null) ? breakdown.work_evidence.verified_count : 0} Verified
              </h4>
              <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full ${
                (breakdown.work_evidence?.verified_count || 0) > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
              }`}>
                {(breakdown.work_evidence?.verified_count || 0) > 0 ? 'Photo Hash Check' : 'No Photos'}
              </span>
            </div>

            {/* Assessment */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Assessment</span>
              <h4 className="font-extrabold text-sm text-slate-900 mt-1">
                {breakdown.assessment?.status === 'COMPLETED' ? 'Completed' : 'Pending'}
              </h4>
              <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full ${
                breakdown.assessment?.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {breakdown.assessment?.status === 'COMPLETED' ? 'Passed Quiz' : 'Not Taken'}
              </span>
            </div>

            {/* Human Verification */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Coordinator</span>
              <h4 className="font-extrabold text-sm text-slate-900 mt-1">
                {breakdown.human_verification?.status === 'VERIFIED' ? 'Field Checked' : 'Pending Inspection'}
              </h4>
              <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-full ${
                breakdown.human_verification?.status === 'VERIFIED' ? 'bg-purple-100 text-purple-800' : 'bg-slate-200 text-slate-700'
              }`}>
                {breakdown.human_verification?.status === 'VERIFIED' ? 'Panchayat Endorsed' : 'Awaiting Review'}
              </span>
            </div>

          </div>
        </div>
      )}

      {/* Upload Form */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-forest-700" />
          <span>{t('upload_evidence_title')}</span>
        </h3>

        {uploadSuccess && (
          <div className="mb-4 p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>Document submitted! Digital SHA-256 fingerprint registered and sent for review.</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                {t('doc_type')}
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              >
                <option value="CERTIFICATE">Vocational Certificate / NSDC (प्रमाणपत्र)</option>
                <option value="WORK_PHOTO">Work Site Photo (काम की फ़ोटो)</option>
                <option value="WORK_VIDEO">Demonstration Video (वीडियो)</option>
                <option value="ID_PROOF">Simulated Identity Proof (पहचान पत्र)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Document Title (शीर्षक) *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. ITI Carpentry Trade Certificate"
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Description / Notes (विवरण)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 1-year training certification in advanced timber joints"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Choose File (PDF, JPG, PNG, MP4 up to 25MB)
            </label>
            <input
              type="file"
              accept="image/*,application/pdf,video/*"
              onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
              required
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-forest-800 file:text-white hover:file:bg-forest-900 cursor-pointer"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="flex items-center gap-2 px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold rounded-2xl shadow-md transition active:scale-95 disabled:opacity-50 touch-target"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? t('upload_progress') : t('submit_proof')}</span>
          </button>
        </form>
      </div>

      {/* Submitted Evidence List */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
          Submitted Proofs & Verification History ({evidenceList.length})
        </h3>

        {evidenceList.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No documents uploaded yet.</p>
        ) : (
          <div className="space-y-3">
            {evidenceList.map((item) => (
              <div
                key={item.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center shrink-0">
                    {item.file_type.includes('pdf') ? <FileText className="w-5 h-5 text-forest-700" /> : <ImageIcon className="w-5 h-5 text-forest-700" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                    <p className="text-slate-500 mt-0.5">{item.description}</p>
                    
                    {item.ai_flagged_for_review && (
                      <p className="text-amber-800 font-semibold mt-1 flex items-center gap-1 text-[11px]">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        <span>{t('ai_anomaly_flag')}</span>
                      </p>
                    )}

                    {item.review_comment && (
                      <p className="text-forest-900 font-medium mt-1 bg-white p-2 rounded-xl border border-slate-200">
                        <span className="font-bold">Reviewer ({item.reviewer || 'Inspector'}):</span> {item.review_comment}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    item.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-900' : (item.status === 'REJECTED' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900')
                  }`}>
                    {item.status}
                  </span>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                    title="Delete evidence"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
