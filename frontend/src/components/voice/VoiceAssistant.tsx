import React, { useState } from 'react';
import { 
  Mic, MicOff, Volume2, X, Send, Sparkles, AlertCircle, 
  ArrowRight, CheckCircle2, HelpCircle, LayoutDashboard, User, 
  ShieldCheck, Award, ShieldAlert, Search, FileText, Briefcase, 
  Banknote, Star, Bell, Clock, History, Folder, LogOut 
} from 'lucide-react';
import { useVoice } from '../../context/VoiceContext';
import { useI18n } from '../../context/I18nContext';
import { VOICE_INTENTS, VoiceIntentConfig } from '../../services/voiceCommandRegistry';

const ICON_MAP: Record<string, any> = {
  LayoutDashboard,
  User,
  ShieldCheck,
  Award,
  ShieldAlert,
  Search,
  FileText,
  Briefcase,
  Banknote,
  Star,
  Bell,
  Clock,
  History,
  Folder,
  LogOut
};

export const VoiceAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const { 
    isListening, 
    isSupported, 
    transcript, 
    confidence, 
    isSpeaking, 
    error, 
    assistantState,
    lastMatchResult,
    startListening, 
    stopListening, 
    speak, 
    executeCommand,
    selectCandidateIntent,
    resetState 
  } = useVoice();
  
  const { t, language } = useI18n();

  const handleOpen = () => {
    setIsOpen(true);
    resetState();
    const GREETINGS: Record<string, string> = {
      hi: 'नवास्तित्व आवाज़ सहायक में आपका स्वागत है। अपना आदेश बोलें।',
      te: 'నవాస్తిత్వ వాయిస్ అసిస్టెంట్‌కి స్వాగతం. మీ ఆదేశాన్ని చెప్పండి.',
      ta: 'நவாஸ்தித்வா குரல் உதவியாளருக்கு வரவேற்கிறோம். உங்கள் கட்டளையைக் கூறுங்கள்.',
      mr: 'नवास्तित्व आवाज सहाय्यकामध्ये आपले स्वागत आहे. आपला संदेश बोला.',
      bn: 'নবাস্তিত্ব ভয়েস অ্যাসিস্ট্যান্টে আপনাকে স্বাগতম। আপনার কমান্ড বলুন।',
      kn: 'ನವಾಸ್ತಿತ್ವ ಧ್ವನಿ ಸಹಾಯಕಕ್ಕೆ ಸ್ವಾಗತ. ನಿಮ್ಮ ಆದೇಶವನ್ನು ಹೇಳಿ.',
      gu: 'નવાસ્તિત્વ વોઇસ આસિસ્ટન્ટમાં આપનું સ્વાગત છે. તમારો આદેશ બોલો.',
      or: 'ନୱାସ୍ତିତ୍ଵ ଭଏସ ସହାୟକକୁ ସ୍ୱାଗତ। ଆପଣଙ୍କର ନିର୍ଦ୍ଦେଶ କୁହନ୍ତୁ।',
      pa: 'ਨਵਾਸਤਿਤਵ ਵੌਇਸ ਸਹਾਇਕ ਵਿੱਚ ਤੁਹਾਡਾ ਸਵਾਗਤ ਹੈ। ਆਪਣਾ ਹੁਕਮ ਬੋਲੋ।',
      ml: 'നവാസ്തിത്വ വോയിസ് അസിസ്റ്റന്റിലേക്ക് സ്വാഗതം. നിങ്ങളുടെ കമാൻഡ് പറയുക.',
      as: 'নৱা অস্তিত্ব ভইচ সহায়কলৈ স্বাগতম। আপোনাৰ নিৰ্দেশ কওক।',
      en: 'Welcome to NavAstitva Voice Assistant. Speak your command.'
    };
    const welcomeGreeting = GREETINGS[language] || GREETINGS.en;
    speak(welcomeGreeting);
    if (isSupported) {
      startListening();
    }
  };

  const handleClose = () => {
    stopListening();
    resetState();
    setIsOpen(false);
  };

  const handleToggleListen = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSendTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    const handled = executeCommand(typedInput);
    if (handled) {
      setTypedInput('');
      setTimeout(() => setIsOpen(false), 1200);
    }
  };

  const handleCandidateClick = (intent: VoiceIntentConfig) => {
    selectCandidateIntent(intent);
    setIsOpen(false);
  };

  const sampleIntentKeys: (keyof typeof VOICE_INTENTS)[] = [
    'VIEW_JOBS',
    'VIEW_TRUST_SCORE',
    'VIEW_PROFILE',
    'VIEW_EVIDENCE',
    'START_ASSESSMENT',
    'VIEW_PAYMENTS'
  ];

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={handleOpen}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-forest-800 to-forest-900 hover:from-forest-900 hover:to-forest-950 text-white rounded-full shadow-xl hover:shadow-2xl border-2 border-emerald-400/30 transition-all duration-300 transform hover:scale-105 active:scale-95 group touch-target"
      >
        <div className="relative">
          <Mic className="w-5 h-5 text-emerald-300 animate-pulse" />
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
        </div>
        <span className="font-semibold text-sm tracking-wide">{t('ask_navastitva')}</span>
      </button>

      {/* Voice Assistant Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 flex flex-col relative overflow-hidden max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-forest-100 text-forest-800 rounded-xl">
                  <Sparkles className="w-5 h-5 text-forest-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{t('voice_assistant')}</h3>
                  <p className="text-xs text-slate-500">
                    NavAstitva Multilingual Engine ({language === 'hi' ? 'हिन्दी' : (language === 'te' ? 'తెలుగు' : 'English')})
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Assistant Visualizer & State Badge */}
            <div className="my-6 flex flex-col items-center justify-center text-center">
              {isSupported ? (
                <>
                  <div className="relative mb-4">
                    {isListening && (
                      <div className="absolute inset-0 rounded-full bg-forest-400/30 animate-ping" />
                    )}
                    <button
                      onClick={handleToggleListen}
                      className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all transform active:scale-95 ${
                        isListening
                          ? 'bg-red-600 text-white shadow-red-500/30'
                          : assistantState === 'SUCCESS'
                          ? 'bg-emerald-600 text-white shadow-emerald-500/30'
                          : assistantState === 'ERROR'
                          ? 'bg-amber-600 text-white shadow-amber-500/30'
                          : 'bg-forest-800 hover:bg-forest-900 text-white shadow-forest-800/30'
                      }`}
                    >
                      {isListening ? (
                        <MicOff className="w-9 h-9 animate-pulse" />
                      ) : assistantState === 'SUCCESS' ? (
                        <CheckCircle2 className="w-9 h-9" />
                      ) : (
                        <Mic className="w-9 h-9" />
                      )}
                    </button>
                  </div>

                  {/* Waveform Animation */}
                  {isListening && (
                    <div className="flex items-center gap-1.5 h-8 my-2">
                      <span className="w-1.5 h-4 bg-forest-600 rounded-full animate-wave-1"></span>
                      <span className="w-1.5 h-6 bg-forest-600 rounded-full animate-wave-2"></span>
                      <span className="w-1.5 h-8 bg-forest-700 rounded-full animate-wave-3"></span>
                      <span className="w-1.5 h-6 bg-forest-600 rounded-full animate-wave-4"></span>
                      <span className="w-1.5 h-3 bg-forest-600 rounded-full animate-wave-1"></span>
                    </div>
                  )}

                  {/* Status Indicator Text */}
                  <p className="text-sm font-semibold text-slate-800 mt-1">
                    {isListening 
                      ? t('listening') 
                      : assistantState === 'PROCESSING'
                      ? (language === 'hi' ? 'आदेश समझा जा रहा है...' : language === 'te' ? 'ఆదేశం పరిశీలిస్తున్నాము...' : 'Processing command...')
                      : assistantState === 'SUCCESS'
                      ? (language === 'hi' ? 'नेविगेट किया जा रहा है!' : language === 'te' ? 'ఓపెన్ చేస్తున్నాము!' : 'Opening requested page!')
                      : t('speak_prompt')
                    }
                  </p>

                  {/* Live Transcript Display */}
                  {transcript && (
                    <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl w-full text-slate-800 text-sm italic">
                      "{transcript}"
                    </div>
                  )}

                  {/* Error Notification */}
                  {error && (
                    <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center justify-center gap-1.5 w-full">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-left w-full mb-4">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-amber-900">Voice Input Unsupported</h4>
                      <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                        {t('voice_unavailable')}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Did You Mean? / Low-Confidence Candidate Chips */}
            {assistantState === 'ERROR' && lastMatchResult?.candidateIntents && lastMatchResult.candidateIntents.length > 0 && (
              <div className="mb-4 p-4 bg-amber-50/70 border border-amber-200 rounded-2xl">
                <div className="flex items-center gap-2 mb-2 text-amber-900 font-bold text-xs">
                  <HelpCircle className="w-4 h-4 text-amber-600" />
                  <span>
                    {language === 'hi' ? 'क्या आपका मतलब इनमें से कुछ था?' : language === 'te' ? 'మీరు వీటిలో దేనినైనా ఉద్దేశించారా?' : 'Did you mean one of these?'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {lastMatchResult.candidateIntents.slice(0, 3).map((intent) => {
                    const IconComponent = ICON_MAP[intent.icon] || Compass;
                    return (
                      <button
                        key={intent.id}
                        onClick={() => handleCandidateClick(intent)}
                        className="flex flex-col items-center justify-center p-3 bg-white hover:bg-forest-50 border border-amber-200 hover:border-forest-300 rounded-xl text-xs font-bold text-slate-800 transition active:scale-95 shadow-xs"
                      >
                        <IconComponent className="w-5 h-5 text-forest-700 mb-1" />
                        <span className="text-center truncate w-full">{intent.label[language] || intent.label.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Voice Command Sample Chips */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {t('try_saying')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {sampleIntentKeys.map((key) => {
                  const intent = VOICE_INTENTS[key];
                  const IconComponent = ICON_MAP[intent.icon] || Compass;
                  const displayPhrase = intent.phrases[language]?.[0] || intent.phrases.en[0];
                  return (
                    <button
                      key={intent.id}
                      onClick={() => {
                        executeCommand(displayPhrase);
                      }}
                      className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-forest-50 hover:border-forest-200 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:text-forest-900 transition text-left group"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <IconComponent className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                        <span className="capitalize truncate">{displayPhrase}</span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-forest-700 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typed Fallback Input */}
            <form onSubmit={handleSendTyped} className="relative mt-2">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={t('type_command_placeholder')}
                className="w-full pl-4 pr-12 py-3 bg-slate-100 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-forest-700 focus:bg-white transition"
              />
              <button
                type="submit"
                disabled={!typedInput.trim()}
                className="absolute right-2 top-2 p-2 bg-forest-800 text-white rounded-xl hover:bg-forest-900 disabled:opacity-40 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
