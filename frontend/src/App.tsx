import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { BottomNav } from './components/common/BottomNav';
import { VoiceAssistant } from './components/voice/VoiceAssistant';
import { EmployerLayout } from './pages/employer/EmployerLayout';
import { EmployerRegister } from './pages/employer/EmployerRegister';
import { EmployerLogin } from './pages/employer/EmployerLogin';
import { EmployerDashboard } from './pages/employer/EmployerDashboard';
import { CreateJob } from './pages/employer/CreateJob';
import { JobMatches } from './pages/employer/JobMatches';
import { EmployerJobs } from './pages/employer/EmployerJobs';
import { FindSkilledWorkers } from './pages/employer/FindSkilledWorkers';
import { WorkerDetail } from './pages/employer/WorkerDetail';
import { CompareWorkers } from './pages/employer/CompareWorkers';
import { EmployerContracts } from './pages/employer/EmployerContracts';
import { EmployerPayments } from './pages/employer/EmployerPayments';
import { EmployerDisputes } from './pages/employer/EmployerDisputes';
import { EmployerChat } from './pages/employer/EmployerChat';
import { AgreementDetail } from './pages/agreements/AgreementDetail';
import { WorkerCompleteJob } from './pages/worker/WorkerCompleteJob';
import { RaiseDispute } from './pages/disputes/RaiseDispute';
import { DisputeDetail } from './pages/disputes/DisputeDetail';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminVerifications } from './pages/admin/AdminVerifications';
import { AdminContracts } from './pages/admin/AdminContracts';
import { AdminPayments } from './pages/admin/AdminPayments';
import { AdminDisputes } from './pages/admin/AdminDisputes';
import { AdminUsers } from './pages/admin/AdminUsers';
import { AdminGramPanchayats } from './pages/admin/AdminGramPanchayats';
import { AdminAuditLogs } from './pages/admin/AdminAuditLogs';
import { AdminAnomalies } from './pages/admin/AdminAnomalies';
import { TrustExplanation } from './pages/trust/TrustExplanation';
import { RateJob } from './pages/ratings/RateJob';

// Pages
import { Home } from './pages/Home';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { OnboardingVoice } from './pages/worker/OnboardingVoice';
import { WorkerDashboard } from './pages/worker/WorkerDashboard';
import { WorkerProfile } from './pages/worker/WorkerProfile';
import { WorkerSkills } from './pages/worker/WorkerSkills';
import { WorkerAssessment } from './pages/worker/WorkerAssessment';
import { WorkerEvidence } from './pages/worker/WorkerEvidence';
import { WorkerTrustCard } from './pages/worker/WorkerTrustCard';
import { WorkerPortfolio } from './pages/worker/WorkerPortfolio';
import { WorkerReferences } from './pages/worker/WorkerReferences';
import { WorkerJobs } from './pages/worker/WorkerJobs';
import { WorkerAgreements } from './pages/worker/WorkerAgreements';
import { WorkerEarnings } from './pages/worker/WorkerEarnings';
import { WorkerAvailability } from './pages/worker/WorkerAvailability';
import { WorkerAccessHistory } from './pages/worker/WorkerAccessHistory';
import { WorkerPrivacy } from './pages/worker/WorkerPrivacy';
import { WorkerDisputes } from './pages/worker/WorkerDisputes';
import { WorkerRatings } from './pages/worker/WorkerRatings';
import { WorkerChat } from './pages/worker/WorkerChat';

// Layout wrapper for authenticated Worker Portal pages
const WorkerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <Sidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-24 lg:pb-12">
        {children}
      </main>
      <BottomNav />
      <VoiceAssistant />
    </div>
  );
};

const AgreementRouteWrapper: React.FC = () => {
  let role = localStorage.getItem('role');
  try {
    const user = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
    if (user.role) role = user.role;
  } catch {}

  if (role === 'EMPLOYER') {
    return <EmployerLayout><AgreementDetail /></EmployerLayout>;
  }
  return <WorkerLayout><AgreementDetail /></WorkerLayout>;
};

