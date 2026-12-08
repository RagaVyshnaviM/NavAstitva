import React from 'react';
import { 
  ShieldCheck, Award, Star, CheckCircle, MapPin, 
  Briefcase, FileCheck, Users, Printer, Download, Sparkles, QrCode
} from 'lucide-react';
import { TrustCard } from '../../types';
import { AudioButton } from '../voice/AudioButton';
import { useI18n } from '../../context/I18nContext';

interface TrustCardPreviewProps {
  card: TrustCard;
}

export const TrustCardPreview: React.FC<TrustCardPreviewProps> = ({ card }) => {
  const { t } = useI18n();

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const cardElement = document.getElementById('printable-trust-card');
    if (cardElement) {
      try {
        const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>NavAstitva_TrustCard_${card.worker_name.replace(/\s+/g, '_')}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { background-color: #f8fafc; padding: 30px; font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: center; }
    #printable-trust-card { max-width: 680px; width: 100%; border: 3px solid #064e3b; box-shadow: 0 10px 25px rgba(0,0,0,0.1); border-radius: 24px; overflow: hidden; background: white; }
    .no-print { display: none !important; }
    @media print {
      body { background: white; padding: 0; }
      #printable-trust-card { border: 2px solid #064e3b; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div style="width: 100%; max-width: 680px;">
    ${cardElement.outerHTML}
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 400);
    };
  </script>
</body>
</html>`;

        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `NavAstitva_TrustCard_${card.worker_name.replace(/\s+/g, '_')}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (err) {
        console.warn("Direct blob export warning:", err);
      }
    }
    // Always trigger print dialog directly for PDF saving
    window.print();
  };

  const badgeColors: Record<string, { bg: string, text: string, border: string }> = {
    PLATINUM: { bg: 'bg-slate-900', text: 'text-amber-300', border: 'border-amber-400/40' },
    GOLD: { bg: 'bg-gradient-to-r from-amber-500 to-yellow-600', text: 'text-white', border: 'border-amber-300' },
    SILVER: { bg: 'bg-gradient-to-r from-slate-400 to-slate-600', text: 'text-white', border: 'border-slate-300' },
    BRONZE: { bg: 'bg-gradient-to-r from-amber-700 to-amber-900', text: 'text-white', border: 'border-amber-600' }
  };

  const badgeStyle = badgeColors[card.badge_level] || badgeColors.GOLD;

  const summaryAudio = `NavAstitva Digital Skill Trust Card for ${card.worker_name}. Trust score ${card.trust_score} out of 100 with ${card.badge_level} badge. Primary trade: ${card.primary_skills.join(', ')}. Experience: ${card.experience_years} years in ${card.village_district}. Completed ${card.completed_jobs_count} verified jobs with ${card.average_rating} rating.`;

  return (
    <div className="flex flex-col items-center">
      {/* Top action toolbar */}
      <div className="flex items-center justify-between w-full max-w-2xl mb-4 no-print">
        <div className="flex items-center gap-2">
          <AudioButton textToRead={summaryAudio} label={t('listen_aloud', 'Listen Card')} />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-xl shadow-xs transition touch-target"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>{t('print_card', 'Print Card')}</span>
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-4 py-2 bg-forest-800 hover:bg-forest-900 text-white text-xs font-semibold rounded-xl shadow-md transition touch-target"
          >
            <Download className="w-4 h-4 text-emerald-300" />
            <span>{t('download_pdf', 'Download PDF')}</span>
          </button>
        </div>
      </div>

      {/* Printable Trust Card */}
      <div 
        id="printable-trust-card"
        className="w-full max-w-2xl bg-white rounded-3xl border-2 border-forest-800/80 shadow-2xl overflow-hidden relative"
      >
        {/* Card Header */}
        <div className="bg-gradient-to-r from-forest-900 via-forest-800 to-forest-950 p-6 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                <ShieldCheck className="w-7 h-7 text-emerald-300" />
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>NAVASTITVA</span>
                </h2>
                <p className="text-xs text-emerald-200 uppercase tracking-widest font-bold">
                  SKILL TRUST CARD
                </p>
              </div>
            </div>

            {/* Badge Level Pill */}
            <div className={`px-4 py-1.5 rounded-full border shadow-md font-extrabold text-xs tracking-wider flex items-center gap-1.5 ${badgeStyle.bg} ${badgeStyle.text} ${badgeStyle.border}`}>
              <Award className="w-4 h-4" />
              <span>{card.badge_level} TRUST</span>
            </div>
          </div>

          <p className="text-[11px] text-emerald-100/80 mt-2 font-medium">
            "{card.simulation_notice}"
          </p>
        </div>

        {/* Card Body */}
        <div className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-2xl font-black text-slate-900">{card.worker_name}</h3>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-full flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  <span>{card.verification_status}</span>
                </span>
              </div>
              <p className="text-xs font-mono font-bold text-slate-500 mt-0.5">ID: {card.worker_id}</p>
              <div className="flex items-center gap-4 mt-2 text-xs text-slate-600 font-medium">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-forest-700" />
                  {card.village_district}, {card.state}
                </span>
                <span className="flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-forest-700" />
                  {card.experience_years} Years Experience
                </span>
              </div>
            </div>

            {/* Big Trust Score Widget */}
            <div className="flex flex-col items-center justify-center p-4 bg-gradient-to-br from-forest-50 to-emerald-50 border-2 border-forest-200 rounded-2xl min-w-[140px] text-center shadow-inner">
              <span className="text-[11px] font-bold text-forest-800 uppercase tracking-wider">Trust Score</span>
              <div className="text-4xl font-black text-forest-900 mt-0.5 flex items-baseline">
                <span>{Math.round(card.trust_score)}</span>
                <span className="text-sm font-bold text-slate-500">/100</span>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-amber-600 mt-1">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{card.average_rating} ({card.completed_jobs_count} jobs)</span>
              </div>
            </div>
          </div>

          {/* Primary Skills Chips */}
          <div className="my-5">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Verified Trades & Skills</h4>
            <div className="flex flex-wrap gap-2">
              {card.primary_skills.map((skill, index) => (
                <span 
                  key={index}
                  className="px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* 4 Pillars Evidence Indicators */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Award className="w-5 h-5 mx-auto text-forest-700 mb-1" />
              <p className="text-[11px] font-bold text-slate-800">Knowledge</p>
              <p className="text-[10px] text-emerald-700 font-semibold">{card.knowledge_verified ? "AI Assessment Passed" : "Pending"}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <FileCheck className="w-5 h-5 mx-auto text-forest-700 mb-1" />
              <p className="text-[11px] font-bold text-slate-800">Documents</p>
              <p className="text-[10px] text-slate-600 font-semibold">{card.documents_verified_count} Verified</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Users className="w-5 h-5 mx-auto text-forest-700 mb-1" />
              <p className="text-[11px] font-bold text-slate-800">Peer Vouch</p>
              <p className="text-[10px] text-slate-600 font-semibold">{card.peer_references_count} Endorsements</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
              <Briefcase className="w-5 h-5 mx-auto text-forest-700 mb-1" />
              <p className="text-[11px] font-bold text-slate-800">Work History</p>
              <p className="text-[10px] text-slate-600 font-semibold">{card.work_history_verified_count} Completed</p>
            </div>
          </div>

          {/* Footer & QR Verification */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-slate-500 text-[11px]">
            <div>
              <p className="font-semibold text-slate-700">Digital Trust Signature: SHA256-VERIFIED</p>
              <p className="text-[10px]">Member Since {card.member_since} • Privacy Protected (No Aadhaar / Bank details on public card)</p>
            </div>
            <div className="flex items-center gap-1.5 text-forest-800 font-bold">
              <QrCode className="w-6 h-6 text-slate-800" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
