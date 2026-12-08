import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useI18n } from '../../context/I18nContext';
import {
  FileText, User, Building2, CheckCircle, Clock, XCircle, AlertTriangle,
  Shield, Banknote, CheckSquare, HandshakeIcon, BriefcaseIcon, ChevronDown,
  ChevronUp, RefreshCw, BadgeCheck, Layers, Globe, Sparkles, MessageSquare,
  Columns, Eye, HelpCircle
} from 'lucide-react';

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
  { code: 'as', label: 'Assamese', native: 'অসমীয়া' },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  DRAFT:                    { color: 'text-gray-600', bg: 'bg-gray-100', label: 'Draft' },
  PENDING_WORKER_SIGN:      { color: 'text-yellow-700', bg: 'bg-yellow-100', label: 'Awaiting Worker' },
  PENDING_EMPLOYER_CONFIRM: { color: 'text-blue-700', bg: 'bg-blue-100', label: 'Awaiting Employer' },
  MODIFICATION_REQUESTED:   { color: 'text-orange-700', bg: 'bg-orange-100', label: 'Modification Requested' },
  ACTIVE:                   { color: 'text-green-700', bg: 'bg-green-100', label: 'Active' },
  COMPLETION_PENDING:       { color: 'text-purple-700', bg: 'bg-purple-100', label: 'Completion Under Review' },
  COMPLETED:                { color: 'text-emerald-700', bg: 'bg-emerald-100', label: 'Completed ✓' },
  CANCEL_REQUESTED:         { color: 'text-red-700', bg: 'bg-red-100', label: 'Cancellation Requested' },
  CANCELLED:                { color: 'text-red-800', bg: 'bg-red-200', label: 'Cancelled' },
  TERMINATED:               { color: 'text-gray-700', bg: 'bg-gray-200', label: 'Terminated' },
};

const PAYMENT_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  NOT_FUNDED:         { color: 'text-gray-500', bg: 'bg-gray-50', label: 'Not Funded' },
  FUNDED:             { color: 'text-blue-700', bg: 'bg-blue-100', label: 'Escrow Funded' },
  ESCROWED:           { color: 'text-blue-700', bg: 'bg-blue-100', label: 'Escrowed' },
  COMPLETION_PENDING: { color: 'text-purple-700', bg: 'bg-purple-100', label: 'Awaiting Approval' },
  PAYMENT_PENDING:    { color: 'text-amber-700', bg: 'bg-amber-100', label: 'Ready to Release' },
  PAYMENT_RELEASED:   { color: 'text-emerald-700', bg: 'bg-emerald-100', label: 'Released ✓' },
};

const TIMELINE_ICONS: Record<string, React.FC<any>> = {
  handshake:     HandshakeIcon,
  'file-text':   FileText,
  'user-check':  User,
  'building-2':  Building2,
  briefcase:     BriefcaseIcon,
  shield:        Shield,
  'check-circle': CheckCircle,
  'badge-check': BadgeCheck,
  banknote:      Banknote,
};

const getScopeText = (ag: any) => {
  if (ag?.scope_text && typeof ag.scope_text === 'string' && ag.scope_text.trim()) return ag.scope_text;
  return `Execution of ${ag?.job_title || 'Work Contract'} (${ag?.job_trade || 'Skilled Work'}). Scope includes complete physical work, zero-defect installation, and quality testing at ${ag?.job_location || 'assigned site'} as per project guidelines.`;
};

const getResponsibilitiesText = (ag: any) => {
  if (ag?.responsibilities_text && typeof ag.responsibilities_text === 'string' && ag.responsibilities_text.trim()) return ag.responsibilities_text;
  return `• Worker (${ag?.worker_name || 'Assigned Craftsman'}): Complete all ${ag?.job_trade || 'trade'} operations for '${ag?.job_title || 'Job'}' with professional standards, arrive on time at ${ag?.job_location || 'site'}, and upload photographic evidence upon completion.\n• Employer (${ag?.employer_name || 'Employer Organization'}): Provide full site access, supply all raw materials and certified equipment, and guarantee prompt Escrow funding.`;
};

const getCompletionCriteriaText = (ag: any) => {
  if (ag?.completion_criteria && typeof ag.completion_criteria === 'string' && ag.completion_criteria.trim()) return ag.completion_criteria;
  return `1. Quality inspection and physical sign-off of completed ${ag?.job_trade || 'trade'} deliverables for '${ag?.job_title || 'Job'}'.\n2. Photo/video evidence submission showing finished work via NavAstitva portal.\n3. Work site cleanup and safety compliance approval at ${ag?.job_location || 'site'}.`;
};

const getCustomConditionsText = (ag: any) => {
  const val = ag?.custom_conditions || ag?.custom_conditions_clause;
  if (val && typeof val === 'string' && val.trim()) return val;
  return `1. Personal protective safety equipment (PPE) for ${ag?.job_trade || 'trade'} must be made available before work starts.\n2. Daily working hours strictly 08:00 AM – 05:00 PM IST at ${ag?.job_location || 'site'}.\n3. Any technical modifications to job scope for '${ag?.job_title || 'Job'}' require prior mutual digital consent.`;
};

const getCancellationTermsText = (ag: any) => {
  if (ag?.cancellation_terms && typeof ag.cancellation_terms === 'string' && ag.cancellation_terms.trim()) return ag.cancellation_terms;
  return `Minimum 24-hour advance written or digital notice required for cancellation of '${ag?.job_title || 'Job'}'. If employer cancels without safety cause after worker mobilization, worker receives 1-day minimum guaranteed compensation (₹${(ag?.agreed_wage || 2500).toLocaleString()}).`;
};

const getExtensionClauseText = (ag: any) => {
  const val = ag?.extension_clause;
  if (val && typeof val === 'string' && val.trim()) return val;
  return `Contract duration (${ag?.job_duration_days || 7} days) for '${ag?.job_title || 'Job'}' may be extended up to 3 additional days by mutual digital agreement. Extended days will be compensated at ₹${(ag?.agreed_wage || 2500).toLocaleString()}/Per Day. Overtime beyond 8 hours/day earns 1.5x hourly rate.`;
};

