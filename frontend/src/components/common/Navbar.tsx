import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  ShieldCheck, Bell, Globe, LogOut, User as UserIcon, 
  Menu, X, CheckCircle, ChevronDown, Award,
  Briefcase, Building2, Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { useNotifications } from '../../context/NotificationContext';
import { LanguageCode } from '../../types';
import api from '../../services/api';
import { DemoBadge } from './DemoBadge';

export const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated, switchRoleSession } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLanguageChange = async (lang: LanguageCode) => {
    setLanguage(lang);
    setShowLangMenu(false);
    if (isAuthenticated) {
      try {
        await api.put(`/auth/preferred-language?language=${lang}`);
      } catch (e) {
        console.warn(e);
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Platform Name */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-forest-800 to-forest-950 flex items-center justify-center text-white shadow-md shadow-forest-900/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-forest-950">
                  {t('brand_name')}
                </span>
                <span className="px-1.5 py-0.5 bg-emerald-100 text-forest-800 text-[10px] font-bold rounded-md uppercase tracking-wider">
                  SIH 2026
                </span>
                <DemoBadge />
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                {t('tagline')}
              </p>
            </div>
          </Link>

          {/* Unified Portal Quick Switcher */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-2xl border border-slate-200 shadow-inner">
            <button
              onClick={async () => {
                localStorage.setItem('role', 'WORKER');
                await switchRoleSession('WORKER');
                navigate('/worker/dashboard');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                location.pathname.startsWith('/worker')
                  ? 'bg-white text-forest-900 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('worker_portal')}</span>
            </button>
            <button
              onClick={async () => {
                localStorage.setItem('role', 'EMPLOYER');
                await switchRoleSession('EMPLOYER');
                navigate('/employer/dashboard');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                location.pathname.startsWith('/employer')
                  ? 'bg-white text-forest-900 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('employer_portal')}</span>
            </button>
            <button
              onClick={async () => {
                localStorage.setItem('role', 'ADMIN');
                await switchRoleSession('ADMIN');
                navigate('/admin/dashboard');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                location.pathname.startsWith('/admin')
                  ? 'bg-white text-forest-900 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-purple-600" />
              <span>{t('admin_panel')}</span>
            </button>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* Language Switcher */}
            <div className="relative">
              <button
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition touch-target"
              >
                <Globe className="w-4 h-4 text-forest-700" />
                <span>
                  {language === 'hi' ? 'हिंदी' : language === 'te' ? 'తెలుగు' : language === 'ta' ? 'தமிழ்' : language === 'kn' ? 'ಕನ್ನಡ' : language === 'mr' ? 'मराठी' : 'English'}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </button>

              {showLangMenu && (
                <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-fadeIn max-h-64 overflow-y-auto">
                  {[
                    { code: 'en', label: 'English' },
                    { code: 'hi', label: 'हिंदी (Hindi)' },
                    { code: 'te', label: 'తెలుగు (Telugu)' },
                    { code: 'ta', label: 'தமிழ் (Tamil)' },
                    { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
                    { code: 'mr', label: 'मराठी (Marathi)' },
                  ].map((item) => (
                    <button
                      key={item.code}
                      onClick={() => handleLanguageChange(item.code as LanguageCode)}
                      className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-forest-50 hover:text-forest-900 transition flex items-center justify-between ${language === item.code ? 'text-forest-800 font-bold bg-forest-50' : 'text-slate-700'}`}
                    >
                      <span>{item.label}</span>
                      {language === item.code && <CheckCircle className="w-3.5 h-3.5 text-forest-700" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications Dropdown */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifs(!showNotifs)}
                  className="relative p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition touch-target"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-xs">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifs && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-100 p-4 z-50 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <h4 className="font-bold text-sm text-slate-900">Notifications</h4>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="text-xs text-forest-700 hover:text-forest-800 font-semibold"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto mt-2 space-y-2">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">No new notifications</p>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => {
                              markAsRead(notif.id);
                              if (notif.action_url) navigate(notif.action_url);
                              setShowNotifs(false);
                            }}
                            className={`p-3 rounded-2xl cursor-pointer transition text-left text-xs ${notif.is_read ? 'bg-slate-50 text-slate-600' : 'bg-emerald-50 text-slate-900 font-medium border border-emerald-100'}`}
                          >
                            <p className="font-bold text-slate-900">{notif.title}</p>
                            <p className="mt-0.5 text-slate-600 leading-snug">{notif.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile & Logout */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-forest-50 border border-forest-100 rounded-2xl">
                  <div className="w-7 h-7 bg-forest-800 text-white rounded-xl flex items-center justify-center font-bold text-xs">
                    {user?.name ? user.name[0].toUpperCase() : 'W'}
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-xs font-bold text-forest-950 leading-tight truncate max-w-[120px]">{user?.name || 'Worker'}</p>
                    <span className="text-[10px] text-forest-700 font-medium">{user?.role}</span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs font-bold text-forest-800 bg-forest-50 hover:bg-forest-100 rounded-xl transition"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-xs font-bold text-white bg-forest-800 hover:bg-forest-900 rounded-xl shadow-sm transition"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>
        </div>
        
        {/* Responsive Mobile / Tablet Portal Switcher Bar */}
        <div className="flex lg:hidden items-center justify-around py-2 border-t border-slate-100 bg-slate-50/50 -mx-4 px-4">
          <button
            onClick={async () => {
              localStorage.setItem('role', 'WORKER');
              await switchRoleSession('WORKER');
              navigate('/worker/dashboard');
            }}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              location.pathname.startsWith('/worker')
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Worker</span>
          </button>
          <button
            onClick={async () => {
              localStorage.setItem('role', 'EMPLOYER');
              await switchRoleSession('EMPLOYER');
              navigate('/employer/dashboard');
            }}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              location.pathname.startsWith('/employer')
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Employer</span>
          </button>
          <button
            onClick={async () => {
              localStorage.setItem('role', 'ADMIN');
              await switchRoleSession('ADMIN');
              navigate('/admin/dashboard');
            }}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              location.pathname.startsWith('/admin')
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>
      </div>
    </header>
  );
};
