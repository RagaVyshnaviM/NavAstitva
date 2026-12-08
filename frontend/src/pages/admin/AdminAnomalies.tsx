import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ShieldAlert,
  Zap,
  TrendingDown,
  Users,
  Clock,
  CheckCircle2,
  RefreshCw,
  Search,
  ExternalLink,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import api from '../../services/api';

interface Anomaly {
  id: string;
  user_id: string;
  user_name: string;
  role: string;
  anomaly_type: 'SUDDEN_RATING_DROP' | 'FREQUENT_DISPUTES' | 'SUSPICIOUS_HIGH_RATINGS' | 'RAPID_JOB_COMPLETION' | 'COLLUSION_DETECTED';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  description: string;
  metadata: Record<string, any>;
  recommended_action: string;
  detected_at: string;
}

export const AdminAnomalies: React.FC = () => {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [filteredAnomalies, setFilteredAnomalies] = useState<Anomaly[]>([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnomalies();
  }, []);

  useEffect(() => {
    let list = anomalies;
    if (typeFilter !== 'ALL') {
      list = list.filter((a) => a.anomaly_type === typeFilter);
    }
    if (severityFilter !== 'ALL') {
      list = list.filter((a) => a.severity === severityFilter);
    }
    setFilteredAnomalies(list);
  }, [anomalies, typeFilter, severityFilter]);

  const fetchAnomalies = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/anomalies');
      if (res.data && Array.isArray(res.data.anomalies)) {
        setAnomalies(res.data.anomalies);
      }
    } catch (err) {
      console.error('Error fetching anomalies:', err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'SUDDEN_RATING_DROP':
        return <TrendingDown className="w-5 h-5 text-rose-500" />;
      case 'FREQUENT_DISPUTES':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'SUSPICIOUS_HIGH_RATINGS':
        return <Zap className="w-5 h-5 text-indigo-500" />;
      case 'RAPID_JOB_COMPLETION':
        return <Clock className="w-5 h-5 text-orange-500" />;
      case 'COLLUSION_DETECTED':
        return <Users className="w-5 h-5 text-purple-500" />;
      default:
        return <ShieldAlert className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full w-fit mb-2">
            <Zap className="w-3.5 h-3.5" /> AI Integrity & Fraud Safeguard
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Behavioral Anomaly & Collusion Detection
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time pattern analysis scanning for score pumping, rapid completion rings, retaliatory rating drops, and multi-job collusion.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchAnomalies}
            className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-200 transition flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Re-scan Anomaly Engine
          </button>
          <Link
            to="/admin/disputes"
            className="px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-xl hover:bg-indigo-700 transition"
          >
            Disputes Queue
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-400 font-medium block">Total Flags</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block">{anomalies.length}</span>
          <span className="text-xs text-slate-500 mt-0.5 block">Active behavioral warnings</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-rose-100 shadow-sm bg-gradient-to-br from-white to-rose-50/30">
          <span className="text-xs text-rose-600 font-medium block">High Severity</span>
          <span className="text-2xl font-bold text-rose-700 mt-1 block">
            {anomalies.filter((a) => a.severity === 'HIGH').length}
          </span>
          <span className="text-xs text-rose-500 mt-0.5 block">Requires immediate audit</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-purple-100 shadow-sm bg-gradient-to-br from-white to-purple-50/30">
          <span className="text-xs text-purple-600 font-medium block">Collusion Rings</span>
          <span className="text-2xl font-bold text-purple-700 mt-1 block">
            {anomalies.filter((a) => a.anomaly_type === 'COLLUSION_DETECTED').length}
          </span>
          <span className="text-xs text-purple-500 mt-0.5 block">Circular trading pairs</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-amber-100 shadow-sm bg-gradient-to-br from-white to-amber-50/30">
          <span className="text-xs text-amber-600 font-medium block">Dispute Clusters</span>
          <span className="text-2xl font-bold text-amber-700 mt-1 block">
            {anomalies.filter((a) => a.anomaly_type === 'FREQUENT_DISPUTES').length}
          </span>
          <span className="text-xs text-amber-500 mt-0.5 block">Dispute frequency spikes</span>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-xs font-semibold text-slate-400 mr-2">Filters:</span>
        {[
          { id: 'ALL', label: 'All Patterns' },
          { id: 'SUDDEN_RATING_DROP', label: 'Sudden Rating Drop' },
          { id: 'FREQUENT_DISPUTES', label: 'Frequent Disputes' },
          { id: 'SUSPICIOUS_HIGH_RATINGS', label: 'Rating Pumps' },
          { id: 'RAPID_JOB_COMPLETION', label: 'Rapid Completions' },
          { id: 'COLLUSION_DETECTED', label: 'Collusion Detection' }
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setTypeFilter(f.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              typeFilter === f.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Anomaly Alerts Feed */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-16 text-center border border-slate-200">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-500 border-t-transparent mb-3"></div>
            <p className="text-xs text-slate-500 font-medium">Running anomaly detection models across transactions...</p>
          </div>
        ) : filteredAnomalies.length === 0 ? (
          <div className="bg-white rounded-2xl p-16 text-center border border-slate-200">
            <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No Anomalies Detected</h3>
            <p className="text-xs text-slate-500 mt-1">
              All platform ratings, completion timeframes, and peer interactions are within normative variance bounds.
            </p>
          </div>
        ) : (
          filteredAnomalies.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-sm transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {getTypeIcon(item.anomaly_type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{item.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.severity === 'HIGH'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.severity} RISK
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Target Entity: <span className="font-semibold text-slate-800">{item.user_name}</span> ({item.role})
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-400">
                  Detected: {new Date(item.detected_at).toLocaleTimeString()}
                </div>
              </div>

              <p className="text-xs text-slate-700 mt-3 leading-relaxed">
                {item.description}
              </p>

              {/* Recommended Action Card */}
              <div className="mt-4 p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-amber-900 block mb-0.5">AI Recommended Action</span>
                  <span className="text-amber-800">{item.recommended_action}</span>
                </div>
                <Link
                  to="/admin/disputes"
                  className="px-3 py-1.5 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 whitespace-nowrap text-[11px] self-center"
                >
                  Audit Escrows
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
