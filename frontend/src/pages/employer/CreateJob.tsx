import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {
  Briefcase, IndianRupee, MapPin, Calendar, Clock, AlertTriangle,
  CheckCircle2, Sparkles, ArrowRight, ShieldCheck, Tag, HelpCircle
} from 'lucide-react';

export const CreateJob: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    trade_category: 'Carpenter',
    required_skills: ['wood joint'],
    skill_input: '',
    location_village: '',
    location_district: 'Warangal',
    location_state: 'Telangana',
    wage_amount: 700,
    wage_type: 'DAILY',
    vacancies: 1,
    duration_days: 3,
    start_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    urgency: 'NORMAL',
    min_experience_years: 2,
    preferred_availability: 'AVAILABLE',
    status: 'OPEN'
  });

  const [benchmark, setBenchmark] = useState<{
    min: number;
    max: number;
    explanation: string;
    isBelow: boolean;
  }>({
    min: 650,
    max: 950,
    explanation: 'Recommended wage for Carpenter (Experienced) is ₹650 – ₹950/day.',
    isBelow: false
  });

  const trades = [
    'Carpenter', 'Electrician', 'Plumber', 'Mason',
    'Painter', 'Welder', 'Blacksmith', 'Potter',
    'Weaver', 'Agriculture Worker', 'General Craftsman'
  ];

  const suggestedSkillsMap: Record<string, string[]> = {
    'Carpenter': ['wood joint', 'furniture polishing', 'cabinet making', 'door framing'],
    'Electrician': ['MCB', 'circuit breaker', 'electrical wiring', 'conduit pipe'],
    'Plumber': ['pipe threading', 'pipe joint', 'submersible pump', 'drainage installation'],
    'Mason': ['brick laying', 'plastering', 'concrete mixing', 'tile fitting'],
    'Painter': ['wall priming', 'distemper painting', 'exterior weather coat', 'varnishing'],
    'Welder': ['arc welding', 'gas cutting', 'metal fabrication', 'grill installation']
  };

  // Fetch / compute live fair wage benchmark whenever trade, experience, or wage changes
  useEffect(() => {
    const fetchBenchmark = async () => {
      try {
        const res = await api.get('/employer/wage-recommendation', {
          params: {
            trade_category: formData.trade_category,
            experience_years: formData.min_experience_years,
            proposed_wage: formData.wage_amount
          }
        });
        setBenchmark({
          min: res.data.recommended_wage_min,
          max: res.data.recommended_wage_max,
          explanation: res.data.explanation,
          isBelow: res.data.is_below_benchmark
        });
      } catch (e) {
        // Fallback calculation
        const isBelow = formData.wage_amount < 650;
        setBenchmark({
          min: 650,
          max: 950,
          explanation: `Regional baseline for ${formData.trade_category} is ₹650 – ₹950/day.`,
          isBelow
        });
      }
    };
    fetchBenchmark();
  }, [formData.trade_category, formData.min_experience_years, formData.wage_amount]);

  const addSkill = () => {
    if (formData.skill_input.trim() && !formData.required_skills.includes(formData.skill_input.trim())) {
      setFormData({
        ...formData,
        required_skills: [...formData.required_skills, formData.skill_input.trim()],
        skill_input: ''
      });
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      required_skills: formData.required_skills.filter(s => s !== skill)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.title.trim()) {
      setError('Please provide a descriptive job title.');
      return;
    }

    if (formData.required_skills.length === 0) {
      setError('Please select or specify at least one required trade skill.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/employer/jobs', {
        title: formData.title,
        description: formData.description,
        trade_category: formData.trade_category,
        required_skills: formData.required_skills,
        location_village: formData.location_village || undefined,
        location_district: formData.location_district,
        location_state: formData.location_state,
        wage_amount: Number(formData.wage_amount),
        wage_type: formData.wage_type,
        vacancies: Number(formData.vacancies),
        duration_days: Number(formData.duration_days),
        start_date: new Date(formData.start_date).toISOString(),
        status: formData.status,
        urgency: formData.urgency,
        min_experience_years: Number(formData.min_experience_years),
        preferred_availability: formData.preferred_availability
      });

      const { job_id } = res.data;
      navigate(`/employer/jobs/${job_id}/matches`);
    } catch (err: any) {
      console.error('Job creation failed', err);
      setError(err.response?.data?.detail || 'Failed to post job. Please verify your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
              <Briefcase className="w-3.5 h-3.5" />
              Verified Job Creation
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Create New Job Requisition
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Specify trade requirements, receive explainable AI worker rankings, and ensure fair pay benchmarks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Step 1 of 2: Job Requisition</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Basic Job Details */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600" />
            Basic Role & Project Description
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Job Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Master Wood Restoration & Cabinet Jointing"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Trade Category *</label>
              <select
                value={formData.trade_category}
                onChange={(e) => setFormData({ ...formData, trade_category: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              >
                {trades.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Urgency Level</label>
              <select
                value={formData.urgency}
                onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              >
                <option value="NORMAL">Normal (Start in next 1-3 days)</option>
                <option value="URGENT">Urgent (Immediate start needed)</option>
                <option value="HIGH">High Priority</option>
                <option value="LOW">Low (Flexible schedule)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Project Scope / Description *</label>
              <textarea
                required
                rows={3}
                placeholder="Describe project requirements, material availability, and expectations..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              />
            </div>
          </div>
        </div>

        {/* Required Skills & Terminology */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Tag className="w-4 h-4 text-indigo-600" />
            Specific Skills & Domain Terminology
          </h2>
          <p className="text-xs text-slate-500">
            Select verified technical skill standards (e.g. MCB, pipe threading, wood joint) so our AI matching engine accurately scores worker proficiencies.
          </p>

          <div className="flex flex-wrap gap-2 mb-3">
            {formData.required_skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  className="w-4 h-4 rounded-full hover:bg-indigo-200 text-indigo-600 flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Type a skill and click Add..."
              value={formData.skill_input}
              onChange={(e) => setFormData({ ...formData, skill_input: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); }}}
              className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600"
            />
            <button
              type="button"
              onClick={addSkill}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 cursor-pointer"
            >
              Add Skill
            </button>
          </div>

          {/* Suggested Domain Skills */}
          {suggestedSkillsMap[formData.trade_category] && (
            <div className="pt-2">
              <span className="text-[11px] font-semibold text-slate-400">Quick Suggested Skills: </span>
              <div className="inline-flex flex-wrap gap-1.5 mt-1">
                {suggestedSkillsMap[formData.trade_category].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      if (!formData.required_skills.includes(s)) {
                        setFormData({ ...formData, required_skills: [...formData.required_skills, s] });
                      }
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 font-medium cursor-pointer transition"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Location & Experience Requirements */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600" />
            Project Site Location & Candidate Requirements
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">State *</label>
              <input
                type="text"
                required
                value={formData.location_state}
                onChange={(e) => setFormData({ ...formData, location_state: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">District *</label>
              <input
                type="text"
                required
                value={formData.location_district}
                onChange={(e) => setFormData({ ...formData, location_district: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Village / Mandal</label>
              <input
                type="text"
                placeholder="e.g. Parkal"
                value={formData.location_village}
                onChange={(e) => setFormData({ ...formData, location_village: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Min Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={40}
                value={formData.min_experience_years}
                onChange={(e) => setFormData({ ...formData, min_experience_years: Number(e.target.value) })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Expected Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={formData.duration_days}
                onChange={(e) => setFormData({ ...formData, duration_days: Number(e.target.value) })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Start Date</label>
              <input
                type="date"
                required
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>
        </div>

        {/* FAIR WAGE RECOMMENDATION SECTION */}
        <div className="bg-white border-2 border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Fair Wage Recommendation Engine
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Payment Budget & Fair Wage Benchmark
              </h2>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400">SIH 2026 Fair Wage AI</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Employer Budget (₹ / Day) *
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="number"
                  required
                  min={100}
                  step={50}
                  value={formData.wage_amount}
                  onChange={(e) => setFormData({ ...formData, wage_amount: Number(e.target.value) })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-lg font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Total Estimated Commitment: ₹{(formData.wage_amount * formData.duration_days * formData.vacancies).toLocaleString()} (held in Escrow)
              </p>
            </div>

            {/* Benchmark Display Card */}
            <div className={`p-4 rounded-2xl border transition-all ${
              benchmark.isBelow
                ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Recommended Regional Fair Wage
                </span>
                <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-white/80">
                  ₹{benchmark.min} – ₹{benchmark.max}
                </span>
              </div>
              
              <div className="text-xs space-y-1">
                <div className="flex justify-between font-semibold">
                  <span>Employer Budget:</span>
                  <span>₹{formData.wage_amount}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Regional Fair Wage:</span>
                  <span>₹{benchmark.min} – ₹{benchmark.max}</span>
                </div>
              </div>

              <p className="text-[11px] mt-2 opacity-90 leading-tight">
                {benchmark.explanation}
              </p>
            </div>
          </div>

          {/* Warning Banner if below benchmark */}
          {benchmark.isBelow && (
            <div className="p-4 rounded-2xl bg-amber-100/80 border border-amber-300 text-amber-900 text-xs flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  ⚠️ Your proposed budget is below the recommended regional range.
                </p>
                <p className="mt-0.5 text-amber-800">
                  Workers may take longer to accept or decline your proposal. You can proceed with posting, but offering at least ₹{benchmark.min} will increase applicant interest by ~80%.
                </p>
              </div>
            </div>
          )}

          {!benchmark.isBelow && (
            <div className="p-3.5 rounded-2xl bg-emerald-100/60 border border-emerald-300 text-emerald-900 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="font-medium">
                ✅ Your proposed budget meets or exceeds regional fair wage standards for this trade.
              </span>
            </div>
          )}
        </div>

        {/* Publication Status & Submit */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-slate-700">Requisition Status:</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-600"
            >
              <option value="OPEN">Publish Immediately (OPEN)</option>
              <option value="DRAFT">Save as Requisition Draft (DRAFT)</option>
            </select>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('/employer/jobs')}
              className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 sm:flex-none px-6 py-3.5 rounded-2xl font-bold text-xs sm:text-sm bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Publish Job & Run AI Matching</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};
export default CreateJob;
