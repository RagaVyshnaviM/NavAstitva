import React, { useState, useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  BellRing,
  Navigation,
  Save,
  UserCheck
} from 'lucide-react';

export const WorkerAvailability: React.FC = () => {
  const [status, setStatus] = useState<'AVAILABLE_NOW' | 'AVAILABLE_FROM' | 'NOT_AVAILABLE' | 'BUSY'>('AVAILABLE_NOW');
  const [availableFromDate, setAvailableFromDate] = useState('');
  const [maxDistance, setMaxDistance] = useState(25);
  const [preferredLocation, setPreferredLocation] = useState('Medak District, Telangana');
  const [preferredTrades, setPreferredTrades] = useState<string[]>(['Electrical', 'Plumbing']);
  const [tradeInput, setTradeInput] = useState('');

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    // Fetch current worker profile availability from backend
    const token = localStorage.getItem('token');
    fetch('/api/v1/workers/me', {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          if (data.availability_status) setStatus(data.availability_status as any);
          if (data.available_from_date) setAvailableFromDate(data.available_from_date.split('T')[0]);
          if (data.max_travel_distance_km) setMaxDistance(data.max_travel_distance_km);
          if (data.district && data.state) setPreferredLocation(`${data.district}, ${data.state}`);
        }
      })
      .catch(err => console.warn('Failed to load profile availability:', err));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/workers/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          availability_status: status,
          available_from_date: status === 'AVAILABLE_FROM' ? availableFromDate : null,
          max_travel_distance_km: maxDistance
        })
      });

      if (!res.ok) throw new Error('Failed to update availability');
      setSuccessMsg('Your work availability & preferred location parameters have been updated!');
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const addTrade = () => {
    if (tradeInput.trim() && !preferredTrades.includes(tradeInput.trim())) {
      setPreferredTrades([...preferredTrades, tradeInput.trim()]);
      setTradeInput('');
    }
  };

  const removeTrade = (trade: string) => {
    setPreferredTrades(preferredTrades.filter(t => t !== trade));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-forest-900 to-forest-800 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider">
              Matching Preference Engine
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Worker Work Availability & Distance Settings</h1>
          <p className="text-sm text-emerald-100 max-w-xl">
            Configure your active status, travel radius, and preferred locations. Matching engine uses these to match you with employers.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-emerald-800 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-xs text-emerald-700 underline font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Configuration Form */}
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm">
        {/* Status Selection Grid */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            Current Work Availability Status:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* AVAILABLE_NOW */}
            <button
              type="button"
              onClick={() => setStatus('AVAILABLE_NOW')}
              className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 ${
                status === 'AVAILABLE_NOW'
                  ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
              }`}
            >
              <div className={`p-2 rounded-xl ${status === 'AVAILABLE_NOW' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 text-sm block">AVAILABLE NOW</span>
                <span className="text-xs text-slate-500 block mt-0.5">Ready to accept immediate local job offers.</span>
              </div>
            </button>

            {/* AVAILABLE_FROM */}
            <button
              type="button"
              onClick={() => setStatus('AVAILABLE_FROM')}
              className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 ${
                status === 'AVAILABLE_FROM'
                  ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
              }`}
            >
              <div className={`p-2 rounded-xl ${status === 'AVAILABLE_FROM' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 text-sm block">AVAILABLE FROM DATE</span>
                <span className="text-xs text-slate-500 block mt-0.5">Specify future date when you are free.</span>
              </div>
            </button>

            {/* BUSY */}
            <button
              type="button"
              onClick={() => setStatus('BUSY')}
              className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 ${
                status === 'BUSY'
                  ? 'border-amber-600 bg-amber-50/50 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
              }`}
            >
              <div className={`p-2 rounded-xl ${status === 'BUSY' ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 text-sm block">BUSY (Active Work)</span>
                <span className="text-xs text-slate-500 block mt-0.5">Currently engaged on a job contract. Restores automatically upon completion.</span>
              </div>
            </button>

            {/* NOT_AVAILABLE */}
            <button
              type="button"
              onClick={() => setStatus('NOT_AVAILABLE')}
              className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 ${
                status === 'NOT_AVAILABLE'
                  ? 'border-rose-600 bg-rose-50/50 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
              }`}
            >
              <div className={`p-2 rounded-xl ${status === 'NOT_AVAILABLE' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 text-sm block">NOT AVAILABLE</span>
                <span className="text-xs text-slate-500 block mt-0.5">Excludes you from job matching until status is updated.</span>
              </div>
            </button>
          </div>
        </div>

        {/* Date picker if AVAILABLE_FROM */}
        {status === 'AVAILABLE_FROM' && (
          <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-2xl">
            <label className="block text-xs font-bold text-indigo-900 mb-1">
              Select Availability Date:
            </label>
            <input
              type="date"
              value={availableFromDate}
              onChange={(e) => setAvailableFromDate(e.target.value)}
              className="px-4 py-2 bg-white border border-indigo-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
        )}

        {/* Travel Distance Slider */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-forest-700" />
              Maximum Travel Distance:
            </label>
            <span className="text-sm font-extrabold text-forest-800 font-mono bg-forest-50 px-3 py-1 rounded-xl border border-forest-200">
              {maxDistance} KM Radius
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-forest-700"
          />
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>5 KM (Local Village)</span>
            <span>25 KM (District Cluster)</span>
            <span>100 KM (Inter-District)</span>
          </div>
        </div>

        {/* Preferred Locations */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-forest-700" />
            Preferred Work Location / District:
          </label>
          <input
            type="text"
            value={preferredLocation}
            onChange={(e) => setPreferredLocation(e.target.value)}
            placeholder="e.g. Medak, Sangareddy, Telangana"
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-forest-700"
          />
        </div>

        {/* 30-Day Reminder Notice Box */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
          <BellRing className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <strong className="font-bold block text-sm">30-Day Availability Reminder Enabled</strong>
            <p>
              NavAstitva will send you a periodic SMS/notification every 30 days to re-verify your active availability status and ensure rural employers reach you seamlessly.
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white font-bold text-sm rounded-2xl shadow-lg transition flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Updating Settings...' : 'Save Availability & Location Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
