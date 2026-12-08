import React, { useState, useEffect } from 'react';
import { 
  Wrench, Plus, Trash2, CheckCircle2, Award, 
  Sparkles, AlertCircle, Check 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { WorkerSkill } from '../../types';
import api from '../../services/api';

export const WorkerSkills: React.FC = () => {
  const [mySkills, setMySkills] = useState<WorkerSkill[]>([]);
  const [skillCatalog, setSkillCatalog] = useState<any[]>([]);
  const [selectedSkillName, setSelectedSkillName] = useState('Electrician');
  const [customSkillName, setCustomSkillName] = useState('');
  const [proficiency, setProficiency] = useState('INTERMEDIATE');
  const [expYears, setExpYears] = useState(3);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { t } = useI18n();

  const standardSkills = [
    "Electrician", "Electrical wiring", "Electrical repair",
    "Plumber", "Pipe installation", "Pipe repair",
    "Carpenter", "Furniture repair", "Wood cutting",
    "Maintenance", "Masonry", "Solar Technician",
    "Organic Farmer", "Handloom Weaver"
  ];

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [skillsRes, catalogRes] = await Promise.all([
        api.get('/skills/my-skills'),
        api.get('/skills/list')
      ]);
      setMySkills(skillsRes.data);
      setSkillCatalog(catalogRes.data);
    } catch (err: any) {
      setError("Could not load skills list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = selectedSkillName === 'CUSTOM' ? customSkillName.trim() : selectedSkillName;
    if (!finalName) return;

    setAdding(true);
    try {
      await api.post('/skills/add', {
        skill_name: finalName,
        proficiency_level: proficiency,
        years_experience: Number(expYears) || 1,
        is_custom: selectedSkillName === 'CUSTOM'
      });
      setCustomSkillName('');
      await fetchData();
    } catch (err: any) {
      setError("Failed to add skill.");
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteSkill = async (id: string) => {
    try {
      await api.delete(`/skills/${id}`);
      setMySkills(prev => prev.filter(s => s.id !== id));
    } catch (err: any) {
      console.warn(err);
    }
  };

  if (loading) {
    return <LoadingState message="Loading trade skills and certifications..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('skills')}</h1>
            <AudioButton textToRead="Select and manage your craftsmanship skills, technical specializations, and proficiency ratings." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Verified skills are matched against employer gigs and boost your AI Trust Score.
          </p>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchData} />}

      {/* Add Skill Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-forest-700" />
          <span>Add Skill / Specialization</span>
        </h3>

        <form onSubmit={handleAddSkill} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Skill Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Select Skill (कौशल चुनें)
              </label>
              <select
                value={selectedSkillName}
                onChange={(e) => setSelectedSkillName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              >
                {standardSkills.map((sk, idx) => (
                  <option key={idx} value={sk}>{sk}</option>
                ))}
                <option value="CUSTOM">+ Custom Specialization (अन्य हुनर)</option>
              </select>
            </div>

            {/* Proficiency Level */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Proficiency Level (दक्षता)
              </label>
              <select
                value={proficiency}
                onChange={(e) => setProficiency(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              >
                <option value="BEGINNER">Developing / Helper (शुरुआती)</option>
                <option value="INTERMEDIATE">Skilled Artisan (कुशल)</option>
                <option value="EXPERT">Master Craftsman (उस्ताद / विशेषज्ञ)</option>
              </select>
            </div>

            {/* Experience Years */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Years of Experience (वर्ष)
              </label>
              <input
                type="number"
                min="1"
                max="40"
                value={expYears}
                onChange={(e) => setExpYears(parseInt(e.target.value) || 1)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>

          {selectedSkillName === 'CUSTOM' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Enter Custom Craft Skill Name
              </label>
              <input
                type="text"
                value={customSkillName}
                onChange={(e) => setCustomSkillName(e.target.value)}
                placeholder="e.g. Bamboo Furniture Crafting, Pottery"
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={adding}
            className="flex items-center gap-2 px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold rounded-2xl shadow-md transition active:scale-95 disabled:opacity-50 touch-target"
          >
            <Plus className="w-4 h-4" />
            <span>{adding ? "Adding..." : "Add to My Skill Portfolio"}</span>
          </button>
        </form>
      </div>

      {/* Active Skills List */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
          Your Verified & Active Trades ({mySkills.length})
        </h3>

        {mySkills.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No specific skills registered yet. Add your trades above to start receiving matched job recommendations.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {mySkills.map((sk) => (
              <div
                key={sk.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center font-bold">
                    <Wrench className="w-5 h-5 text-forest-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {sk.skill_name || sk.custom_skill_name}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium">
                      {sk.proficiency_level} • {sk.years_experience} Years Exp
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                    {sk.verified_status}
                  </span>
                  <button
                    onClick={() => handleDeleteSkill(sk.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Remove skill"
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
