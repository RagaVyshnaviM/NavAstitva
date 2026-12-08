import React, { useState, useEffect } from 'react';
import { AdminLayout } from './AdminLayout';
import {
  Users,
  Search,
  Shield,
  Briefcase,
  UserCheck,
  UserX,
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw,
  Filter,
  Lock,
  Eye
} from 'lucide-react';

interface UserRecord {
  id: string;
  phone?: string;
  email?: string;
  role: string;
  display_name: string;
  is_active: boolean;
  is_verified: boolean;
  worker_id?: string;
  employer_id?: string;
  verification_status: string;
  primary_trade?: string;
  village?: string;
  district?: string;
  trust_score?: number;
  gram_panchayat_verified?: boolean;
  panchayat_name?: string;
  created_at?: string;
  updated_at?: string;
}

export const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [selectedRole, setSelectedRole] = useState<'ALL' | 'WORKER' | 'EMPLOYER' | 'ADMIN'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Action Modal State
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [actionType, setActionType] = useState<'SUSPEND' | 'REACTIVATE' | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedRole !== 'ALL') params.append('role', selectedRole);
      if (searchQuery.trim()) params.append('q', searchQuery.trim());

      const res = await fetch(`/api/v1/admin/users?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch users list');
      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Error loading users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [selectedRole]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleDirectVerify = async (workerId: string, name: string) => {
    try {
      const res = await fetch(`/api/v1/admin/workers/${workerId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'VERIFIED', notes: 'Admin direct identity & skill verification' })
      });
      if (!res.ok) throw new Error('Verification failed');
      setActionSuccess(`Worker '${name}' is now VERIFIED.`);
      fetchUsers();
    } catch (err: any) {
      alert(`Error verifying worker: ${err.message}`);
    }
  };

  const handlePanchayatEndorse = async (workerId: string, name: string, village?: string) => {
    try {
      const res = await fetch(`/api/v1/admin/workers/${workerId}/panchayat-endorse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sarpanch_name: 'K. Satyanarayana Sarpanch',
          sarpanch_phone: '9848022334',
          comment: `Official Gram Panchayat verified master craftsman from ${village || 'Narsapur'}.`
        })
      });
      if (!res.ok) throw new Error('Endorsement failed');
      setActionSuccess(`Gram Panchayat Sarpanch endorsement issued for '${name}'!`);
      fetchUsers();
    } catch (err: any) {
      alert(`Error endorsing worker: ${err.message}`);
    }
  };

  const handleActionConfirm = async () => {
    if (!selectedUser || !actionType) return;
    setActionLoading(true);
    try {
      const endpoint = `/api/v1/admin/users/${selectedUser.id}/${actionType === 'SUSPEND' ? 'suspend' : 'reactivate'}`;
      const token = localStorage.getItem('token');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reason: actionReason || 'Admin policy decision' })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Action failed');
      }

      setActionSuccess(`User ${selectedUser.display_name} has been ${actionType === 'SUSPEND' ? 'suspended' : 'reactivated'}.`);
      setSelectedUser(null);
      setActionType(null);
      setActionReason('');
      fetchUsers();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header & Stats summary */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-400" />
              User Account & Worker Verification Controls
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Complete administrative authority: Verify workers, issue Gram Panchayat endorsements, and manage account statuses.
            </p>
          </div>
          <button
            onClick={fetchUsers}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh List
          </button>
        </div>

        {actionSuccess && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-emerald-400 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess(null)} className="text-emerald-400 hover:text-emerald-200 text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Filter Tabs & Search Bar */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Role Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
            {(['ALL', 'WORKER', 'EMPLOYER', 'ADMIN'] as const).map((role) => (
              <button
                key={role}
                onClick={() => setSelectedRole(role)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  selectedRole === role
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-900/50'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {role === 'ALL' ? 'All Accounts' : `${role.charAt(0) + role.slice(1).toLowerCase()}s`}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, trade, village, phone..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
          </form>
        </div>

        {/* Users List Table */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
              Loading database user records...
            </div>
          ) : error ? (
            <div className="p-8 text-center text-rose-400 text-sm">
              <AlertTriangle className="w-6 h-6 mx-auto mb-2" />
              {error}
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No users matching the query were found in PostgreSQL.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3.5 px-4">User / Craftsman</th>
                    <th className="py-3.5 px-4">Role & Trade</th>
                    <th className="py-3.5 px-4">Location / Gram Panchayat</th>
                    <th className="py-3.5 px-4">Trust Score</th>
                    <th className="py-3.5 px-4">Verification</th>
                    <th className="py-3.5 px-4 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-900/40 transition">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-indigo-400 text-sm">
                            {user.display_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-white block text-sm">{user.display_name}</span>
                            <span className="text-[10px] font-mono text-slate-500">{user.phone || user.email || user.id}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            user.role === 'WORKER'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : user.role === 'EMPLOYER'
                              ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {user.role}
                          </span>
                          {user.primary_trade && (
                            <div className="text-slate-300 text-[11px] font-semibold">
                              {user.primary_trade}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 space-y-0.5">
                        <div className="text-slate-200 font-medium">
                          {user.village ? `${user.village}, ${user.district || ''}` : (user.district || 'Telangana')}
                        </div>
                        {user.role === 'WORKER' && (
                          <div className="text-amber-400 text-[10px] font-mono flex items-center gap-1">
                            🏛️ {user.panchayat_name || 'Narsapur Gram Panchayat'}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {user.role === 'WORKER' ? (
                          <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                            {user.trust_score ? Math.round(user.trust_score) : 80}/100
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">N/A</span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            user.verification_status === 'VERIFIED'
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                              : user.verification_status === 'REJECTED'
                              ? 'bg-rose-950 text-rose-400 border border-rose-800/60'
                              : 'bg-amber-950 text-amber-400 border border-amber-800/60'
                          }`}>
                            {user.verification_status || 'PENDING'}
                          </span>
                          {user.gram_panchayat_verified && (
                            <span className="block text-[9px] font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                              ✓ GP Endorsed
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-right space-x-1.5">
                        {user.worker_id && user.verification_status !== 'VERIFIED' && (
                          <button
                            onClick={() => handleDirectVerify(user.worker_id!, user.display_name)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[10px] transition inline-flex items-center gap-1 shadow-sm"
                            title="Verify worker credentials directly"
                          >
                            <CheckCircle className="w-3 h-3" />
                            Verify
                          </button>
                        )}

                        {user.worker_id && (
                          <button
                            onClick={() => handlePanchayatEndorse(user.worker_id!, user.display_name, user.village)}
                            className="px-2.5 py-1 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 rounded-lg font-bold text-[10px] transition inline-flex items-center gap-1"
                            title="Issue official Gram Panchayat Sarpanch Endorsement"
                          >
                            🏛️ Endorse GP
                          </button>
                        )}

                        {user.is_active ? (
                          <button
                            onClick={() => {
                              setSelectedUser(user);
                              setActionType('SUSPEND');
                            }}
                            className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg font-bold text-[10px] transition inline-flex items-center gap-1"
                          >
                            <UserX className="w-3 h-3" />
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedUser(user);
                              setActionType('REACTIVATE');
                            }}
                            className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg font-bold text-[10px] transition inline-flex items-center gap-1"
                          >
                            <UserCheck className="w-3 h-3" />
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Confirmation Modal */}
        {selectedUser && actionType && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${actionType === 'SUSPEND' ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Confirm Account {actionType === 'SUSPEND' ? 'Suspension' : 'Reactivation'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Target: <strong className="text-slate-200">{selectedUser.display_name}</strong> ({selectedUser.phone || selectedUser.email})
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Reason for {actionType.toLowerCase()} (Logged in audit trail):
                </label>
                <textarea
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder={`Provide administrative reason for ${actionType.toLowerCase()}ing this user...`}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    setSelectedUser(null);
                    setActionType(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleActionConfirm}
                  disabled={actionLoading}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition ${
                    actionType === 'SUSPEND'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  {actionLoading ? 'Processing...' : `Confirm ${actionType}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