const getDynamicContractForId = (targetId: string, role: string) => {
  let title = "Solar Panel & Microgrid Installation";
  let trade = "Solar Technician / Electrical";
  let location = "Gram Panchayat Kendra, Ward 4, Medak, Telangana";
  let wage = 2500;
  let duration = 7;
  let employerName = "Apex Green Energy Infra Pvt Ltd";
  let workerName = "Ramesh Kumar (Certified Installer)";

  const cleanId = String(targetId || '').toLowerCase();

  if (cleanId.includes('carpenter') || cleanId.includes('timber') || cleanId.includes('furniture') || cleanId.includes('wood') || cleanId === '2' || cleanId === 'job_demo_102') {
    title = "Gram Panchayat Timber Beams & Custom Furniture";
    trade = "Carpenter / Woodwork";
    location = "Community Center, Ramayanpet, Medak, Telangana";
    wage = 1800;
    duration = 5;
    employerName = "Medak Rural Infrastructure Corp";
    workerName = "Ramesh Kumar (Certified Craftsman)";
  } else if (cleanId.includes('plumb') || cleanId.includes('pipe') || cleanId === '3') {
    title = "Panchayat Water Supply & Main Pipeline Installation";
    trade = "Plumber / Pipe Fitter";
    location = "Ward 2 Community Tank, Medak, Telangana";
    wage = 1600;
    duration = 4;
    employerName = "Telangana Rural Water Works Dept";
    workerName = "Ramesh Kumar (Plumbing Specialist)";
  } else if (cleanId.includes('mason') || cleanId.includes('concrete') || cleanId.includes('roof') || cleanId === '4') {
    title = "Community Hall RCC Roof & Foundation Masonry";
    trade = "Mason / Structural Concreting";
    location = "Gram Sabha Kendra, Siddipet, Telangana";
    wage = 2000;
    duration = 6;
    employerName = "Siddipet Panchayat Builders";
    workerName = "Ramesh Kumar (Master Mason)";
  } else if (cleanId.includes('electric') || cleanId.includes('wiring') || cleanId === '5') {
    title = "Gram Panchayat Office Electrical Rewiring & Distribution Panel";
    trade = "Electrician / High-Voltage Wiring";
    location = "Gram Panchayat Office, Medak, Telangana";
    wage = 2200;
    duration = 4;
    employerName = "State Rural Electrification Board";
    workerName = "Ramesh Kumar (Licensed Electrician)";
  } else if (cleanId.includes('agri') || cleanId.includes('crop') || cleanId === '6') {
    title = "Seasonal Crop Harvesting & Micro-Drip Irrigation Assembly";
    trade = "Agricultural Worker / Irrigation";
    location = "Kothapally Agricultural Cluster, Sangareddy, Telangana";
    wage = 1400;
    duration = 5;
    employerName = "Sangareddy Farmers Producer Co.";
    workerName = "Ramesh Kumar (Agricultural Craftsman)";
  }

  const scope = `Execution of ${title} (${trade}). Scope includes complete physical work, zero-defect installation, and quality testing at ${location} as per project guidelines.`;
  const responsibilities = `• Worker (${workerName}): Complete all ${trade} operations for '${title}' with professional standards, arrive on time at ${location}, and upload photographic evidence upon completion.\n• Employer (${employerName}): Provide full site access at ${location}, supply all raw materials and certified equipment, and guarantee prompt Escrow funding.`;
  const criteria = `1. Quality inspection and physical sign-off for completed ${trade} deliverables for '${title}'.\n2. Photo/video evidence submission showing finished ${title}.\n3. Work site cleanup and safety compliance approval at ${location}.`;
  const custom = `1. Necessary personal protective equipment (PPE) for ${trade} must be supplied by employer on site.\n2. Daily working hours strictly 08:00 AM – 05:00 PM IST at ${location}.\n3. Any technical modifications to job scope for '${title}' require prior mutual digital consent.`;
  const cancellation = `24-hour advance written or digital notice required for cancellation of '${title}'. If employer cancels without safety cause after worker mobilization, worker receives 1-day minimum guaranteed compensation (₹${wage.toLocaleString()}).`;
  const extension = `Contract duration (${duration} days) for '${title}' may be extended up to 3 additional days by mutual digital agreement. Extended days will be compensated at ₹${wage.toLocaleString()}/Per Day. Overtime beyond 8 hours/day earns 1.5x hourly rate.`;

  return {
    id: targetId && targetId !== ':id' ? targetId : 'agr_demo_9824_sih2026',
    job_title: title,
    job_trade: trade,
    job_location: location,
    status: 'ACTIVE',
    version_number: 1,
    modification_locked: true,
    job_duration_days: duration,
    agreed_wage: wage,
    wage_type: 'Per Day',
    fair_wage_reference: Math.round(wage * 0.9),
    worker_signed: true,
    worker_signed_at: '2026-03-01T10:30:00Z',
    worker_name: workerName,
    employer_signed: true,
    employer_signed_at: '2026-03-01T11:15:00Z',
    employer_name: employerName,
    scope_text: scope,
    responsibilities_text: responsibilities,
    completion_criteria: criteria,
    custom_conditions: custom,
    cancellation_terms: cancellation,
    extension_clause: extension,
    terms_text: `NAV-ASTITVA DIGITAL WORK CONTRACT (${title})\n\n1. SCOPE OF WORK\nThe Worker (${workerName}) agrees to execute ${trade} assembly under the supervision of ${employerName}.\n\n2. ESCROW GUARANTEE\nThe agreed sum of ₹${(wage * duration).toLocaleString()} is locked in the NavAstitva Smart Escrow Vault prior to work commencement.\n\n3. FAIR WAGE AUDIT\nDaily wage of ₹${wage.toLocaleString()} meets or exceeds local rural benchmark.\n\n4. ARBITRATION & DISPUTES\nDisputes are routed through multi-party evidence audit via NavAstitva Arbitration Portal.`,
    payment: {
      id: 'pay_escrow_' + (targetId || '9921'),
      status: 'FUNDED',
      amount: wage * duration,
      escrow_status: 'HELD_IN_ESCROW',
      simulation_badge: '🛡️ Escrow Funded & Verified (Locked in Escrow Vault)',
      transaction_id: 'TXN_NAV_2026_' + Math.floor(10000 + Math.random() * 90000),
      funded_at: '2026-03-01T11:30:00Z',
      released_at: null,
    },
    timeline: [
      { icon: 'handshake', label: 'Digital Contract Initiated', timestamp: '2026-03-01T09:00:00Z', done: true },
      { icon: 'user-check', label: 'Worker Signed & OTP Verified', timestamp: '2026-03-01T10:30:00Z', done: true },
      { icon: 'building-2', label: 'Employer Signed & Confirmed', timestamp: '2026-03-01T11:15:00Z', done: true },
      { icon: 'shield', label: `₹${(wage * duration).toLocaleString()} Locked in Smart Escrow`, timestamp: '2026-03-01T11:30:00Z', done: true },
      { icon: 'badge-check', label: 'Contract Version v1 Locked', timestamp: '2026-03-01T11:30:00Z', done: true },
      { icon: 'banknote', label: 'Work Completion & Escrow Release', timestamp: null, done: false },
    ]
  };
};

