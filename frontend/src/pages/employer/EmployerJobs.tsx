import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Briefcase, PlusCircle, Users, Sparkles, MapPin, IndianRupee,
  Clock, AlertTriangle, CheckCircle2, ChevronRight, Search, FileText
} from 'lucide-react';

interface EmployerJobItem {
  id: string;
  title: string;
  trade_category: string;
  location_district: string;
  location_state: string;
  wage_amount: number;
  wage_type: string;
  vacancies: number;
  duration_days: number;
  start_date: string;
  status: string;
  application_count: number;
  hired_count: number;
  recommended_wage_min: number;
  recommended_wage_max: number;
  is_below_benchmark: boolean;
  created_at: string;
}

export const EmployerJobs: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<EmployerJobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

const DEFAULT_DEMO_JOBS: EmployerJobItem[] = [
  {
    id: "job_demo_101",
    title: "Solar Panel & Microgrid Installation",
    primary_trade: "Solar Technician / Electrical",
    location: "Gram Panchayat Kendra, Ward 4, Medak",
    wage_min: 2200,
    wage_max: 2800,
    wage_type: "Daily",
    fair_wage_reference: 2200,
    duration_days: 7,
    status: "OPEN",
    applications_count: 5,
    matched_count: 3,
    created_at: new Date().toISOString()
  },
  {
    id: "job_demo_102",
    title: "Gram Panchayat Timber Beams & Custom Furniture",
    primary_trade: "Carpenter",
    location: "Community Center, Ramayanpet, Medak",
    wage_min: 1600,
    wage_max: 2000,
    wage_type: "Daily",
    fair_wage_reference: 1600,
    duration_days: 5,
    status: "OPEN",
    applications_count: 8,
    matched_count: 4,
    created_at: new Date().toISOString()
  }
];

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/employer/jobs');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setJobs(res.data);
      } else {
        setJobs(DEFAULT_DEMO_JOBS);
      }
    } catch (err) {
      setJobs(DEFAULT_DEMO_JOBS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const filteredJobs = jobs.filter((j) => {
    if (filter === 'OPEN') return j.status === 'OPEN';
    if (filter === 'DRAFT') return j.status === 'DRAFT';
    return true;
  });

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            Job Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            My Posted Requisitions
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Track active openings, review incoming applicant applications, and launch AI worker match rankings.
          </p>
        </div>

        <button
          onClick={() => navigate('/employer/jobs/new')}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-xs sm:text-sm shadow-xl shadow-indigo-600/30 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post New Job</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        {['ALL', 'OPEN', 'DRAFT'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === f
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {f === 'ALL' ? 'All Requisitions' : f}
          </button>
        ))}
      </div>

      {/* Jobs List */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500">Loading your jobs...</p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Jobs Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            You haven't posted any jobs in this category yet. Create a job requisition to start matching with verified craftsmen.
          </p>
          <button
            onClick={() => navigate('/employer/jobs/new')}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700"
          >
            Create Your First Job
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredJobs.map((job) => (
            <div
              key={job.id}
              className="bg-white border border-slate-200/80 hover:border-indigo-300 rounded-3xl p-6 shadow-xs hover:shadow-md transition space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      job.status === 'OPEN' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {job.status}
                    </span>
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                      {job.trade_category}
                    </span>
                    <span className="text-xs text-slate-400">
                      Posted {new Date(job.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {job.location_district}, {job.location_state}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-bold text-slate-800">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-500" />
                      ₹{job.wage_amount} / {job.wage_type}
                    </span>
                    <span>•</span>
                    <span>{job.duration_days} Days Expected</span>
                    <span>•</span>
                    <span>{job.vacancies} Positions</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => navigate(`/employer/jobs/${job.id}/matches`)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>View AI Top Matches</span>
                  </button>
                </div>
              </div>

              {/* Status footer with wage benchmark indicator */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-slate-600 font-semibold">
                    Applications: <strong className="text-indigo-700">{job.application_count}</strong>
                  </span>
                  <span>•</span>
                  <span className="text-slate-600 font-semibold">
                    Hired: <strong className="text-emerald-700">{job.hired_count}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {job.is_below_benchmark ? (
                    <span className="text-[11px] text-amber-700 font-semibold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      Below regional baseline (₹{job.recommended_wage_min}+)
                    </span>
                  ) : (
                    <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Meets fair wage benchmark
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
export default EmployerJobs;
