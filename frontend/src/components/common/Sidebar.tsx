import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, User, Wrench, Award, FileCheck, CreditCard,
  Briefcase, FileText, IndianRupee, Users, Image as ImageIcon,
  Shield, CheckCircle2, PlusCircle, Search, Scale, MessageSquare,
  AlertCircle, Building2, ShieldAlert, Star, TrendingUp, Mic
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { t } = useI18n();
  const { user } = useAuth();
  const location = useLocation();
  const isEmployer = location.pathname.startsWith('/employer') || localStorage.getItem('role') === 'EMPLOYER';

  const workerLinks = [
    { to: '/worker/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { to: '/worker/profile', label: t('profile'), icon: User },
    { to: '/worker/onboarding', label: t('voice_onboarding'), icon: Mic },
    { to: '/worker/messages', label: t('messages'), icon: MessageSquare },
    { to: '/worker/skills', label: t('skills'), icon: Wrench },
    { to: '/worker/assessment', label: t('assessment'), icon: Award },
    { to: '/worker/evidence', label: t('evidence'), icon: FileCheck },
    { to: '/worker/trust-card', label: t('trust_card'), icon: CreditCard },
    { to: '/worker/portfolio', label: t('portfolio'), icon: ImageIcon },
    { to: '/worker/references', label: t('references'), icon: Users },
    { to: '/worker/jobs', label: t('jobs'), icon: Briefcase },
    { to: '/worker/agreements', label: t('agreements'), icon: FileText },
    { to: '/worker/earnings', label: t('earnings'), icon: IndianRupee },
    { to: '/worker/ratings', label: t('ratings'), icon: Star },
    { to: '/worker/disputes', label: t('disputes'), icon: ShieldAlert },
    { to: '/trust/explain', label: t('trust_breakdown'), icon: TrendingUp },
    { to: '/worker/privacy', label: t('privacy'), icon: Shield },
  ];

  const employerLinks = [
    { to: '/employer/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { to: '/employer/jobs/new', label: t('post_job'), icon: PlusCircle },
    { to: '/employer/jobs', label: t('my_posted_jobs'), icon: Briefcase },
    { to: '/employer/find-skilled', label: t('find_skilled'), icon: Search },
    { to: '/employer/compare', label: t('compare_workers'), icon: Scale },
    { to: '/employer/contracts', label: t('contracts'), icon: FileText },
    { to: '/employer/payments', label: t('payments_escrow'), icon: IndianRupee },
    { to: '/employer/messages', label: t('messages'), icon: MessageSquare },
    { to: '/employer/disputes', label: t('disputes'), icon: AlertCircle },
  ];

  const links = isEmployer ? employerLinks : workerLinks;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col shrink-0 py-6 px-4 min-h-[calc(100vh-4rem)]">
      
      {/* Role-Specific Quick Status Badge */}
      <div className={`mb-6 p-4 rounded-3xl shadow-xs border ${
        isEmployer
          ? 'bg-gradient-to-br from-indigo-50 to-blue-50 border-indigo-100'
          : 'bg-gradient-to-br from-forest-50 to-emerald-50 border-forest-100'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-2xl text-white flex items-center justify-center font-bold text-sm shadow-xs ${
            isEmployer ? 'bg-indigo-700' : 'bg-forest-800'
          }`}>
            {isEmployer ? <Building2 className="w-5 h-5" /> : (user?.name ? user.name[0].toUpperCase() : 'W')}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-slate-900 truncate">
              {user?.name || (isEmployer ? 'Verified Enterprise' : 'Worker')}
            </h4>
            <div className={`flex items-center gap-1 text-[11px] font-semibold mt-0.5 ${
              isEmployer ? 'text-indigo-700' : 'text-emerald-700'
            }`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isEmployer ? 'Verified Employer' : 'Verified Worker'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="space-y-1 flex-1 overflow-y-auto pr-1">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold transition-all touch-target ${
                  isActive
                    ? isEmployer
                      ? 'bg-indigo-700 text-white shadow-md shadow-indigo-900/10'
                      : 'bg-forest-800 text-white shadow-md shadow-forest-900/10'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="pt-4 border-t border-slate-100 text-center">
        <p className="text-[10px] text-slate-400 font-medium">NavAstitva v1.0 • SIH 2026</p>
      </div>
    </aside>
  );
};

