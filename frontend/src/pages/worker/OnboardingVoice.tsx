import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Mic, MicOff, Volume2, Sparkles, CheckCircle2, RotateCcw, 
  ArrowRight, ArrowLeft, Wrench, MapPin, Briefcase, Calendar, Check, AlertCircle
} from 'lucide-react';
import { useVoice } from '../../context/VoiceContext';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

interface OnboardingStep {
  id: string;
  field: string;
  title: string;
  question: string;
  audioPrompt: string;
  icon: any;
  options?: string[];
  placeholder: string;
}

export const OnboardingVoice: React.FC = () => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [formData, setFormData] = useState({
    full_name: '',
    district: 'Medak',
    state: 'Telangana',
    village: 'Narsapur',
    primary_trade: 'Carpenter',
    experience_years: 5,
    languages: 'Hindi, Telugu, English',
    availability_status: 'AVAILABLE',
    daily_wage_expected: 750
  });

  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const { isListening, isSupported, transcript, startListening, stopListening, speak, error } = useVoice();
  const { t, language } = useI18n();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const steps: OnboardingStep[] = [
    {
      id: 'name',
      field: 'full_name',
      title: 'Your Name (आपका नाम / మీ పేరు)',
      question: language === 'hi' ? 'आपका पूरा नाम क्या है?' : (language === 'te' ? 'మీ పూర్తి పేరు ఏమిటి?' : 'What is your full name?'),
      audioPrompt: language === 'hi' ? 'कृपया अपना पूरा नाम बताएं।' : (language === 'te' ? 'దయచేసి మీ పూర్తి పేరు చెప్పండి.' : 'Please tell us your full name.'),
      icon: Briefcase,
      placeholder: 'e.g. Ramesh Kumar'
    },
    {
      id: 'skill',
      field: 'primary_trade',
      title: 'Primary Craft or Trade (आपका मुख्य हुनर / మీ ప్రధాన నైపుణ్యం)',
      question: language === 'hi' ? 'आपका मुख्य काम या हुनर क्या है?' : (language === 'te' ? 'మీ ముఖ్య వృత్తి లేదా నైపుణ్యం ఏమిటి?' : 'What is your primary craft or skill?'),
      audioPrompt: language === 'hi' ? 'आप क्या काम करते हैं? जैसे बढ़ई, बिजली मिस्त्री, प्लंबर, सोलर तकनीशियन।' : (language === 'te' ? 'మీ పని ఏమిటి? వడ్రంగి, ఎలక్ట్రీషియన్, ప్లంబర్, సోలార్ టెక్నీషియన్.' : 'What work do you do? e.g. Carpenter, Electrician, Plumber, Solar Technician.'),
      icon: Wrench,
      options: ['Carpenter', 'Electrician', 'Plumber', 'Solar Technician', 'Masonry', 'Organic Farmer', 'Handloom Weaver'],
      placeholder: 'e.g. Carpenter'
    },
    {
      id: 'experience',
      field: 'experience_years',
      title: 'Years of Experience (कार्य अनुभव / అనుభవం)',
      question: language === 'hi' ? 'आपको इस काम में कितने वर्षों का अनुभव है?' : (language === 'te' ? 'మీకు ఈ పనిలో ఎన్ని సంవత్సరాల అనుభవం ఉంది?' : 'How many years of experience do you have?'),
      audioPrompt: language === 'hi' ? 'आपको कितने वर्षों का अनुभव है?' : (language === 'te' ? 'మీకు ఎన్ని ఏళ్ళ అనుభవం ఉంది?' : 'How many years have you been working in this trade?'),
      icon: Calendar,
      options: ['1 year', '3 years', '5 years', '7+ years'],
      placeholder: 'e.g. 5'
    },
    {
      id: 'location',
      field: 'district',
      title: 'District & State (जिला और राज्य / జిల్లా మరియు ప్రాంతం)',
      question: language === 'hi' ? 'आप किस जिले या गांव में काम करना चाहते हैं?' : (language === 'te' ? 'మీరు ఏ జిల్లా లేదా గ్రామంలో పని చేస్తారు?' : 'Which district or village do you work in?'),
      audioPrompt: language === 'hi' ? 'अपना जिला और राज्य बताएं।' : (language === 'te' ? 'మీ జిల్లా మరియు ప్రాంతం చెప్పండి.' : 'Please tell your district and preferred work region.'),
      icon: MapPin,
      options: ['Medak, Telangana', 'Sangareddy, Telangana', 'Rangareddy, Telangana', 'Warangal, Telangana'],
      placeholder: 'e.g. Medak, Telangana'
    }
  ];

  const currentStep = steps[currentStepIndex];

  // Auto-speak prompt on step transition or language change
  useEffect(() => {
    speak(currentStep.audioPrompt);
    const val = (formData as any)[currentStep.field]?.toString() || '';
    setSpokenTranscript(val);
  }, [currentStepIndex, language]);

  // Live updates while speech recognition is active
  useEffect(() => {
    if (isListening && transcript) {
      setSpokenTranscript(transcript);
      setFormData(prev => ({
        ...prev,
        [currentStep.field]: transcript
      }));
    }
  }, [transcript, isListening, currentStep.field]);

  const handleVoiceListen = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening((text) => {
        setSpokenTranscript(text);
        setFormData(prev => ({
          ...prev,
          [currentStep.field]: text
        }));
      });
    }
  };

  const handleOptionSelect = (val: string) => {
    let cleanVal: any = val;
    if (currentStep.field === 'experience_years') {
      cleanVal = parseInt(val) || 3;
    }
    setFormData(prev => ({ ...prev, [currentStep.field]: cleanVal }));
    setSpokenTranscript(val);
  };

  const handleNext = async () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      // Final Submit
      setIsSaving(true);
      try {
        await api.post('/workers/onboarding-voice', {
          full_name: formData.full_name || user?.name || "Ramesh Kumar",
          primary_trade: formData.primary_trade,
          experience_years: Number(formData.experience_years) || 3,
          village: formData.village,
          district: formData.district,
          state: formData.state,
          languages: formData.languages,
          daily_wage_expected: Number(formData.daily_wage_expected) || 750,
          availability_status: formData.availability_status
        });
        await refreshUser();
        navigate('/worker/dashboard');
      } catch (e) {
        console.warn("Onboarding save error:", e);
        const storedUser = JSON.parse(localStorage.getItem('navastitva_user') || '{}');
        localStorage.setItem('navastitva_user', JSON.stringify({
          ...storedUser,
          name: formData.full_name || storedUser.name || "Ramesh Kumar",
          trade: formData.primary_trade
        }));
        navigate('/worker/dashboard');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-xl mx-auto w-full">
        
        {/* Top Progress bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-bold text-forest-900 mb-2">
            <span>Step {currentStepIndex + 1} of {steps.length}</span>
            <span>{Math.round(((currentStepIndex + 1) / steps.length) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div 
              className="bg-forest-700 h-full transition-all duration-500 rounded-full"
              style={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Wizard Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
          
          <div className="flex items-center justify-between mb-4">
            <span className="px-3 py-1 bg-emerald-100 text-forest-900 text-xs font-bold rounded-full flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-forest-700" />
              <span>Voice-Assisted Onboarding</span>
            </span>

            <button
              onClick={() => speak(currentStep.audioPrompt)}
              className="p-2 bg-slate-100 hover:bg-forest-100 text-forest-800 rounded-xl transition cursor-pointer"
              title="Listen prompt again"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
            {currentStep.title}
          </h3>
          <p className="text-sm text-slate-600 mb-6 font-medium leading-relaxed">
            {currentStep.question}
          </p>

          {error && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Voice input hub */}
          <div className="p-6 bg-gradient-to-br from-forest-50/70 to-emerald-50/70 border border-forest-100 rounded-3xl flex flex-col items-center justify-center text-center my-4 shadow-inner">
            <button
              type="button"
              onClick={handleVoiceListen}
              className={`w-20 h-20 rounded-full flex items-center justify-center shadow-xl transition-all transform active:scale-95 cursor-pointer ${
                isListening 
                  ? 'bg-red-600 text-white animate-pulse shadow-red-500/30' 
                  : 'bg-forest-800 hover:bg-forest-900 text-white shadow-forest-800/30'
              }`}
            >
              {isListening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
            </button>

            <p className="text-xs font-bold text-slate-800 mt-3">
              {isListening ? "Listening... Speak your answer now" : "Tap Mic & Speak in your language (हिंदी / తెలుగు / English)"}
            </p>

            {/* Spoken Transcript Preview */}
            <div className="w-full mt-4">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 text-left">
                {t('transcript_preview')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={spokenTranscript || (formData as any)[currentStep.field] || ''}
                  onChange={(e) => {
                    setSpokenTranscript(e.target.value);
                    setFormData(prev => ({ ...prev, [currentStep.field]: e.target.value }));
                  }}
                  placeholder={currentStep.placeholder}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-forest-700 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Quick Option Buttons for Touch / Non-Voice */}
          {currentStep.options && (
            <div className="my-4">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Or Tap to Select:
              </p>
              <div className="flex flex-wrap gap-2">
                {currentStep.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleOptionSelect(opt)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 touch-target cursor-pointer ${
                      spokenTranscript.includes(opt) || (formData as any)[currentStep.field] === opt
                        ? 'bg-forest-800 text-white shadow-md'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between mt-8 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStepIndex === 0}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30 transition touch-target cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-3 bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold rounded-2xl shadow-lg transition active:scale-95 touch-target cursor-pointer"
            >
              <span>{currentStepIndex === steps.length - 1 ? (isSaving ? "Saving..." : "Enter Dashboard →") : "Next Question"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default OnboardingVoice;
