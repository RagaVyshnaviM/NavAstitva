import React, { useState, useEffect } from 'react';
import { 
  Image as ImageIcon, Plus, Briefcase, Calendar, 
  MapPin, CheckCircle2, Star, Upload, Trash2, Video 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { WorkHistoryItem } from '../../types';
import api from '../../services/api';

export const WorkerPortfolio: React.FC = () => {
  const [workHistories, setWorkHistories] = useState<WorkHistoryItem[]>([]);
  const [portfolioItems, setPortfolioItems] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillName, setSkillName] = useState('General Craftsman');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { t } = useI18n();

  const fetchPortfolioData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [histRes, itemsRes] = await Promise.all([
        api.get('/portfolio/work-history'),
        api.get('/portfolio/items')
      ]);
      setWorkHistories(histRes.data);
      setPortfolioItems(itemsRes.data);
    } catch (err: any) {
      setError("Could not load portfolio.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolioData();
  }, []);

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !title) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', title);
      if (description) formData.append('description', description);
      formData.append('skill_name', skillName);

      await api.post('/portfolio/items/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSelectedFile(null);
      setTitle('');
      setDescription('');
      await fetchPortfolioData();
    } catch (err: any) {
      setError("Failed to add project photo.");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading work portfolio and verified history..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('portfolio')}</h1>
            <AudioButton textToRead="Your craftsmanship portfolio and verified work history. Showcase past projects to rural contractors and households." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Verified completed projects • Craftsmanship showcase & client reviews
          </p>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchPortfolioData} />}

      {/* Upload Project Photo Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-forest-700" />
          <span>Upload New Work Project Photo / Video</span>
        </h3>

        <form onSubmit={handleAddProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Project Name (काम का नाम) *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Teakwood Main Entrance Door"
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Skill / Trade Used
              </label>
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g. Carpenter, Solar Technician"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Project Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Handcrafted 8-foot double door with traditional carving"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Choose Work Photo (JPG, PNG)
            </label>
            <input
              type="file"
              accept="image/*,video/*"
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
            <Plus className="w-4 h-4" />
            <span>{uploading ? "Uploading Project..." : "Add to Work Showcase"}</span>
          </button>
        </form>
      </div>

      {/* Verified Work History Timeline */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
          Verified Work History ({workHistories.length})
        </h3>

        {workHistories.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Completed platform jobs automatically populate into your verified work history timeline.
          </p>
        ) : (
          <div className="space-y-4">
            {workHistories.map((wh) => (
              <div 
                key={wh.id}
                className="p-5 bg-slate-50 rounded-3xl border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-slate-900 text-sm">{wh.project_title}</h4>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px]">
                      Verified Completion
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium mt-1">
                    Client: <span className="font-bold text-slate-800">{wh.employer_name}</span> • Skill: <span className="font-bold text-forest-800">{wh.skill_used}</span>
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-forest-700" />
                      {wh.location || "Regional"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-forest-700" />
                      {wh.duration}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-1">
                  <div className="flex items-center gap-1 text-amber-600 font-bold text-sm">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span>{wh.rating_score.toFixed(1)} / 5.0</span>
                  </div>
                  <p className="font-black text-slate-900 text-sm">₹{wh.payment_received.toLocaleString()} Paid</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
