import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Briefcase, Award, CreditCard, User, MessageSquare } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';

export const BottomNav: React.FC = () => {
  const { t } = useI18n();

  const navItems = [
    { to: '/worker/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { to: '/worker/jobs', label: t('jobs'), icon: Briefcase },
    { to: '/worker/messages', label: t('messages'), icon: MessageSquare },
    { to: '/worker/trust-card', label: t('trust_card'), icon: CreditCard },
    { to: '/worker/profile', label: t('profile'), icon: User },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg px-2 py-1">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition touch-target ${
                  isActive
                    ? 'text-forest-800 font-bold'
                    : 'text-slate-500 hover:text-slate-900 font-medium'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </div>
  );
};
