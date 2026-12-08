import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Building2, Phone, Lock, ArrowRight, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';

export const EmployerLogin: React.FC = () => {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.post('/employer/login', {
        phone_or_email: phoneOrEmail,
        password: password
      });

      const { access_token, user_id, role, name, profile_id, phone } = res.data;
      localStorage.setItem('navastitva_token', access_token);
      localStorage.setItem('navastitva_user', JSON.stringify({
        id: user_id,
        phone: phone || phoneOrEmail,
        role: role,
        name: name,
        profile_id: profile_id,
        preferred_language: 'en',
        is_verified: true
      }));

      await refreshUser();
      navigate('/employer/dashboard');
    } catch (err: any) {
      console.error('Login error', err);
      setError(err.response?.data?.detail || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoEmployer = () => {
    setPhoneOrEmail('9876543211');
    setPassword('Demo@123');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 backdrop-blur-xl rounded-3xl p-8 sm:p-10 shadow-2xl">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Building2 className="w-3.5 h-3.5" />
            Employer Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Employer Sign In
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Sign in to manage jobs, evaluate top craftsman matches, and release escrow contracts.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Registered Mobile or Email</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                placeholder="Mobile number or email"
                value={phoneOrEmail}
                onChange={(e) => setPhoneOrEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Demo 1-click button */}
          <button
            type="button"
            onClick={fillDemoEmployer}
            className="w-full py-2 px-3 rounded-xl bg-slate-800/70 border border-slate-700/60 hover:bg-slate-700/60 text-indigo-300 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Fill Demo Employer (9876543211 / Demo@123)
          </button>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-6 rounded-2xl font-bold text-sm bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="text-center text-xs text-slate-400 pt-3">
            Don't have an enterprise account?{' '}
            <Link to="/employer/register" className="text-indigo-400 font-semibold hover:underline">
              Register Your Business
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
export default EmployerLogin;
