import React, { useState, useEffect } from 'react';
import { 
  User, MapPin, Briefcase, IndianRupee, Globe, 
  FileText, CheckCircle2, Save, Sparkles, AlertCircle 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import api from '../../services/api';

export const WorkerProfile: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { t } = useI18n();
  const { refreshUser } = useAuth();

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/workers/profile');
      setProfile(res.data);
    } catch (err: any) {
      setError("Could not load profile details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (field: string, value: any) => {
    setProfile((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await api.put('/workers/profile', {
        full_name: profile.full_name,
        bio: profile.bio,
        village: profile.village,
        district: profile.district,
        state: profile.state,
        pincode: profile.pincode,
        preferred_work_location: profile.preferred_work_location,
        experience_years: parseInt(profile.experience_years) || 1,
        daily_wage_expected: parseFloat(profile.daily_wage_expected) || 600,
        primary_trade: profile.primary_trade,
        languages: profile.languages,
        previous_work_summary: profile.previous_work_summary,
        availability_status: profile.availability_status
      });
      setProfile(res.data);
      setSaveSuccess(true);
      await refreshUser();
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      setError("Failed to save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading worker profile..." />;
  }

  if (error && !profile) {
    return <ErrorState message={error} onRetry={fetchProfile} />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('profile')}</h1>
            <AudioButton textToRead={`Worker profile for ${profile?.full_name}. Primary trade: ${profile?.primary_trade}. Profile completion is ${profile?.profile_completion_percentage} percent.`} />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage your personal craftsmanship details, regional work preferences, and trade wage expectations.
          </p>
        </div>

        {/* Dynamic Completion Widget */}
        <div className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-forest-800 text-white flex items-center justify-center font-bold text-xs">
            {profile?.profile_completion_percentage}%
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">{t('profile_completion')}</p>
            <p className="text-[10px] text-emerald-700 font-semibold">Calculated from saved fields</p>
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-xs animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Profile saved successfully! Trust Score has been dynamically updated.</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
        
        {/* Section 1: Basic Identification */}
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-forest-700" />
            <span>Personal Information</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name (पूरा नाम) *
              </label>
              <input
                type="text"
                value={profile?.full_name || ''}
                onChange={(e) => handleChange('full_name', e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Primary Craft / Trade (मुख्य व्यवसाय) *
              </label>
              <select
                value={profile?.primary_trade || 'General Craftsman'}
                onChange={(e) => handleChange('primary_trade', e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              >
                <option value="Carpenter">Carpenter (बढ़ई / వడ్రంగి)</option>
                <option value="Electrician">Electrician (बिजली मिस्त्री / ఎలక్ట్రీషియన్)</option>
                <option value="Plumber">Plumber (प्लंबर / ప్లంబర్)</option>
                <option value="Solar Technician">Solar Technician (सोलर तकनीशियन / సోలార్ టెక్నీషియన్)</option>
                <option value="Masonry">Masonry (राजमिस्त्री / మేస్త్రీ)</option>
                <option value="Organic Farmer">Organic Farmer (जैविक किसान / సేంద్రీయ రైతు)</option>
                <option value="Handloom Weaver">Handloom Weaver (बुनकर / చేనేత కార్మికుడు)</option>
                <option value="Metal Fabricator / Welder">Metal Fabricator / Welder (वेल्डर / వెల్డర్)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Experience & Wages */}
        <div className="pt-6 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-forest-700" />
            <span>Experience & Daily Wage Expected</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Experience in Years (कार्य अनुभव)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={profile?.experience_years ?? 1}
                onChange={(e) => handleChange('experience_years', e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Expected Daily Wage (INR / Day)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="number"
                  min="200"
                  max="10000"
                  step="50"
                  value={profile?.daily_wage_expected ?? 750}
                  onChange={(e) => handleChange('daily_wage_expected', e.target.value)}
                  className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Regional Location */}
        <div className="pt-6 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-forest-700" />
            <span>Regional Location & Languages</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Village / Town (गांव / कस्बा)
              </label>
              <input
                type="text"
                value={profile?.village || ''}
                onChange={(e) => handleChange('village', e.target.value)}
                placeholder="e.g. Narsapur"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                District (जिला)
              </label>
              <input
                type="text"
                value={profile?.district || ''}
                onChange={(e) => handleChange('district', e.target.value)}
                placeholder="e.g. Medak"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                State (राज्य)
              </label>
              <input
                type="text"
                value={profile?.state || ''}
                onChange={(e) => handleChange('state', e.target.value)}
                placeholder="e.g. Telangana"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Spoken Languages (बोली जाने वाली भाषाएं)
              </label>
              <input
                type="text"
                value={profile?.languages || ''}
                onChange={(e) => handleChange('languages', e.target.value)}
                placeholder="e.g. Telugu, Hindi, English"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Preferred Work Districts / Areas
              </label>
              <input
                type="text"
                value={profile?.preferred_work_location || ''}
                onChange={(e) => handleChange('preferred_work_location', e.target.value)}
                placeholder="e.g. Medak, Sangareddy, Hyderabad Outskirts"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Bio & Work Summary */}
        <div className="pt-6 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-forest-700" />
            <span>Craftsmanship Summary & Bio</span>
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                About Your Craft (हुनर का परिचय)
              </label>
              <textarea
                rows={3}
                value={profile?.bio || ''}
                onChange={(e) => handleChange('bio', e.target.value)}
                placeholder="Describe your specializations, tools, and work ethic..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Key Past Projects Summary
              </label>
              <textarea
                rows={2}
                value={profile?.previous_work_summary || ''}
                onChange={(e) => handleChange('previous_work_summary', e.target.value)}
                placeholder="Notable village or commercial projects delivered..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>
        </div>

        {/* Submit action */}
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-8 py-3.5 bg-forest-800 hover:bg-forest-900 text-white text-sm font-bold rounded-2xl shadow-lg transition active:scale-95 disabled:opacity-50 touch-target"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving Changes..." : "Save Profile & Update Trust Score"}</span>
          </button>
        </div>

      </form>
    </div>
  );
};
