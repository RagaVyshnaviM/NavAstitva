import React, { useState, useEffect } from 'react';
import { 
  Users, Plus, CheckCircle2, Star, ShieldCheck, 
  AlertCircle, Phone, UserCheck, MessageSquare 
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { AudioButton } from '../../components/voice/AudioButton';
import { PeerReference } from '../../types';
import api from '../../services/api';

export const WorkerReferences: React.FC = () => {
  const [references, setReferences] = useState<PeerReference[]>([]);
  const [refereeName, setRefereeName] = useState('');
  const [refereePhone, setRefereePhone] = useState('');
  const [relation, setRelation] = useState('Gram Sarpanch');
  const [village, setVillage] = useState('Narsapur');
  const [skill, setSkill] = useState('Carpenter');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const { t } = useI18n();

  const fetchReferences = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/peer-references/list');
      setReferences(res.data);
    } catch (err: any) {
      setError("Could not load community references.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReferences();
  }, []);

  const handleRequestVouching = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refereeName || !refereePhone || refereePhone.length < 10) {
      setError("Please provide a valid referee name and 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.post('/peer-references/request', {
        referee_name: refereeName,
        referee_phone: refereePhone,
        referee_relation: relation,
        referee_village: village,
        skill_endorsed: skill,
        comment: comment || "Certified community craftsman of high integrity."
      });

      setRefereeName('');
      setRefereePhone('');
      setComment('');
      setSuccessNotice("Endorsement request created! Sent to referee.");
      setTimeout(() => setSuccessNotice(null), 4000);
      await fetchReferences();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to submit reference request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateVerify = async (refId: string) => {
    try {
      await api.put(`/peer-references/${refId}/simulate-verify`);
      await fetchReferences();
    } catch (err: any) {
      console.warn(err);
    }
  };

  if (loading) {
    return <LoadingState message="Loading community endorsements and peer vouches..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t('references')}</h1>
            <AudioButton textToRead="Community skill vouching. Request skill endorsements from your village Sarpanch, master craftsmen, or fellow workers to earn up to 10 Trust Score points." />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Peer skill vouching • Community reputation • Anti-self-vouching safeguard
          </p>
        </div>

        <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-forest-700" />
          <span>+10 Trust Factor</span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchReferences} />}

      {successNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Request Endorsement Form */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-forest-700" />
          <span>Request Skill Endorsement / Community Vouch</span>
        </h3>

        <form onSubmit={handleRequestVouching} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Referee Full Name (सिफारिशकर्ता का नाम) *
              </label>
              <input
                type="text"
                value={refereeName}
                onChange={(e) => setRefereeName(e.target.value)}
                placeholder="e.g. K. Satyanarayana"
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Referee Mobile Number (मोबाइल नंबर) *
              </label>
              <input
                type="tel"
                value={refereePhone}
                onChange={(e) => setRefereePhone(e.target.value)}
                placeholder="9848022334"
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Relationship / Role (पद / संबंध)
              </label>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              >
                <option value="Gram Sarpanch">Gram Sarpanch (ग्राम सरपंच)</option>
                <option value="Master Craftsman">Master Craftsman / Ustaad (उस्ताद)</option>
                <option value="Contractor">Rural Infrastructure Contractor (ठेकेदार)</option>
                <option value="Cooperative Leader">Cooperative President (सहकारी अध्यक्ष)</option>
                <option value="Fellow Worker">Senior Peer Craftsman (वरिष्ठ साथी)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Skill to Endorse (हुनर)
              </label>
              <input
                type="text"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
                placeholder="e.g. Carpenter"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Village / Mandal (गांव / मंडल)
              </label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g. Narsapur"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Endorsement Request Note
            </label>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g. Please confirm my 5 years of quality timber work in Narsapur."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:ring-2 focus:ring-forest-700 focus:bg-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold rounded-2xl shadow-md transition active:scale-95 disabled:opacity-50 touch-target"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? "Submitting Request..." : "Send Endorsement Request"}</span>
          </button>
        </form>
      </div>

      {/* Community Endorsements List */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
          Community References on File ({references.length})
        </h3>

        {references.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No community endorsements requested yet. Add your village Sarpanch or contractor above.
          </p>
        ) : (
          <div className="space-y-3">
            {references.map((ref) => (
              <div
                key={ref.id}
                className="p-5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-slate-900 text-sm">{ref.referee_name}</h4>
                    <span className="px-2 py-0.5 bg-forest-100 text-forest-900 font-bold rounded-full text-[10px]">
                      {ref.referee_relation}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      ref.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                    }`}>
                      {ref.status}
                    </span>
                  </div>
                  
                  <p className="text-slate-600 font-medium mt-1">
                    Endorsed Skill: <span className="font-bold text-slate-900">{ref.skill_endorsed}</span> • {ref.referee_village || 'Regional'}
                  </p>

                  {ref.comment && (
                    <p className="text-forest-900 font-medium mt-2 bg-white p-2.5 rounded-xl border border-slate-200 italic">
                      "{ref.comment}"
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-4 h-4 fill-amber-500" />
                    <span>{ref.rating} / 5.0 Rating</span>
                  </div>

                  {ref.status !== 'VERIFIED' && (
                    <button
                      onClick={() => handleSimulateVerify(ref.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-xl shadow-xs transition"
                    >
                      Simulate Referee Verification
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
