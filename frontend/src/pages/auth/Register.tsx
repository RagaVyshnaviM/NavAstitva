import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, User, Phone, Lock, Sparkles, AlertCircle, CheckCircle2, Mic } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import api from '../../services/api';

export const Register: React.FC = () => {
  const [role, setRole] = useState<'WORKER' | 'EMPLOYER'>('WORKER');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [primaryTrade, setPrimaryTrade] = useState('Electrician');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { t, language } = useI18n();
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone || phone.length < 10) {
      setErrorMsg("Please enter your full name and a valid 10-digit mobile number");
      return;
    }
    if (!password || password.length < 4) {
      setErrorMsg("Please create a password of at least 4 characters.");
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      await api.post('/auth/register', {
        phone,
        password,
        role,
        full_name: fullName.trim(),
        preferred_language: language,
        primary_trade: role === 'WORKER' ? primaryTrade : undefined
      });

      setSuccessMsg("Registration successful! Please log in with your mobile number and password.");
      
      // Navigate to login after 1.5s
      setTimeout(() => {
        if (role === 'EMPLOYER') {
          navigate('/employer/login');
        } else {
          navigate('/login');
        }
      }, 1500);
    } catch (err: any) {
      if (err.response?.data?.detail?.includes("already registered") || err.response?.status === 400) {
        setErrorMsg("This mobile number is already registered. Please log in with your existing account.");
      } else {
        setErrorMsg(err.response?.data?.detail || "Registration failed. Please check your inputs and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExplicitVoiceOnboarding = () => {
    navigate('/worker/onboarding');
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-forest-800 to-forest-950 rounded-3xl mx-auto flex items-center justify-center text-white shadow-xl mb-4">
          <ShieldCheck className="w-9 h-9 text-emerald-300" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
          Create Your NavAstitva Account
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-600 font-medium">
          Join India's trusted rural skill ecosystem
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-slate-100">
          
          {/* Role selector */}
          <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => setRole('WORKER')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                role === 'WORKER' ? 'bg-white text-forest-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🛠️ Rural Worker / Artisan
            </button>
            <button
              type="button"
              onClick={() => setRole('EMPLOYER')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                role === 'EMPLOYER' ? 'bg-white text-forest-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🏢 Employer / Contractor
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name (पूरा नाम) *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Srinivas Rao"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                />
              </div>
            </div>

            {role === 'WORKER' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Primary Craft / Trade (मुख्य व्यवसाय) *
                </label>
                <select
                  value={primaryTrade}
                  onChange={(e) => setPrimaryTrade(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                >
                  <option value="Electrician">Electrician (बिजली मिस्त्री / ఎలక్ట్రీషియన్)</option>
                  <option value="Solar Technician">Solar Technician / Installer (सौर तकनीशियन / సోలార్ టెక్నీషియన్)</option>
                  <option value="Plumber">Plumber (प्लंबर / ప్లంబర్)</option>
                  <option value="Mason">Mason / Construction (राजमिस्त्री / మేస్త్రీ)</option>
                  <option value="Carpenter">Carpenter (बढ़ई / వడ్రంగి)</option>
                  <option value="Welder">Welder / Metal Artisan (वेल्डर / వెల్డర్)</option>
                  <option value="Painter">Painter (पेंटर / పెయింటర్)</option>
                  <option value="Farm Technician">Farm & Agro-Equipment Tech (कृषि उपकरण)</option>
                  <option value="General Craftsman">General Craftsman (सामान्य कारीगर)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mobile Number (मोबाइल नंबर) *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9812345678"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Create Password (पासवर्ड) *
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
              className="w-full py-3.5 bg-forest-800 hover:bg-forest-900 text-white text-sm font-bold rounded-2xl shadow-lg transition active:scale-98 disabled:opacity-50 touch-target cursor-pointer"
            >
              {loading ? "Registering Account..." : "Register Account (पंजीकरण करें)"}
            </button>
          </form>

          {/* Optional Voice-Assisted Onboarding Button (Only opened when explicitly selected) */}
          {role === 'WORKER' && (
            <div className="mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleExplicitVoiceOnboarding}
                className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-forest-900 text-xs font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Mic className="w-4 h-4 text-emerald-600" />
                <span>Optional: Use Voice-Assisted Onboarding (वॉयस ऑनबोर्डिंग)</span>
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="text-xs font-bold text-forest-800 hover:underline">
              Already registered? Login here →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Register;
