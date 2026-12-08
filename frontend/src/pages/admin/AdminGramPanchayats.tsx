import React, { useState, useEffect } from 'react';
import { AdminLayout } from './AdminLayout';
import {
  Building2,
  Users,
  Award,
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  Phone,
  MapPin,
  Calendar,
  FileText,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import api from '../../services/api';

interface GramPanchayat {
  id: string;
  panchayat_name: string;
  mandal: string;
  district: string;
  state: string;
  sarpanch_name: string;
  sarpanch_phone: string;
  status: string;
  mou_signed_date: string;
  registered_workers_count: number;
  verified_workers_count: number;
  notes: string;
}

interface WorkerSimple {
  id: string;
  display_name: string;
  worker_id?: string;
  primary_trade?: string;
  village?: string;
  district?: string;
  verification_status: string;
  gram_panchayat_verified: boolean;
}

export const AdminGramPanchayats: React.FC = () => {
  const [panchayats, setPanchayats] = useState<GramPanchayat[]>([]);
  const [workers, setWorkers] = useState<WorkerSimple[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');

  // New Panchayat Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPanchayat, setNewPanchayat] = useState({
    panchayat_name: '',
    mandal: '',
    district: 'Medak',
    sarpanch_name: '',
    sarpanch_phone: '',
    notes: ''
  });

  // Endorse Worker Modal
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('');
  const [sarpanchNameInput, setSarpanchNameInput] = useState('K. Satyanarayana Sarpanch');
  const [sarpanchPhoneInput, setSarpanchPhoneInput] = useState('9848022334');
  const [endorsementComment, setEndorsementComment] = useState('Official Gram Panchayat verified master craftsman.');
  const [showEndorseModal, setShowEndorseModal] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [gpRes, usersRes] = await Promise.all([
        api.get('/admin/gram-panchayats'),
        api.get('/admin/users?role=WORKER')
      ]);

      if (Array.isArray(gpRes.data)) setPanchayats(gpRes.data);
      if (Array.isArray(usersRes.data)) setWorkers(usersRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load Gram Panchayat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreatePanchayat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPanchayat.panchayat_name || !newPanchayat.sarpanch_name) {
      alert('Please fill out Gram Panchayat Name and Sarpanch Name.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post('/admin/gram-panchayats', newPanchayat);
      if (res.data && res.data.success) {
        setSuccessMsg(`Gram Panchayat '${newPanchayat.panchayat_name}' tied up successfully!`);
        setShowAddModal(false);
        setNewPanchayat({
          panchayat_name: '',
          mandal: '',
          district: 'Medak',
          sarpanch_name: '',
          sarpanch_phone: '',
          notes: ''
        });
        fetchData();
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create Gram Panchayat tie-up.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndorseWorker = async () => {
    if (!selectedWorkerId) {
      alert('Please select a worker to endorse.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.post(`/admin/workers/${selectedWorkerId}/panchayat-endorse`, {
        sarpanch_name: sarpanchNameInput,
        sarpanch_phone: sarpanchPhoneInput,
        comment: endorsementComment
      });

      if (res.data && res.data.success) {
        setSuccessMsg(`Gram Panchayat Sarpanch endorsement issued successfully! Worker is now VERIFIED.`);
        setShowEndorseModal(false);
        setSelectedWorkerId('');
        fetchData();
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to issue Gram Panchayat endorsement.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredPanchayats = panchayats.filter((gp) => {
    const matchesSearch =
      gp.panchayat_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      gp.sarpanch_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      gp.mandal.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDistrict = selectedDistrict === 'ALL' || gp.district === selectedDistrict;
    return matchesSearch && matchesDistrict;
  });

  const totalRegistered = panchayats.reduce((sum, gp) => sum + gp.registered_workers_count, 0);
  const totalVerified = panchayats.reduce((sum, gp) => sum + gp.verified_workers_count, 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-950 border border-slate-800 p-6 rounded-2xl">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
              <Building2 className="w-4 h-4 text-amber-400" /> Rural Governance & Panchayat Tie-Ups
            </div>
            <h1 className="text-2xl font-extrabold text-white">Gram Panchayat Institutional Registry</h1>
            <p className="text-xs text-slate-400 mt-1">
              Official Gram Panchayat MoUs, Sarpanch Endorsement Seals, and Village Craftsman Verification Network across Telangana.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowEndorseModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-amber-900/40"
            >
              <Award className="w-4 h-4" />
              Issue Sarpanch Endorsement
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-900/40"
            >
              <Plus className="w-4 h-4" />
              Add Panchayat Tie-Up
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-emerald-400 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-200 underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Tied-Up Gram Panchayats</span>
              <Building2 className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="text-2xl font-black text-white">{panchayats.length}</div>
            <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> 100% MoU Active Status
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Village Craftsmen Enrolled</span>
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-white">{totalRegistered}</div>
            <div className="text-[10px] text-slate-400 font-mono">Across Medak & Sangareddy</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Sarpanch Verified Craftsmen</span>
              <Award className="w-5 h-5 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-amber-400">{totalVerified}</div>
            <div className="text-[10px] text-amber-300 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Official Gram Panchayat Verified Seal
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Districts & Mandals</span>
              <MapPin className="w-5 h-5 text-purple-400" />
            </div>
            <div className="text-2xl font-black text-white">3 Districts</div>
            <div className="text-[10px] text-purple-300 font-mono">Medak, Sangareddy, Siddipet</div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
            {['ALL', 'Medak', 'Sangareddy', 'Siddipet'].map((district) => (
              <button
                key={district}
                onClick={() => setSelectedDistrict(district)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  selectedDistrict === district
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {district === 'ALL' ? 'All Districts' : district}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Gram Panchayat or Sarpanch..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Gram Panchayat Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full p-12 text-center text-slate-400 text-sm">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
              Loading Gram Panchayat partnerships...
            </div>
          ) : filteredPanchayats.length === 0 ? (
            <div className="col-span-full p-12 text-center text-slate-500 text-sm">
              No Gram Panchayat tie-ups found.
            </div>
          ) : (
            filteredPanchayats.map((gp) => (
              <div
                key={gp.id}
                className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-4 shadow-xl transition relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-white text-base leading-tight">
                          {gp.panchayat_name}
                        </h3>
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-indigo-400" />
                          {gp.mandal} Mandal, {gp.district}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      {gp.status}
                    </span>
                  </div>

                  <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-500">Gram Sarpanch:</span>
                      <strong className="text-white font-semibold">{gp.sarpanch_name}</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-500">Official Phone:</span>
                      <span className="font-mono text-indigo-400">{gp.sarpanch_phone}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-500">MoU Signed Date:</span>
                      <span className="font-mono text-slate-400">{gp.mou_signed_date}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-3 italic line-clamp-2">
                    "{gp.notes}"
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Registered Craftsmen</span>
                    <span className="text-sm font-bold text-white">
                      <strong className="text-emerald-400">{gp.verified_workers_count} Verified</strong> / {gp.registered_workers_count} Total
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSarpanchNameInput(gp.sarpanch_name);
                      setSarpanchPhoneInput(gp.sarpanch_phone);
                      setShowEndorseModal(true);
                    }}
                    className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl font-bold text-xs transition flex items-center gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Endorse Worker
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal 1: Add Gram Panchayat Tie-Up */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleCreatePanchayat} className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-white font-bold text-lg">
                  <Building2 className="w-5 h-5 text-indigo-400" />
                  Add New Gram Panchayat Partnership
                </div>
                <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Gram Panchayat Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chegunta Gram Panchayat"
                    value={newPanchayat.panchayat_name}
                    onChange={(e) => setNewPanchayat({ ...newPanchayat, panchayat_name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Mandal *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chegunta"
                      value={newPanchayat.mandal}
                      onChange={(e) => setNewPanchayat({ ...newPanchayat, mandal: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">District *</label>
                    <select
                      value={newPanchayat.district}
                      onChange={(e) => setNewPanchayat({ ...newPanchayat, district: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-indigo-500"
                    >
                      <option value="Medak">Medak</option>
                      <option value="Sangareddy">Sangareddy</option>
                      <option value="Siddipet">Siddipet</option>
                      <option value="Nizamabad">Nizamabad</option>
                      <option value="Karimnagar">Karimnagar</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Sarpanch Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Sarpanch Full Name"
                      value={newPanchayat.sarpanch_name}
                      onChange={(e) => setNewPanchayat({ ...newPanchayat, sarpanch_name: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Official Sarpanch Phone *</label>
                    <input
                      type="text"
                      required
                      placeholder="Phone number"
                      value={newPanchayat.sarpanch_phone}
                      onChange={(e) => setNewPanchayat({ ...newPanchayat, sarpanch_phone: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Partnership Notes / MoU Details</label>
                  <textarea
                    rows={2}
                    placeholder="Details about partnership scope and village craftsman registry..."
                    value={newPanchayat.notes}
                    onChange={(e) => setNewPanchayat({ ...newPanchayat, notes: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold"
                >
                  {actionLoading ? 'Saving...' : 'Register Gram Panchayat Tie-Up'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Modal 2: Issue Sarpanch Endorsement */}
        {showEndorseModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-white font-bold text-lg">
                  <Award className="w-5 h-5 text-amber-400" />
                  Issue Gram Panchayat Endorsement
                </div>
                <button type="button" onClick={() => setShowEndorseModal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Select Registered Worker *</label>
                  <select
                    value={selectedWorkerId}
                    onChange={(e) => setSelectedWorkerId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-amber-500"
                  >
                    <option value="">-- Choose Worker Profile --</option>
                    {workers.map((w) => (
                      <option key={w.worker_id || w.id} value={w.worker_id || w.id}>
                        {w.display_name} ({w.primary_trade || 'Craftsman'}) - {w.verification_status}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Gram Sarpanch Name</label>
                  <input
                    type="text"
                    value={sarpanchNameInput}
                    onChange={(e) => setSarpanchNameInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Sarpanch Contact Phone</label>
                  <input
                    type="text"
                    value={sarpanchPhoneInput}
                    onChange={(e) => setSarpanchPhoneInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Endorsement Comment / Seal</label>
                  <textarea
                    rows={3}
                    value={endorsementComment}
                    onChange={(e) => setEndorsementComment(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEndorseModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEndorseWorker}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold"
                >
                  {actionLoading ? 'Endorsing...' : 'Issue GP Verified Badge'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