export const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar />
      
      <div className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/employer/register" element={<EmployerRegister />} />
          <Route path="/employer/login" element={<EmployerLogin />} />
          
          {/* Worker Onboarding */}
          <Route path="/worker/onboarding" element={<OnboardingVoice />} />

          {/* Worker Protected Routes */}
          <Route path="/worker/dashboard" element={<WorkerLayout><WorkerDashboard /></WorkerLayout>} />
          <Route path="/worker/profile" element={<WorkerLayout><WorkerProfile /></WorkerLayout>} />
          <Route path="/worker/skills" element={<WorkerLayout><WorkerSkills /></WorkerLayout>} />
          <Route path="/worker/assessment" element={<WorkerLayout><WorkerAssessment /></WorkerLayout>} />
          <Route path="/worker/evidence" element={<WorkerLayout><WorkerEvidence /></WorkerLayout>} />
          <Route path="/worker/trust-card" element={<WorkerLayout><WorkerTrustCard /></WorkerLayout>} />
          <Route path="/worker/portfolio" element={<WorkerLayout><WorkerPortfolio /></WorkerLayout>} />
          <Route path="/worker/references" element={<WorkerLayout><WorkerReferences /></WorkerLayout>} />
          <Route path="/worker/jobs" element={<WorkerLayout><WorkerJobs /></WorkerLayout>} />
          <Route path="/worker/messages" element={<WorkerLayout><WorkerChat /></WorkerLayout>} />
          <Route path="/worker/agreements" element={<WorkerLayout><WorkerAgreements /></WorkerLayout>} />
          <Route path="/worker/earnings" element={<WorkerLayout><WorkerEarnings /></WorkerLayout>} />
          <Route path="/worker/availability" element={<WorkerLayout><WorkerAvailability /></WorkerLayout>} />
          <Route path="/worker/access-history" element={<WorkerLayout><WorkerAccessHistory /></WorkerLayout>} />
          <Route path="/worker/privacy" element={<WorkerLayout><WorkerPrivacy /></WorkerLayout>} />
          <Route path="/worker/disputes" element={<WorkerLayout><WorkerDisputes /></WorkerLayout>} />
          <Route path="/worker/ratings" element={<WorkerLayout><WorkerRatings /></WorkerLayout>} />
          <Route path="/worker/jobs/:id/complete" element={<WorkerLayout><WorkerCompleteJob /></WorkerLayout>} />
          <Route path="/agreements/:id" element={<AgreementRouteWrapper />} />


          {/* Employer Protected Routes */}
          <Route path="/employer/dashboard" element={<EmployerLayout><EmployerDashboard /></EmployerLayout>} />
          <Route path="/employer/jobs/new" element={<EmployerLayout><CreateJob /></EmployerLayout>} />
          <Route path="/employer/jobs/:id/matches" element={<EmployerLayout><JobMatches /></EmployerLayout>} />
          <Route path="/employer/jobs" element={<EmployerLayout><EmployerJobs /></EmployerLayout>} />
          <Route path="/employer/find-skilled" element={<EmployerLayout><FindSkilledWorkers /></EmployerLayout>} />
          <Route path="/employer/worker/:id" element={<EmployerLayout><WorkerDetail /></EmployerLayout>} />
          <Route path="/employer/compare" element={<EmployerLayout><CompareWorkers /></EmployerLayout>} />
          <Route path="/employer/contracts" element={<EmployerLayout><EmployerContracts /></EmployerLayout>} />
          <Route path="/employer/payments" element={<EmployerLayout><EmployerPayments /></EmployerLayout>} />
          <Route path="/employer/disputes" element={<EmployerLayout><EmployerDisputes /></EmployerLayout>} />
          <Route path="/employer/messages" element={<EmployerLayout><EmployerChat /></EmployerLayout>} />

          {/* Trust, Dispute, Ratings & Admin Routes */}
          <Route path="/disputes/new" element={<RaiseDispute />} />
          <Route path="/disputes/:id" element={<DisputeDetail />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/panchayats" element={<AdminGramPanchayats />} />
          <Route path="/admin/verifications" element={<AdminVerifications />} />
          <Route path="/admin/contracts" element={<AdminContracts />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
          <Route path="/admin/disputes" element={<AdminDisputes />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
          <Route path="/admin/anomalies" element={<AdminAnomalies />} />
          <Route path="/trust/explain" element={<TrustExplanation />} />
          <Route path="/ratings/new" element={<RateJob />} />
          <Route path="/ratings/:jobId" element={<RateJob />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

    </div>
  );
};
export default App;