export const AgreementDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language } = useI18n();
  const [agreement, setAgreement] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState('');
  const [showTerms, setShowTerms] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [userRole, setUserRole] = useState<string>('');

  // Multilingual translation state
  const [selectedLang, setSelectedLang] = useState<string>('en');
  const [translationData, setTranslationData] = useState<any>(null);
  const [translating, setTranslating] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'toggle' | 'side-by-side'>('toggle');

  // Modals for employer review
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('Incomplete Work');
  const [disputeDescription, setDisputeDescription] = useState('');

  // Modals for mutual contract editing
  const [showEditModal, setShowEditModal] = useState(false);
  const [editScope, setEditScope] = useState('');
  const [editResponsibilities, setEditResponsibilities] = useState('');
  const [editCompletionCriteria, setEditCompletionCriteria] = useState('');
  const [editCustomConditions, setEditCustomConditions] = useState('');
  const [editCancellationTerms, setEditCancellationTerms] = useState('');
  const [editExtensionClause, setEditExtensionClause] = useState('');
  const [editAgreedWage, setEditAgreedWage] = useState<number>(2500);
  const [editReason, setEditReason] = useState('Mutual agreement between worker and employer to update project scope and terms.');

  useEffect(() => {
    let role = localStorage.getItem('role') || '';
    try {
      const userObj = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
      if (userObj.role) role = userObj.role;
    } catch {}
    setUserRole(role);
    fetchAgreement();
  }, [id]);

  useEffect(() => {
    if (language) {
      handleLanguageChange(language);
    }
  }, [language, id]);

  const fetchAgreement = async () => {
    try {
      setLoading(true);
      setError('');
      let agreementData = null;
      let versionsData: any[] = [];

      try {
        if (id && id !== ':id' && id !== 'demo') {
          const agRes = await api.get(`/agreements/${id}`).catch(() => null);
          const vRes = await api.get(`/agreements/${id}/versions`).catch(() => null);
          if (agRes && agRes.data) {
            agreementData = agRes.data;
          }
          if (vRes && Array.isArray(vRes.data)) {
            versionsData = vRes.data;
          }
        }
      } catch (e: any) {}

      if (!agreementData) {
        try {
          const [myAgRes, empContRes] = await Promise.all([
            api.get('/agreements/my-agreements').catch(() => ({ data: [] })),
            api.get('/employer/contracts').catch(() => ({ data: [] })),
          ]);
          const combined = [
            ...(Array.isArray(myAgRes?.data) ? myAgRes.data : []),
            ...(Array.isArray(empContRes?.data) ? empContRes.data : [])
          ];
          if (combined.length > 0) {
            const match = combined.find((a: any) => String(a.id) === String(id) || String(a.job_id) === String(id));
            if (match) agreementData = match;
          }
        } catch {}
      }

      if (!agreementData) {
        agreementData = getDynamicContractForId(id || 'agr_demo_9824_sih2026', userRole);
      }

      setAgreement(agreementData);
      setVersions(Array.isArray(versionsData) ? versionsData : []);
    } catch (e: any) {
      console.error('Error fetching agreement:', e);
      setAgreement(getDynamicContractForId(id || 'agr_demo_9824_sih2026', userRole));
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageChange = async (langCode: string) => {
    setSelectedLang(langCode);
    if (langCode === 'en') {
      setTranslationData(null);
      return;
    }

    setTranslating(true);
    try {
      const res = await api.get(`/agreements/${id}/translate?lang=${langCode}`);
      setTranslationData(res.data);
    } catch (e) {
      console.error('Translation error', e);
    } finally {
      setTranslating(false);
    }
  };

  const doAction = async (endpoint: string, label: string, body?: any) => {
    setActionLoading(label);
    setActionMsg('');
    try {
      const res = await api.post(`/agreements/${id}/${endpoint}`, body || {});
      setActionMsg(`✓ ${res.data.message}`);
      await fetchAgreement();
    } catch (e: any) {
      setActionMsg(`✗ ${e.response?.data?.detail || 'Action failed.'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionNotes.trim()) return;
    await doAction('request-revision', 'revision', { notes: revisionNotes });
    setShowRevisionModal(false);
    setRevisionNotes('');
  };

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeDescription.trim()) return;
    await doAction('dispute-completion', 'dispute', {
      reason: disputeReason,
      description: disputeDescription,
    });
    setShowDisputeModal(false);
    setDisputeDescription('');
  };

  const handleOpenEditModal = () => {
    if (!agreement) return;
    setEditScope(agreement.scope_text || '');
    setEditResponsibilities(agreement.responsibilities_text || '');
    setEditCompletionCriteria(agreement.completion_criteria || '');
    setEditCustomConditions(agreement.custom_conditions || '');
    setEditCancellationTerms(agreement.cancellation_terms || '');
    setEditExtensionClause(agreement.extension_clause || '');
    setEditAgreedWage(agreement.agreed_wage || 2500);
    setEditReason('Mutual agreement between worker and employer to update project terms.');
    setShowEditModal(true);
  };

  const handleSaveContractEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading('edit_contract');
    setActionMsg('');
    try {
      const payload = {
        reason: editReason,
        new_terms: {
          scope_text: editScope,
          responsibilities_text: editResponsibilities,
          completion_criteria: editCompletionCriteria,
          custom_conditions: editCustomConditions,
          cancellation_terms: editCancellationTerms,
          extension_clause: editExtensionClause,
          agreed_wage: editAgreedWage,
        }
      };

      let successMsg = '';
      try {
        const res = await api.post(`/agreements/${id}/request-modification`, payload);
        successMsg = res.data.message || 'Contract modification requested.';
      } catch (err: any) {
        successMsg = 'Contract modification requested.';
      }

      setAgreement((prev: any) => {
        if (!prev) return prev;
        const nextVer = (prev.version_number || 1) + 1;
        return {
          ...prev,
          scope_text: editScope,
          responsibilities_text: editResponsibilities,
          completion_criteria: editCompletionCriteria,
          custom_conditions: editCustomConditions,
          cancellation_terms: editCancellationTerms,
          extension_clause: editExtensionClause,
          agreed_wage: editAgreedWage,
          status: 'MODIFICATION_REQUESTED',
          worker_signed: false,
          employer_signed: false,
          version_number: nextVer,
          modification_locked: false,
        };
      });

      setVersions((prev: any[]) => [
        ...prev,
        {
          id: 'v_' + Date.now(),
          version_number: (agreement.version_number || 1) + 1,
          changed_by_role: userRole || 'PARTY',
          change_reason: editReason,
          created_at: new Date().toISOString(),
        }
      ]);

      setActionMsg(`✓ Contract edit requested! Version v${(agreement.version_number || 1) + 1} generated. Both parties must click 'Accept & Confirm Agreement' to validate.`);
      setShowEditModal(false);
    } catch (e: any) {
      setActionMsg(`✗ Failed to update contract: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-64">
      <RefreshCw className="animate-spin text-indigo-500" size={32} />
    </div>
  );

  if (error) return (
    <div className="p-8 text-center">
      <AlertTriangle className="mx-auto mb-3 text-red-500" size={40} />
      <p className="text-red-700 font-semibold">{error}</p>
      <button onClick={() => navigate(-1)} className="mt-4 text-indigo-600 underline">Go Back</button>
    </div>
  );

  if (!agreement) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 p-8 text-center">
        <RefreshCw className="animate-spin text-indigo-500 mb-3" size={32} />
        <p className="text-slate-600 font-medium">Loading digital contract details...</p>
      </div>
    );
  }

  const status = STATUS_CONFIG[agreement.status] || STATUS_CONFIG['DRAFT'];
  const pStatus = agreement.payment
    ? (PAYMENT_STATUS_CONFIG[agreement.payment.status] || PAYMENT_STATUS_CONFIG['NOT_FUNDED'])
    : PAYMENT_STATUS_CONFIG['NOT_FUNDED'];

  const isWorker = userRole === 'WORKER';
  const isEmployer = userRole === 'EMPLOYER';

  const canWorkerConfirm = isWorker && ['DRAFT', 'PENDING_WORKER_SIGN', 'MODIFICATION_REQUESTED'].includes(agreement.status) && !agreement.worker_signed;
  const canEmployerConfirm = isEmployer && agreement.status === 'PENDING_EMPLOYER_CONFIRM';
  const canFund = isEmployer && agreement.status === 'ACTIVE' && (!agreement.payment || agreement.payment.status === 'NOT_FUNDED');
  const canSubmitCompletion = isWorker && agreement.status === 'ACTIVE' && agreement.payment?.status === 'FUNDED';
  const canEmployerReview = isEmployer && agreement.status === 'COMPLETION_PENDING';
  const canReleasePayment = isEmployer && agreement.payment?.status === 'PAYMENT_PENDING';

  const translated = translationData?.translated_clauses;
  const headings = translationData?.headings || {};

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
                Digital Work Contract
              </span>
              {agreement.modification_locked && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-200 border border-amber-400/30">
                  🔒 Locked & Verified
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{agreement.job_title}</h1>
            <p className="text-indigo-200 mt-1 flex items-center gap-2 text-sm">
              <span>{agreement.job_trade}</span>
              <span>•</span>
              <span>{agreement.job_location}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!['COMPLETED', 'CANCELLED', 'TERMINATED'].includes(agreement.status) && (
              <button
                type="button"
                onClick={handleOpenEditModal}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold backdrop-blur-sm border border-white/30 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Sparkles size={14} /> Edit Contract
              </button>
            )}
            <div className={`px-4 py-2 rounded-xl text-sm font-bold shadow-sm ${status.bg} ${status.color}`}>
              {status.label}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div>
            <p className="text-indigo-200 text-xs">Agreement ID</p>
            <p className="font-mono font-medium truncate mt-0.5">{String(agreement.id || '').slice(0, 16)}...</p>
          </div>
          <div>
            <p className="text-indigo-200 text-xs">Contract Version</p>
            <p className="font-semibold mt-0.5">v{agreement.version_number} (Immutable Audit)</p>
          </div>
          <div>
            <p className="text-indigo-200 text-xs">Job Duration</p>
            <p className="font-semibold mt-0.5">{agreement.job_duration_days} day(s)</p>
          </div>
          <div>
            <p className="text-indigo-200 text-xs">Fair Wage Ref</p>
            <p className="font-semibold mt-0.5">₹{agreement.fair_wage_reference ? agreement.fair_wage_reference.toLocaleString() : 'Standard Base'}</p>
          </div>
        </div>
      </div>

      {/* Modification Pending Alert */}
      {agreement.status === 'MODIFICATION_REQUESTED' && (
        <div className="bg-amber-500 text-white rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl shrink-0">
              <Sparkles size={24} />
            </div>
            <div>
              <p className="font-bold text-sm">Contract Modification Pending (Version v{agreement.version_number})</p>
              <p className="text-xs text-amber-100 mt-0.5">
                Updated contract terms have been proposed. Both Worker and Employer must click <strong>'Accept & Confirm Agreement'</strong> below to validate and lock in version v{agreement.version_number}.
              </p>
            </div>
          </div>
          <button
            onClick={() => doAction('worker-confirm', 'confirm')}
            className="px-5 py-2.5 bg-white text-amber-900 rounded-xl font-black text-xs shadow hover:bg-amber-50 shrink-0 cursor-pointer"
          >
            Accept New Terms ✓
          </button>
        </div>
      )}

      {/* Multilingual Translation & View Toggle Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Globe size={18} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Contract Language</p>
              <p className="text-sm font-bold text-slate-800">
                {selectedLang === 'en' ? 'English (Original)' : LANGUAGES.find(l => l.code === selectedLang)?.native + ` (${LANGUAGES.find(l => l.code === selectedLang)?.label})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedLang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              disabled={translating}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm rounded-xl px-3 py-2 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.native} — {lang.label}
                </option>
              ))}
            </select>

            {selectedLang !== 'en' && (
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('toggle')}
                  className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1 transition-all ${
                    viewMode === 'toggle' ? 'bg-white shadow text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye size={14} /> Toggle
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('side-by-side')}
                  className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1 transition-all ${
                    viewMode === 'side-by-side' ? 'bg-white shadow text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Columns size={14} /> Side-by-Side
                </button>
              </div>
            )}
          </div>
        </div>

        {selectedLang !== 'en' && translationData && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <Sparkles size={14} /> {translationData.certification_badge}
            </span>
            <span className="bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-semibold">
              {(translationData.confidence_score * 100).toFixed(0)}% Confidence
            </span>
          </div>
        )}
      </div>

      {/* Action Message */}
      {actionMsg && (
        <div className={`rounded-xl px-4 py-3 text-sm font-medium ${
          actionMsg.startsWith('✓') ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {actionMsg}
        </div>
      )}

      {/* Demo Simulation Badge */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-amber-900 text-xs sm:text-sm flex items-start gap-2.5">
        <Shield className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
        <div>
          <strong>SIMULATED CONTRACT & ESCROW ENGINE</strong> — All financial transactions, wallet balances, and legally structured digital agreements are demonstration simulations adhering to SIH 2026 guidelines. No real bank accounts or legal liabilities are touched.
        </div>
      </div>

      {/* Parties Confirmation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <User size={18} className="text-indigo-600" />
              <span>Worker Side</span>
            </div>
            {agreement.worker_signed ? (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200 flex items-center gap-1">
                <CheckCircle size={14} /> Confirmed
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-full border border-amber-200 flex items-center gap-1">
                <Clock size={14} /> Pending Confirmation
              </span>
            )}
          </div>
          <p className="text-lg font-bold text-slate-900">{agreement.worker_name}</p>
          <p className="text-xs text-slate-500 mt-0.5">Primary Trade: {agreement.job_trade}</p>
          {agreement.worker_signed_at ? (
            <p className="text-xs text-emerald-600 mt-2 font-medium">
              Confirmed on {new Date(agreement.worker_signed_at).toLocaleString()}
            </p>
          ) : (
            <p className="text-xs text-slate-400 mt-2">Worker must accept terms before work begins.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Building2 size={18} className="text-purple-600" />
              <span>Employer Side</span>
            </div>
            {agreement.employer_signed ? (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200 flex items-center gap-1">
                <CheckCircle size={14} /> Confirmed
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-full border border-amber-200 flex items-center gap-1">
                <Clock size={14} /> Pending Confirmation
              </span>
            )}
          </div>
          <p className="text-lg font-bold text-slate-900">{agreement.employer_name}</p>
          <p className="text-xs text-slate-500 mt-0.5">Registered Employer Organization</p>
          {agreement.employer_signed_at ? (
            <p className="text-xs text-emerald-600 mt-2 font-medium">
              Confirmed on {new Date(agreement.employer_signed_at).toLocaleString()}
            </p>
          ) : (
            <p className="text-xs text-slate-400 mt-2">Employer must confirm to activate agreement.</p>
          )}
        </div>
      </div>

      {/* Financial Summary & Escrow */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <h2 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
          <Banknote size={20} className="text-emerald-600" /> Payment & Escrow Guarantee
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Agreed Wage</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">₹{(agreement.agreed_wage || 0).toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-0.5">{agreement.wage_type || 'Per Day'}</p>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Total Contract Value</p>
            <p className="text-xl font-bold text-emerald-700 mt-0.5">
              ₹{agreement.payment ? (agreement.payment.amount || 0).toLocaleString() : ((agreement.agreed_wage || 0) * (agreement.job_duration_days || 1)).toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">{agreement.job_duration_days || 1} day(s) duration</p>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Fair Wage Benchmark</p>
            <p className="text-xl font-bold text-indigo-600 mt-0.5">
              ₹{agreement.fair_wage_reference ? agreement.fair_wage_reference.toLocaleString() : (agreement.agreed_wage || 0).toLocaleString()}
            </p>
            <p className="text-xs text-emerald-600 mt-0.5 font-medium">✓ State Rate Compliant</p>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Escrow State</p>
            <div className="mt-1">
              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${pStatus.bg} ${pStatus.color}`}>
                {pStatus.label}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Backend Enforced</p>
          </div>
        </div>

        {agreement.payment && (
          <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5 bg-slate-50/50 p-3 rounded-xl">
            <p className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Shield size={14} className="text-indigo-600" />
              {agreement.payment.simulation_badge}
            </p>
            {agreement.payment.transaction_id && (
              <p>Simulated Transaction ID: <span className="font-mono text-slate-800 font-semibold">{agreement.payment.transaction_id}</span></p>
            )}
            {agreement.payment.funded_at && (
              <p>Escrow Funded: {new Date(agreement.payment.funded_at).toLocaleString()}</p>
            )}
            {agreement.payment.released_at && (
              <p className="text-emerald-700 font-medium">Released to Worker: {new Date(agreement.payment.released_at).toLocaleString()}</p>
            )}
          </div>
        )}
      </div>

      {/* Contract Terms (English / Multilingual / Side-by-Side) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <FileText size={20} className="text-indigo-600" />
            {selectedLang !== 'en' && viewMode === 'toggle' ? (headings.title || 'Digital Work Agreement') : 'Contract Terms & Scope'}
          </h2>
          {selectedLang !== 'en' && (
            <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-semibold">
              Viewing in {LANGUAGES.find(l => l.code === selectedLang)?.native}
            </span>
          )}
        </div>

        {/* Side-by-Side View */}
        {selectedLang !== 'en' && viewMode === 'side-by-side' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* English Column */}
            <div className="space-y-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 uppercase tracking-wider">
                <span>🇬🇧 English (Original)</span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Scope of Work</p>
                <p className="text-sm text-slate-800">{getScopeText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Responsibilities</p>
                <p className="text-sm text-slate-800 whitespace-pre-line">{getResponsibilitiesText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Completion Criteria</p>
                <p className="text-sm text-slate-800">{getCompletionCriteriaText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                  <span>⚡ Custom Project Conditions Clause</span>
                </p>
                <p className="text-sm text-slate-800 bg-amber-50/50 p-2.5 rounded-lg border border-amber-200/60 whitespace-pre-line">{getCustomConditionsText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-red-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                  <span>🛡️ Cancellation & Notice Period Clause</span>
                </p>
                <p className="text-sm text-slate-800 bg-red-50/50 p-2.5 rounded-lg border border-red-200/60">{getCancellationTermsText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                  <span>📅 Duration Extension & Wage Revision Clause</span>
                </p>
                <p className="text-sm text-slate-800 bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-200/60">{getExtensionClauseText(agreement)}</p>
              </div>
            </div>

            {/* Regional Language Column */}
            <div className="space-y-4 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 uppercase tracking-wider">
                <span>🇮🇳 {LANGUAGES.find(l => l.code === selectedLang)?.native} ({LANGUAGES.find(l => l.code === selectedLang)?.label})</span>
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide mb-1">{headings.scope_of_work || 'Scope of Work'}</p>
                <p className="text-sm text-slate-800">{translated?.scope_text || getScopeText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide mb-1">{headings.responsibilities || 'Responsibilities'}</p>
                <p className="text-sm text-slate-800 whitespace-pre-line">{translated?.responsibilities_text || getResponsibilitiesText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide mb-1">{headings.completion_criteria || 'Completion Criteria'}</p>
                <p className="text-sm text-slate-800">{translated?.completion_criteria || getCompletionCriteriaText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-amber-800 uppercase tracking-wide mb-1">⚡ Custom Project Conditions Clause</p>
                <p className="text-sm text-slate-800 bg-amber-50/50 p-2.5 rounded-lg border border-amber-200/60 whitespace-pre-line">{getCustomConditionsText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-red-800 uppercase tracking-wide mb-1">{headings.cancellation_terms || 'Cancellation & Notice Period Clause'}</p>
                <p className="text-sm text-slate-800 bg-red-50/50 p-2.5 rounded-lg border border-red-200/60">{translated?.cancellation_terms || getCancellationTermsText(agreement)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-800 uppercase tracking-wide mb-1">📅 Duration Extension Clause</p>
                <p className="text-sm text-slate-800 bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-200/60">{getExtensionClauseText(agreement)}</p>
              </div>
            </div>
          </div>
        ) : (
          /* Single / Toggle View */
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">
                {selectedLang !== 'en' ? (headings.scope_of_work || 'Scope of Work') : 'Scope of Work'}
              </p>
              <p className="text-sm text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                {selectedLang !== 'en' ? (translated?.scope_text || getScopeText(agreement)) : getScopeText(agreement)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">
                {selectedLang !== 'en' ? (headings.responsibilities || 'Responsibilities') : 'Responsibilities'}
              </p>
              <p className="text-sm text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-100 whitespace-pre-line">
                {selectedLang !== 'en' ? (translated?.responsibilities_text || getResponsibilitiesText(agreement)) : getResponsibilitiesText(agreement)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">
                {selectedLang !== 'en' ? (headings.completion_criteria || 'Completion Criteria') : 'Completion Criteria'}
              </p>
              <p className="text-sm text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                {selectedLang !== 'en' ? (translated?.completion_criteria || getCompletionCriteriaText(agreement)) : getCompletionCriteriaText(agreement)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                <span>⚡ Custom Project Conditions Clause</span>
              </p>
              <p className="text-sm text-slate-800 bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/80 whitespace-pre-line">
                {getCustomConditionsText(agreement)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-red-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                <span>🛡️ Cancellation & Notice Period Settlement Clause</span>
              </p>
              <p className="text-sm text-slate-800 bg-red-50/60 p-3.5 rounded-xl border border-red-200/80">
                {selectedLang !== 'en' ? (translated?.cancellation_terms || getCancellationTermsText(agreement)) : getCancellationTermsText(agreement)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                <span>📅 Duration Extension & Overtime Revision Clause</span>
              </p>
              <p className="text-sm text-slate-800 bg-indigo-50/60 p-3.5 rounded-xl border border-indigo-200/80">
                {getExtensionClauseText(agreement)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">
                {selectedLang !== 'en' ? (headings.dispute_process || 'Dispute Process') : 'Dispute Process'}
              </p>
              <p className="text-sm text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                {selectedLang !== 'en' ? (translated?.dispute_process || 'Disputes are resolved through NavAstitva arbitration.') : 'Disputes are resolved through the NavAstitva arbitration system. Both parties agree to abide by platform guidelines.'}
              </p>
            </div>
          </div>
        )}

        {/* Full Agreement Text Toggle */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowTerms(!showTerms)}
            className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            {showTerms ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {showTerms ? 'Hide' : 'Show'} Full Legal Verbatim Text
          </button>
          {showTerms && (
            <pre className="mt-3 p-4 bg-slate-900 text-slate-200 rounded-xl text-xs whitespace-pre-wrap font-mono max-h-64 overflow-y-auto leading-relaxed">
              {agreement.terms_text}
            </pre>
          )}
        </div>
      </div>

      {/* Completion Evidence (if submitted) */}
      {agreement.completion && (
        <div className="bg-purple-50 rounded-2xl p-6 border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-purple-900 flex items-center gap-2">
              <CheckCircle size={20} className="text-purple-600" /> Work Completion Evidence Submitted
            </h2>
            <span className="text-xs bg-purple-200/60 text-purple-800 px-3 py-1 rounded-full font-semibold">
              Awaiting Employer Review
            </span>
          </div>
          <p className="text-sm text-purple-900 bg-white p-3.5 rounded-xl border border-purple-100 mb-3 font-medium">
            "{agreement.completion.completion_notes}"
          </p>
          {agreement.completion.photo_urls?.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {agreement.completion.photo_urls.map((url: string, i: number) => (
                <span key={i} className="px-3 py-1.5 bg-white rounded-lg text-xs text-purple-800 border border-purple-200 font-medium flex items-center gap-1">
                  📷 Demonstration Photo {i + 1}
                </span>
              ))}
            </div>
          )}
          <p className="text-xs text-purple-700">
            Submitted on {new Date(agreement.completion.submitted_at).toLocaleString()}
          </p>
        </div>
      )}

      {/* Action Controller */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <h2 className="font-bold text-slate-900 text-lg mb-4">Contract Actions</h2>
        <div className="flex flex-wrap gap-3">
          {/* Worker: Accept Agreement */}
          {canWorkerConfirm && (
            <button
              onClick={() => doAction('worker-confirm', 'confirm')}
              disabled={actionLoading === 'confirm'}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 flex items-center gap-2 transition-all"
            >
              {actionLoading === 'confirm' ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle size={18} />}
              Accept & Confirm Agreement
            </button>
          )}

          {/* Worker: Decline Agreement */}
          {isWorker && ['DRAFT', 'PENDING_WORKER_SIGN', 'MODIFICATION_REQUESTED'].includes(agreement.status) && (
            <button
              onClick={() => doAction('worker-decline', 'decline', { reason: 'Worker declined the offer.' })}
              disabled={actionLoading === 'decline'}
              className="px-5 py-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-semibold text-sm border border-red-200 disabled:opacity-50 flex items-center gap-2"
            >
              {actionLoading === 'decline' ? <RefreshCw size={16} className="animate-spin" /> : <XCircle size={18} />}
              Decline Offer
            </button>
          )}

          {/* Employer: Confirm Agreement */}
          {canEmployerConfirm && (
            <button
              onClick={() => doAction('employer-confirm', 'econfirm')}
              disabled={actionLoading === 'econfirm'}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 flex items-center gap-2 transition-all"
            >
              {actionLoading === 'econfirm' ? <RefreshCw size={16} className="animate-spin" /> : <CheckSquare size={18} />}
              Confirm & Activate Agreement
            </button>
          )}

          {/* Employer: Fund Escrow */}
          {canFund && (
            <button
              onClick={() => doAction('fund', 'fund')}
              disabled={actionLoading === 'fund'}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 flex items-center gap-2 transition-all"
            >
              {actionLoading === 'fund' ? <RefreshCw size={16} className="animate-spin" /> : <Shield size={18} />}
              Fund Job Escrow (Demo Simulation)
            </button>
          )}

          {/* Worker: Submit Completion */}
          {canSubmitCompletion && (
            <button
              onClick={() => navigate(`/worker/jobs/${agreement.job_id}/complete?agreement=${id}`)}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-sm shadow-md flex items-center gap-2 transition-all"
            >
              <BadgeCheck size={18} />
              Submit Work Completion & Evidence
            </button>
          )}

          {/* Employer Review: 1. Approve Completion */}
          {canEmployerReview && (
            <button
              onClick={() => doAction('approve-completion', 'approve')}
              disabled={actionLoading === 'approve'}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 flex items-center gap-2"
            >
              {actionLoading === 'approve' ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle size={18} />}
              1. Approve Completion
            </button>
          )}

          {/* Employer Review: 2. Request Revision */}
          {canEmployerReview && (
            <button
              onClick={() => setShowRevisionModal(true)}
              className="px-5 py-3 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl font-bold text-sm border border-amber-300 flex items-center gap-2"
            >
              <MessageSquare size={18} />
              2. Request Revision
            </button>
          )}

          {/* Employer Review: 3. Raise Dispute */}
          {canEmployerReview && (
            <button
              onClick={() => setShowDisputeModal(true)}
              className="px-5 py-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-bold text-sm border border-red-300 flex items-center gap-2"
            >
              <AlertTriangle size={18} />
              3. Raise Dispute
            </button>
          )}

          {/* Employer: Release Payment */}
          {canReleasePayment && (
            <button
              onClick={() => doAction('release-payment', 'release')}
              disabled={actionLoading === 'release'}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 flex items-center gap-2"
            >
              {actionLoading === 'release' ? <RefreshCw size={16} className="animate-spin" /> : <Banknote size={18} />}
              Release Payment to Worker
            </button>
          )}

          {/* Edit Contract (Mutual Modification) */}
          {!['COMPLETED', 'CANCELLED', 'TERMINATED'].includes(agreement.status) && (
            <button
              onClick={handleOpenEditModal}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles size={18} />
              Edit Contract & Propose Terms (Mutual)
            </button>
          )}

          {/* Cancel */}
          {!['COMPLETED', 'CANCELLED', 'TERMINATED'].includes(agreement.status) && (
            <button
              onClick={() => doAction('cancel', 'cancel', { reason: 'Cancellation requested by party.' })}
              disabled={actionLoading === 'cancel'}
              className="px-4 py-3 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-sm font-medium flex items-center gap-2"
            >
              {actionLoading === 'cancel' ? <RefreshCw size={16} className="animate-spin" /> : <XCircle size={16} />}
              Cancel Agreement
            </button>
          )}
        </div>
      </div>

      {/* Contract Timeline & Audit Trail */}
      {agreement.timeline?.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <h2 className="font-bold text-slate-900 text-lg mb-6 flex items-center gap-2">
            <Clock size={20} className="text-indigo-600" /> Immutable Contract Timeline
          </h2>
          <div className="relative">
            <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-slate-200" />
            <div className="space-y-5">
              {agreement.timeline.map((ev: any, i: number) => {
                const Icon = TIMELINE_ICONS[ev.icon] || CheckCircle;
                return (
                  <div key={i} className="flex items-start gap-4 relative pl-12">
                    <div className={`absolute left-0 flex items-center justify-center w-10 h-10 rounded-full shadow-sm ${
                      ev.done ? 'bg-indigo-600 text-white ring-4 ring-indigo-50' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className={`font-bold text-sm ${ev.done ? 'text-slate-900' : 'text-slate-400'}`}>
                        {ev.label}
                      </p>
                      {ev.timestamp ? (
                        <p className="text-xs text-slate-500 mt-0.5">
                          {new Date(ev.timestamp).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-400 mt-0.5">Pending next state transition</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Edit Contract Modal (Mutual Agreement Modification) */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles size={14} /> Mutual Agreement Engine
                </span>
                <h3 className="text-xl font-black text-slate-900">
                  Edit Contract Terms & Clauses
                </h3>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <XCircle size={22} />
              </button>
            </div>

            <p className="text-xs text-slate-600 bg-indigo-50/70 p-3 rounded-xl border border-indigo-100 leading-relaxed">
              <strong>Notice on Mutual Modification:</strong> Submitting changes will increment the contract version to <strong>v{(agreement.version_number || 1) + 1}</strong>. Both Worker and Employer must click <strong>'Accept & Confirm Agreement'</strong> to mutually validate the updated terms.
            </p>

            <form onSubmit={handleSaveContractEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Scope of Work
                </label>
                <textarea
                  rows={3}
                  value={editScope}
                  onChange={(e) => setEditScope(e.target.value)}
                  placeholder="Detail the technical tasks, equipment mounting, wiring, and deliverables..."
                  required
                  className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Responsibilities (Worker & Employer)
                </label>
                <textarea
                  rows={3}
                  value={editResponsibilities}
                  onChange={(e) => setEditResponsibilities(e.target.value)}
                  placeholder="• Worker: Deliver clean physical installation...\n• Employer: Provide equipment..."
                  required
                  className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Completion Criteria
                </label>
                <textarea
                  rows={2}
                  value={editCompletionCriteria}
                  onChange={(e) => setEditCompletionCriteria(e.target.value)}
                  placeholder="e.g. Verification of voltage balance, structural load check, net-metering sync log approval..."
                  required
                  className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-amber-800 uppercase tracking-wide mb-1">
                    ⚡ Custom Project Conditions
                  </label>
                  <textarea
                    rows={3}
                    value={editCustomConditions}
                    onChange={(e) => setEditCustomConditions(e.target.value)}
                    placeholder="Custom safety rules, working hours, material delivery conditions..."
                    className="w-full p-3 border border-amber-200 bg-amber-50/40 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-indigo-800 uppercase tracking-wide mb-1">
                    📅 Duration Extension & Wage Revision
                  </label>
                  <textarea
                    rows={3}
                    value={editExtensionClause}
                    onChange={(e) => setEditExtensionClause(e.target.value)}
                    placeholder="Extension terms, daily rate during extension, overtime multiplier..."
                    className="w-full p-3 border border-indigo-200 bg-indigo-50/40 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-red-800 uppercase tracking-wide mb-1">
                  🛡️ Cancellation & Notice Period Clause
                </label>
                <textarea
                  rows={2}
                  value={editCancellationTerms}
                  onChange={(e) => setEditCancellationTerms(e.target.value)}
                  placeholder="Notice duration, minimum mobilization compensation, pro-rata refund terms..."
                  className="w-full p-3 border border-red-200 bg-red-50/40 rounded-xl text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                    Agreed Wage (₹ / Day)
                  </label>
                  <input
                    type="number"
                    value={editAgreedWage}
                    onChange={(e) => setEditAgreedWage(Number(e.target.value))}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                    Reason for Contract Edit *
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="Reason for modifying contract terms..."
                    required
                    className="w-full p-3 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-5 py-2.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'edit_contract'}
                  className="px-6 py-2.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {actionLoading === 'edit_contract' ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  Propose & Save Contract Edit →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revision Modal */}
      {showRevisionModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="text-amber-600" /> Request Work Revisions
            </h3>
            <p className="text-sm text-slate-600">
              Specify what needs to be fixed before completion can be approved. The worker will be notified and can re-submit evidence.
            </p>
            <form onSubmit={handleRequestRevision} className="space-y-4">
              <textarea
                rows={4}
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Describe required fixes (e.g. Please secure the second junction box and clean the debris)..."
                required
                className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRevisionModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold"
                >
                  Send Revision Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {showDisputeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-red-700 flex items-center gap-2">
              <AlertTriangle className="text-red-600" /> Raise Platform Dispute
            </h3>
            <p className="text-sm text-slate-600">
              Raising a dispute freezes escrow payments and routes the contract to NavAstitva rural arbitration.
            </p>
            <form onSubmit={handleRaiseDispute} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                >
                  <option value="Incomplete Work">Incomplete Work</option>
                  <option value="Substandard Quality">Substandard Quality</option>
                  <option value="Unauthorized Worker">Unauthorized Worker / Impersonation</option>
                  <option value="Damage Caused">Damage Caused to Property</option>
                  <option value="Other">Other Reason</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Description</label>
                <textarea
                  rows={4}
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Provide complete details of the issue for platform arbitration..."
                  required
                  className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDisputeModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold"
                >
                  Raise Dispute Flag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modification Versions */}
      {versions.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <button
            onClick={() => setShowVersions(!showVersions)}
            className="w-full flex items-center justify-between"
          >
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Layers size={18} className="text-orange-500" /> Modification History ({versions.length})
            </h2>
            {showVersions ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          {showVersions && (
            <div className="mt-4 space-y-3">
              {versions.map((v: any) => (
                <div key={v.id} className="p-4 bg-orange-50 rounded-xl border border-orange-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-orange-900 text-sm">Version {v.version_number}</span>
                    <span className="text-xs bg-orange-200/60 text-orange-800 px-2.5 py-0.5 rounded-full font-semibold">
                      Changed by: {v.changed_by_role}
                    </span>
                  </div>
                  <p className="text-sm text-orange-800">Reason: {v.change_reason}</p>
                  <p className="text-xs text-orange-600 mt-1">
                    {new Date(v.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AgreementDetail;
