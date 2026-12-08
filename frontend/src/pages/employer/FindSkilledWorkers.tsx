import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {
  Search, MapPin, Star, ShieldCheck, CheckCircle2,
  Award, Briefcase, Eye, UserPlus, Scale, Sparkles
} from 'lucide-react';

interface WorkerCard {
  id: string;
  full_name: string;
  primary_trade: string;
  experience_years: number;
  village?: string;
  district?: string;
  state?: string;
  daily_wage_expected: number;
  availability_status: string;
  trust_score: number;
  badge_level: string;
  avg_rating: number;
  completed_jobs: number;
  skills: string[];
}

export const FindSkilledWorkers: React.FC = () => {
  const navigate = useNavigate();
  const [workers, setWorkers] = useState<WorkerCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrade, setSelectedTrade] = useState('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  const trades = ['ALL', 'Carpenter', 'Electrician', 'Plumber', 'Mason', 'Painter', 'Welder', 'Agriculture Worker'];

const DEFAULT_DEMO_WORKERS: WorkerCard[] = [
  {
    id: "wrk_demo_303",
    full_name: "Ramesh Kumar",
    primary_trade: "Solar Technician / Electrical",
    experience_years: 7,
    village: "Narsapur",
    district: "Medak",
    state: "Telangana",
    daily_wage_expected: 2500,
    availability_status: "AVAILABLE",
    trust_score: 92,
    badge_level: "PLATINUM",
    avg_rating: 4.9,
    completed_jobs: 12,
    skills: ["Solar Array Mounting", "Microgrid Wiring", "Net-Metering Sync", "Zero-Voltage Safety"]
  },
  {
    id: "wrk_demo_304",
    full_name: "Suresh Patel",
    primary_trade: "Master Carpenter",
    experience_years: 9,
    village: "Ramayanpet",
    district: "Medak",
    state: "Telangana",
    daily_wage_expected: 1800,
    availability_status: "AVAILABLE",
    trust_score: 88,
    badge_level: "GOLD",
    avg_rating: 4.8,
    completed_jobs: 19,
    skills: ["Mortise & Tenon", "Timber Beams", "Custom Cabinetry", "Roof Framing"]
  },
  {
    id: "wrk_demo_305",
    full_name: "Venkat Rao",
    primary_trade: "Plumber",
    experience_years: 6,
    village: "Sangareddy",
    district: "Medak",
    state: "Telangana",
    daily_wage_expected: 1500,
    availability_status: "AVAILABLE",
    trust_score: 85,
    badge_level: "GOLD",
    avg_rating: 4.7,
    completed_jobs: 14,
    skills: ["CPVC Pressure Pipe", "P-Trap Installation", "Submersible Pumps", "Sanitary Traps"]
  },
  {
    id: "wrk_demo_306",
    full_name: "Anand Sharma",
    primary_trade: "Mason",
    experience_years: 11,
    village: "Zaheerabad",
    district: "Medak",
    state: "Telangana",
    daily_wage_expected: 1600,
    availability_status: "AVAILABLE",
    trust_score: 90,
    badge_level: "PLATINUM",
    avg_rating: 4.9,
    completed_jobs: 22,
    skills: ["RCC Slab Work", "Plastering", "Brick Laying", "Foundation Curing"]
  }
];

  const fetchWorkers = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (selectedTrade && selectedTrade !== 'ALL') queryParams.append('trade', selectedTrade);
      if (selectedDistrict && selectedDistrict !== 'ALL') queryParams.append('district', selectedDistrict);
      if (searchQuery && searchQuery.trim()) queryParams.append('q', searchQuery.trim());

      const res = await api.get(`/employer/workers?${queryParams.toString()}`);
      if (Array.isArray(res.data) && res.data.length > 0) {
        setWorkers(res.data.map((m: any) => ({
          id: m.id || m.worker_id,
          full_name: m.full_name,
          primary_trade: m.primary_trade,
          experience_years: m.experience_years,
          village: m.village,
          district: m.district,
          state: m.state,
          daily_wage_expected: m.daily_wage_expected,
          availability_status: m.availability_status,
          trust_score: m.trust_score,
          badge_level: m.badge_level,
          avg_rating: m.avg_rating,
          completed_jobs: m.completed_jobs,
          skills: Array.isArray(m.skills) ? m.skills : [m.primary_trade]
        })));
      } else {
        setWorkers(DEFAULT_DEMO_WORKERS);
      }
    } catch (err) {
      setWorkers(DEFAULT_DEMO_WORKERS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, [selectedTrade, selectedDistrict, searchQuery]);

  const toggleCompare = (id: string) => {
    if (selectedForCompare.includes(id)) {
      setSelectedForCompare(selectedForCompare.filter(w => w !== id));
    } else {
      if (selectedForCompare.length >= 4) {
        alert('You can select up to 4 candidates for comparison.');
        return;
      }
      setSelectedForCompare([...selectedForCompare, id]);
    }
  };

  const filtered = workers.filter((w) => {
    const matchQuery = !searchQuery || 
      w.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.primary_trade.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.skills && w.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchTrade = selectedTrade === 'ALL' || w.primary_trade.toLowerCase() === selectedTrade.toLowerCase();
    return matchQuery && matchTrade;
  });

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
              <Search className="w-3.5 h-3.5" />
              Talent Discovery
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Find Skilled Rural Craftsmen
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Search vetted artisans across Telangana and regional clusters with verified Trust Scores and competency badges.
            </p>
          </div>

          {selectedForCompare.length >= 2 && (
            <button
              onClick={() => navigate(`/employer/compare?workers=${selectedForCompare.join(',')}`)}
              className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 flex items-center gap-2 cursor-pointer animate-pulse"
            >
              <Scale className="w-4 h-4" />
              <span>Compare Selected ({selectedForCompare.length})</span>
            </button>
          )}
        </div>

        {/* Search & Filters Bar */}
        <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search by craftsman name, trade, or technical skill (e.g. wood joint, circuit breaker)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
          </div>

          <select
            value={selectedTrade}
            onChange={(e) => setSelectedTrade(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:border-indigo-600"
          >
            {trades.map((t) => (
              <option key={t} value={t}>{t === 'ALL' ? 'All Trade Categories' : t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Workers Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500">Searching craftsman registry...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
          <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Craftsmen Matching Filter</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try resetting your search query or trade filter to browse all available artisans.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((w) => {
            const isSelected = selectedForCompare.includes(w.id);

            return (
              <div
                key={w.id}
                className={`bg-white border rounded-3xl p-6 shadow-xs hover:shadow-md transition space-y-4 flex flex-col justify-between ${
                  isSelected ? 'border-indigo-600 ring-2 ring-indigo-600/20' : 'border-slate-200/80 hover:border-indigo-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-800 font-extrabold text-lg flex items-center justify-center shrink-0">
                        {w.full_name[0]}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{w.full_name}</h3>
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full inline-block mt-0.5">
                          {w.primary_trade}
                        </span>
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleCompare(w.id)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer mt-1"
                      title="Select for comparison"
                    />
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{w.village ? `${w.village}, ` : ''}{w.district}, {w.state}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span>Experience: <strong className="text-slate-800">{w.experience_years} Years</strong></span>
                      <span className="text-amber-600 font-bold flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {w.avg_rating} ({w.completed_jobs} Jobs)
                      </span>
                    </div>
                  </div>

                  {/* Skills badges */}
                  <div className="flex flex-wrap gap-1.5 pt-3">
                    {w.skills.slice(0, 3).map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Trust Score:</span>
                    <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {Math.round(w.trust_score)} / 100 ({w.badge_level})
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => navigate(`/employer/worker/${w.id}`)}
                      className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Profile</span>
                    </button>

                    <button
                      onClick={() => navigate(`/employer/worker/${w.id}`)}
                      className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Hire Candidate</span>
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
export default FindSkilledWorkers;
