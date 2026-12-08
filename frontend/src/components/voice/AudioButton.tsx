import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useVoice } from '../../context/VoiceContext';
import { useI18n } from '../../context/I18nContext';

interface AudioButtonProps {
  textToRead: string;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

const AUDIO_TRANSLATIONS: Record<string, Record<string, string>> = {
  hi: {
    "Recommended jobs matched with your primary craft, district location, and verified Trust Score. Each job includes transparent fair wage analysis.":
      "आपकी प्राथमिक कला, ज़िला स्थान और सत्यापित ट्रस्ट स्कोर से मेल खाते सुझाए गए काम। हर काम में उचित मजदूरी का पारदर्शी विश्लेषण शामिल है।",
    "Digital work agreements. Every contract guarantees fair wages and escrow payment protection before you start work.":
      "डिजिटल कार्य अनुबंध। हर अनुबंध आपके काम शुरू करने से पहले उचित मजदूरी और एस्क्रो भुगतान सुरक्षा की गारंटी देता है।",
    "Your NavAstitva Digital Skill Trust Card. Overall trust score out of 100 with badge. AI-assisted, human-verifiable profile.":
      "आपका नवास्तित्व डिजिटल कौशल ट्रस्ट कार्ड। 100 में से कुल ट्रस्ट स्कोर और बैज। AI-सहायता प्राप्त, मानव-सत्यापन योग्य प्रोफ़ाइल।",
    "AI-assisted trade skill assessment. Answer questions by voice or touch to verify your craftsmanship knowledge and gain up to 25 Trust points.":
      "AI-सहायता प्राप्त ट्रेड कौशल मूल्यांकन। अपने कौशल का सत्यापन करने और 25 ट्रस्ट अंक तक प्राप्त करने के लिए आवाज़ या टच से उत्तर दें।"
  },
  te: {
    "Recommended jobs matched with your primary craft, district location, and verified Trust Score. Each job includes transparent fair wage analysis.":
      "మీ ప్రాథమిక నైపుణ్యం, జిల్లా ప్రాంతం మరియు ధృవీకరించిన ట్రస్ట్ స్కోర్‌తో సరిపోలిన పనులు. ప్రతి పనిలో న్యాయమైన వేతన వివరాలు ఉన్నాయి.",
    "Digital work agreements. Every contract guarantees fair wages and escrow payment protection before you start work.":
      "డిజిటల్ పని ఒప్పందాలు. మీరు పని ప్రారంభించే ముందు ప్రతి ఒప్పందం న్యాయమైన వేతనం మరియు ఎస్క్రో చెల్లింపు రక్షణను గ్యారెంటీ చేస్తుంది.",
    "Your NavAstitva Digital Skill Trust Card. Overall trust score out of 100 with badge. AI-assisted, human-verifiable profile.":
      "మీ నవాస్తిత్వ డిజిటల్ స్కిల్ ట్రస్ట్ కార్డ్. 100కి గాను మొత్తం ట్రస్ట్ స్కోర్ మరియు బ్యాడ్జ్. AI-సహాయక, ధృవీకరించదగిన ప్రొఫైల్.",
    "AI-assisted trade skill assessment. Answer questions by voice or touch to verify your craftsmanship knowledge and gain up to 25 Trust points.":
      "AI-సహాయక వృత్తి నైపుణ్య అంచనా. మీ నైపుణ్యాన్ని ధృవీకరించడానికి మరియు 25 ట్రస్ట్ పాయింట్ల వరకు పొందడానికి వాయిస్ లేదా టచ్ ద్వారా సమాధానం ఇవ్వండి."
  }
};

export const AudioButton: React.FC<AudioButtonProps> = ({
  textToRead,
  size = 'md',
  label,
  className = ''
}) => {
  const { speak, isSpeaking, stopSpeaking } = useVoice();
  const { language } = useI18n();

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSpeaking) {
      stopSpeaking();
    } else {
      const translatedText = (AUDIO_TRANSLATIONS[language] && AUDIO_TRANSLATIONS[language][textToRead]) || textToRead;
      speak(translatedText);
    }
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <button
      onClick={handleClick}
      type="button"
      title="Listen in your language"
      className={`inline-flex items-center gap-1.5 text-forest-800 bg-forest-50 hover:bg-forest-100 active:bg-forest-200 border border-forest-200 rounded-lg font-medium transition shadow-xs touch-target px-2.5 py-1.5 text-xs ${className}`}
    >
      {isSpeaking ? (
        <VolumeX className={`${iconSizes[size]} text-amber-600 animate-pulse`} />
      ) : (
        <Volume2 className={`${iconSizes[size]} text-forest-700`} />
      )}
      {label && <span>{label}</span>}
    </button>
  );
};
