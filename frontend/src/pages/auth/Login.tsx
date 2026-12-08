import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Phone, Lock, Sparkles, ArrowRight, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import api from '../../services/api';

export const Login: React.FC = () => {
  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp');
  const [phone, setPhone] = useState('9876543210');
  const [otpCode, setOtpCode] = useState('');
  const [password, setPassword] = useState('Demo@123');
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtpNotice, setDemoOtpNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { loginWithOTP, loginWithPassword } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/otp/send', { phone, purpose: 'LOGIN' });
      setOtpSent(true);
      setDemoOtpNotice(`Demo OTP: ${res.data.demo_otp} (Auto-ready)`);
      setOtpCode(res.data.demo_otp); // Auto-fill for seamless instant demo!
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      await loginWithOTP(phone, otpCode, undefined, "WORKER");
      navigate('/worker/dashboard');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Invalid OTP code. Please use 123456.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const userObj = await loginWithPassword(phone, password);
      // Role-based redirect
      const role = (userObj as any)?.role || localStorage.getItem('navastitva_user')
        ? JSON.parse(localStorage.getItem('navastitva_user') || '{}')?.role
        : 'WORKER';
      if (role === 'EMPLOYER') navigate('/employer/dashboard');
      else if (role === 'ADMIN') navigate('/admin/dashboard');
      else navigate('/worker/dashboard');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Invalid login credentials. Use Demo@123");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoWorker = async () => {
    setPhone('9876543210');
    setPassword('Demo@123');
    setAuthMode('password');
    setLoading(true);
    setErrorMsg(null);
    try {
      await loginWithPassword('9876543210', 'Demo@123');
      navigate('/worker/dashboard');
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || "Demo worker login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoEmployer = async () => {
    setPhone('employer@navastitva.demo');
    setPassword('Demo@123');
    setAuthMode('password');
    setLoading(true);
    setErrorMsg(null);
    try {
      await loginWithPassword('employer@navastitva.demo', 'Demo@123');
      navigate('/employer/dashboard');
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || "Demo employer login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoAdmin = async () => {
    setPhone('admin@navastitva.demo');
    setPassword('Demo@123');
    setAuthMode('password');
    setLoading(true);
    setErrorMsg(null);
    try {
      await loginWithPassword('admin@navastitva.demo', 'Demo@123');
      navigate('/admin/dashboard');
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || "Demo admin login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-forest-800 to-forest-950 rounded-3xl mx-auto flex items-center justify-center text-white shadow-xl shadow-forest-900/20 mb-4">
          <ShieldCheck className="w-9 h-9 text-emerald-300" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
          {t('namaste')}, Welcome to NavAstitva
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-600 font-medium">
          {t('tagline')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-slate-100">
          
          {/* Mode Switcher Tabs */}
          <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-6">
            <button
              onClick={() => setAuthMode('otp')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                authMode === 'otp' ? 'bg-white text-forest-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📱 Mobile OTP Login
            </button>
            <button
              onClick={() => setAuthMode('password')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                authMode === 'password' ? 'bg-white text-forest-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🔑 Password Login
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* OTP Flow */}
          {authMode === 'otp' ? (
            !otpSent ? (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mobile Number (मोबाइल नंबर)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-bold text-xs">
                      +91
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      required
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                    />
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-[11px] text-forest-900 leading-snug">
                  <span className="font-bold">DEMO OTP MODE:</span> Instant simulated verification. No external SMS charges or delays.
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-forest-800 hover:bg-forest-900 text-white text-sm font-bold rounded-2xl shadow-lg shadow-forest-900/10 transition active:scale-98 disabled:opacity-50 touch-target"
                >
                  {loading ? "Sending..." : "Get Demo OTP (ओटीपी पाएं)"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOTP} className="space-y-4">
                {demoOtpNotice && (
                  <div className="p-3.5 bg-gradient-to-r from-emerald-500 to-forest-700 text-white rounded-2xl text-center shadow-md animate-pulse">
                    <p className="text-xs font-bold uppercase tracking-wider">{demoOtpNotice}</p>
                    <p className="text-[10px] opacity-90">Clearly labeled: DEMO OTP — no external SMS is sent.</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Enter 6-Digit OTP (ओटीपी दर्ज करें)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-center text-xl font-mono font-bold tracking-widest focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-forest-800 hover:bg-forest-900 text-white text-sm font-bold rounded-2xl shadow-lg transition active:scale-98 disabled:opacity-50 touch-target"
                >
                  {loading ? "Verifying..." : "Verify & Enter Dashboard (प्रवेश करें)"}
                </button>

                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800 font-semibold mt-2"
                >
                  ← Change Mobile Number
                </button>
              </form>
            )
          ) : (
            /* Password Flow */
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Mobile / Email
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210 or email"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password (पासवर्ड)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-forest-800 hover:bg-forest-900 text-white text-sm font-bold rounded-2xl shadow-lg transition active:scale-98 disabled:opacity-50 touch-target"
              >
                {loading ? "Logging in..." : "Login to NavAstitva (लॉग इन)"}
              </button>
            </form>
          )}

          {/* 1-Click Quick Demo Accounts Toolbar */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider text-center mb-3">
              ⚡ 1-Click Demo Accounts (Password: Demo@123)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleQuickDemoWorker}
                className="p-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-center text-xs font-bold text-emerald-900 transition"
              >
                🛠️ Worker
              </button>
              <button
                type="button"
                onClick={handleQuickDemoEmployer}
                className="p-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl text-center text-xs font-bold text-blue-900 transition"
              >
                🏢 Employer
              </button>
              <button
                type="button"
                onClick={handleQuickDemoAdmin}
                className="p-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl text-center text-xs font-bold text-purple-900 transition"
              >
                🛡️ Admin
              </button>
            </div>
          </div>

          <div className="mt-6 text-center">
            <Link to="/register" className="text-xs font-bold text-forest-800 hover:underline">
              New to NavAstitva? Register with Voice Assistant →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
