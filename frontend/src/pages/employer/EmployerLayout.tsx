import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Sidebar } from '../../components/common/Sidebar';
import { BottomNav } from '../../components/common/BottomNav';
import { VoiceAssistant } from '../../components/voice/VoiceAssistant';

export const EmployerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || (user?.role !== 'EMPLOYER' && user?.role !== 'ADMIN')) {
    return <Navigate to="/employer/login" replace />;
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-24 lg:pb-12">
        {children}
      </main>
      <BottomNav />
      <VoiceAssistant />
    </div>
  );
};

