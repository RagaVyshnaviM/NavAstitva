import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  FileCheck,
  Banknote,
  AlertTriangle,
  Users,
  Building2,
  ScrollText,
  Zap,
  Shield
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const location = useLocation();

  const navItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/panchayats', label: 'Gram Panchayats', icon: Building2 },
    { path: '/admin/verifications', label: 'Verifications', icon: ShieldCheck },
    { path: '/admin/contracts', label: 'Contracts', icon: FileCheck },
    { path: '/admin/payments', label: 'Escrow / Payments', icon: Banknote },
    { path: '/admin/disputes', label: 'Disputes', icon: AlertTriangle },
    { path: '/admin/users', label: 'Users', icon: Users },
    { path: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
    { path: '/admin/anomalies', label: 'AI Safeguards', icon: Zap },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Admin Header Bar */}
      <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-600/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-bold text-white tracking-wide uppercase">
                  NavAstitva <span className="text-indigo-400 font-extrabold">Control Center</span>
                </span>
                <span className="hidden sm:inline-block text-[10px] text-slate-400 ml-2 bg-slate-800 px-2 py-0.5 rounded font-mono">
                  PostgreSQL Active
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                Human Verification Mode
              </span>
              <div className="text-right">
                <span className="text-xs font-bold text-slate-200 block">Admin Officer</span>
                <span className="text-[10px] text-slate-400 block font-mono">System Administrator</span>
              </div>
            </div>
          </div>

          {/* Sub-Navigation Tabs */}
          <nav className="flex space-x-1 overflow-x-auto no-scrollbar py-2 border-t border-slate-800/80">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-900/50'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        NavAstitva Rural Governance & Digital Verification Hub — SIH 2026 Foundation
      </footer>
    </div>
  );
};
