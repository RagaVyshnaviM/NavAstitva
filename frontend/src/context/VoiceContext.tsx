import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useI18n } from './I18nContext';
import { useAuth } from './AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  matchVoiceIntent, 
  MatchResult, 
  VoiceIntentConfig, 
  VOICE_INTENTS 
} from '../services/voiceCommandRegistry';

export type AssistantState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SUCCESS' | 'ERROR';

interface VoiceContextType {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  confidence: number;
  isSpeaking: boolean;
  error: string | null;
  assistantState: AssistantState;
  lastMatchResult: MatchResult | null;
  startListening: (onResultCallback?: (text: string) => void) => void;
  stopListening: () => void;
  speak: (text: string) => void;
  stopSpeaking: () => void;
  executeCommand: (commandText: string) => boolean;
  selectCandidateIntent: (intent: VoiceIntentConfig) => void;
  resetState: () => void;
}

const VoiceContext = createContext<VoiceContextType | undefined>(undefined);

export const VoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assistantState, setAssistantState] = useState<AssistantState>('IDLE');
  const [lastMatchResult, setLastMatchResult] = useState<MatchResult | null>(null);

  const { language } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const recognitionRef = useRef<any>(null);
  const callbackRef = useRef<((text: string) => void) | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isSupported = typeof window !== 'undefined' && 
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // Map language code to BCP 47 tag for Speech API & Text-to-Speech
  const getLanguageTag = (lang: string) => {
    switch (lang) {
      case 'hi': return 'hi-IN';
      case 'te': return 'te-IN';
      case 'ta': return 'ta-IN';
      case 'mr': return 'mr-IN';
      case 'bn': return 'bn-IN';
      case 'kn': return 'kn-IN';
      case 'gu': return 'gu-IN';
      case 'or': return 'or-IN';
      case 'pa': return 'pa-IN';
      case 'ml': return 'ml-IN';
      case 'as': return 'as-IN';
      default: return 'en-IN';
    }
  };

  const userRole = (user?.role as 'WORKER' | 'EMPLOYER' | 'ADMIN') || 'WORKER';

  useEffect(() => {
    if (isSupported) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        setAssistantState('LISTENING');
        setError(null);
      };

      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = '';
        let currentConf = 0.9;
        let isFinal = false;

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
          if (event.results[i][0].confidence) {
            currentConf = event.results[i][0].confidence;
          }
          if (event.results[i].isFinal) {
            isFinal = true;
          }
        }

        setTranscript(currentTranscript);
        setConfidence(currentConf);

        if (isFinal && currentTranscript.trim()) {
          setAssistantState('PROCESSING');
          if (callbackRef.current) {
            callbackRef.current(currentTranscript);
          } else {
            executeCommand(currentTranscript);
          }
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.warn("Speech recognition event error:", event.error);
        setIsListening(false);
        setAssistantState('ERROR');
        if (event.error === 'not-allowed') {
          setError('Microphone permission denied.');
        } else if (event.error === 'no-speech') {
          setError(
            language === 'hi' ? 'कोई आवाज़ नहीं मिली। कृपया पुनः प्रयास करें।' :
            language === 'te' ? 'మాట్లాడిన ధ్వని లభించలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.' :
            'No speech detected. Please speak louder.'
          );
        } else {
          setError('Speech recognition error occurred.');
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [isSupported, language, userRole]);

  const startListening = (onResultCallback?: (text: string) => void) => {
    if (!isSupported) {
      setError('Voice recognition is not supported in this browser.');
      setAssistantState('ERROR');
      return;
    }
    setTranscript('');
    setError(null);
    setLastMatchResult(null);
    callbackRef.current = onResultCallback || null;
    try {
      if (recognitionRef.current) {
        recognitionRef.current.lang = getLanguageTag(language);
        recognitionRef.current.start();
      }
    } catch (e) {
      console.warn("Speech start error:", e);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      setIsListening(false);
      if (assistantState === 'LISTENING') {
        setAssistantState('IDLE');
      }
    }
  };

  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices && voices.length > 0) {
          setAvailableVoices(voices);
        }
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!text || !text.trim()) return;

    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const targetLangTag = getLanguageTag(language);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLangTag;
      utterance.rate = 0.92;

      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const langCode = language.toLowerCase();
        const matchingVoice = voices.find(v => {
          const vLang = v.lang.toLowerCase().replace('_', '-');
          return (
            vLang === langCode ||
            vLang.startsWith(langCode + '-') ||
            v.name.toLowerCase().includes(langCode === 'hi' ? 'hindi' : langCode === 'te' ? 'telugu' : 'english')
          );
        });

        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (e) => {
        console.warn("SpeechSynthesis utterance error:", e);
        setIsSpeaking(false);
      };

      // Workaround Chromium bug #1059929: cancel() immediately followed by speak() cancels speak()
      setTimeout(() => {
        try {
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.warn("SpeechSynthesis speak execution error:", err);
          setIsSpeaking(false);
        }
      }, 60);

    } catch (e) {
      console.warn("Speech synthesis outer error:", e);
      setIsSpeaking(false);
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // ignore
      }
      setIsSpeaking(false);
    }
  };

  const resetState = () => {
    setAssistantState('IDLE');
    setTranscript('');
    setError(null);
    setLastMatchResult(null);
  };

  // Multilingual Voice Command Router using voiceCommandRegistry
  const executeCommand = (cmd: string): boolean => {
    if (!cmd.trim()) return false;
    setAssistantState('PROCESSING');

    const result = matchVoiceIntent(cmd, language, userRole);
    setLastMatchResult(result);

    if (result.matchedIntent && result.confidence >= 0.35) {
      setAssistantState('SUCCESS');
      if (result.spokenResponse) {
        speak(result.spokenResponse);
      }

      if (result.targetRoute === 'LOGOUT') {
        logout();
        navigate('/login');
      } else if (result.targetRoute) {
        navigate(result.targetRoute);
      }
      return true;
    } else {
      setAssistantState('ERROR');
      if (result.spokenResponse) {
        speak(result.spokenResponse);
      }
      return false;
    }
  };

  const selectCandidateIntent = (intent: VoiceIntentConfig) => {
    setAssistantState('SUCCESS');
    const spokenText = intent.spokenResponse[language] || intent.spokenResponse.en;
    speak(spokenText);

    if (intent.routeByRole.ACTION === 'LOGOUT') {
      logout();
      navigate('/login');
    } else {
      const targetRoute = intent.routeByRole[userRole] || intent.routeByRole.WORKER || '/worker/dashboard';
      navigate(targetRoute);
    }
  };

  return (
    <VoiceContext.Provider value={{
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
      stopSpeaking,
      executeCommand,
      selectCandidateIntent,
      resetState
    }}>
      {children}
    </VoiceContext.Provider>
  );
};

export const useVoice = () => {
  const context = useContext(VoiceContext);
  if (!context) {
    throw new Error('useVoice must be used within a VoiceProvider');
  }
  return context;
};
