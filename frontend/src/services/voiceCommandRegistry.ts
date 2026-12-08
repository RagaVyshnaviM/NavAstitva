import { LanguageCode } from '../types';

export type VoiceIntentId =
  | 'VIEW_DASHBOARD'
  | 'VIEW_PROFILE'
  | 'VIEW_EVIDENCE'
  | 'START_ASSESSMENT'
  | 'VIEW_TRUST_SCORE'
  | 'FIND_JOBS'
  | 'VIEW_APPLICATIONS'
  | 'VIEW_JOBS'
  | 'VIEW_PAYMENTS'
  | 'VIEW_RATINGS'
  | 'VIEW_NOTIFICATIONS'
  | 'UPDATE_AVAILABILITY'
  | 'VIEW_WORK_HISTORY'
  | 'VIEW_PORTFOLIO'
  | 'LOGOUT';

export interface VoiceIntentConfig {
  id: VoiceIntentId;
  label: Record<LanguageCode, string>;
  phrases: Record<LanguageCode, string[]>;
  routeByRole: {
    WORKER?: string;
    EMPLOYER?: string;
    ADMIN?: string;
    ACTION?: 'LOGOUT';
  };
  spokenResponse: Record<LanguageCode, string>;
  icon: string; // Lucide icon identifier
}

export const VOICE_INTENTS: Record<VoiceIntentId, VoiceIntentConfig> = {
  VIEW_DASHBOARD: {
    id: 'VIEW_DASHBOARD',
    label: {
      en: 'Dashboard',
      hi: 'डैशबोर्ड',
      te: 'డాష్‌బోర్డ్'
    },
    phrases: {
      en: ['go to dashboard', 'open dashboard', 'show dashboard', 'home', 'main page', 'take me to dashboard', 'dashboard'],
      hi: ['डैशबोर्ड खोलो', 'डैशबोर्ड दिखाओ', 'होम पर जाओ', 'मुख्य पृष्ठ', 'डैशबोर्ड'],
      te: ['డాష్బోర్డ్ తెరువు', 'డాష్బోర్డ్ చూపించు', 'హోమ్కి వెళ్ళు', 'ముఖ్య పేజీ', 'డాష్‌బోర్డ్']
    },
    routeByRole: {
      WORKER: '/worker/dashboard',
      EMPLOYER: '/employer/dashboard',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your dashboard.',
      hi: 'आपका डैशबोर्ड खोल रहा हूँ।',
      te: 'మీ డాష్‌బోర్డ్‌ను తెరుస్తున్నాను.'
    },
    icon: 'LayoutDashboard'
  },

  VIEW_PROFILE: {
    id: 'VIEW_PROFILE',
    label: {
      en: 'My Profile',
      hi: 'मेरी प्रोफाइल',
      te: 'నా ప్రొఫైల్'
    },
    phrases: {
      en: ['show my profile', 'open my profile', 'view profile', 'my profile', 'take me to profile', 'profile details'],
      hi: ['मेरी प्रोफाइल दिखाओ', 'प्रोफाइल खोलो', 'मेरी जानकारी', 'प्रोफाइल'],
      te: ['నా ప్రొఫైల్ చూపించు', 'ప్రొఫైల్ తెరువు', 'నా వివరాలు', 'ప్రొఫైల్']
    },
    routeByRole: {
      WORKER: '/worker/profile',
      EMPLOYER: '/employer/profile',
      ADMIN: '/admin/users'
    },
    spokenResponse: {
      en: 'Opening your profile.',
      hi: 'आपकी प्रोफाइल खोल रहा हूँ।',
      te: 'మీ ప్రొఫైల్‌ను తెరుస్తున్నాను.'
    },
    icon: 'User'
  },

  VIEW_EVIDENCE: {
    id: 'VIEW_EVIDENCE',
    label: {
      en: 'My Evidence & Proofs',
      hi: 'प्रमाण दस्तावेज़',
      te: 'నా ఆధార పత్రాలు'
    },
    phrases: {
      en: ['upload evidence', 'show my evidence', 'open documents', 'proofs', 'work photo', 'upload proof', 'evidence proofs'],
      hi: ['प्रमाण अपलोड करें', 'दस्तावेज़ दिखाओ', 'प्रमाण पत्र', 'फोटो अपलोड', 'सबूत'],
      te: ['ఆధారం అప్‌లోడ్', 'నా పత్రాలు చూపించు', 'దస్తావేజులు', 'పని ఫోటో', 'సాక్ష్యాలు']
    },
    routeByRole: {
      WORKER: '/worker/evidence',
      EMPLOYER: '/employer/contracts',
      ADMIN: '/admin/verifications'
    },
    spokenResponse: {
      en: 'Opening your evidence and document proofs.',
      hi: 'आपके प्रमाण दस्तावेज़ खोल रहा हूँ।',
      te: 'మీ ఆధార పత్రాలను తెరుస్తున్నాను.'
    },
    icon: 'ShieldCheck'
  },

  START_ASSESSMENT: {
    id: 'START_ASSESSMENT',
    label: {
      en: 'Skill Assessment',
      hi: 'कौशल परीक्षा',
      te: 'నైపుణ్య పరీక్ష'
    },
    phrases: {
      en: ['start assessment', 'take quiz', 'skill test', 'trade quiz', 'open assessment', 'start skill test'],
      hi: ['कौशल परीक्षा शुरू करें', 'परीक्षण खोलो', 'क्विज़ दो', 'कौशल टेस्ट'],
      te: ['నైపుణ్య పరీక్ష ప్రారంభించు', 'పరీక్ష రాయి', 'స్కిల్ క్విజ్', 'టెస్ట్ ప్రారంభించు']
    },
    routeByRole: {
      WORKER: '/worker/assessment',
      EMPLOYER: '/employer/find-skilled',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Starting your trade skill assessment.',
      hi: 'आपकी कौशल परीक्षा शुरू कर रहा हूँ।',
      te: 'మీ నైపుణ్య పరీక్షను ప్రారంభిస్తున్నాను.'
    },
    icon: 'Award'
  },

  VIEW_TRUST_SCORE: {
    id: 'VIEW_TRUST_SCORE',
    label: {
      en: 'Digital Trust Card',
      hi: 'डिजिटल ट्रस्ट कार्ड',
      te: 'డిజిటల్ ట్రస్ట్ కార్డ్'
    },
    phrases: {
      en: ['show my trust score', 'open trust card', 'check trust score', 'view trust badge', 'trust card', 'my trust score'],
      hi: ['मेरा ट्रस्ट स्कोर दिखाओ', 'ट्रस्ट कार्ड खोलो', 'डिजिटल ट्रस्ट स्कोर', 'ट्रस्ट बैज'],
      te: ['నా ట్రస్ట్ స్కోర్ చూపించు', 'ట్రస్ట్ కార్డ్ తెరువు', 'డిజిటల్ ట్రస్ట్ స్కోర్', 'ట్రస్ట్ బ్యాడ్జ్']
    },
    routeByRole: {
      WORKER: '/worker/trust-card',
      EMPLOYER: '/employer/find-skilled',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your Digital Trust Card and score breakdown.',
      hi: 'आपका डिजिटल ट्रस्ट कार्ड खोल रहा हूँ।',
      te: 'మీ డిజిటల్ ట్రస్ట్ కార్డ్‌ను తెరుస్తున్నాను.'
    },
    icon: 'ShieldAlert'
  },

  FIND_JOBS: {
    id: 'FIND_JOBS',
    label: {
      en: 'Find Jobs',
      hi: 'नौकरियां खोजें',
      te: 'పనులు వెతకండి'
    },
    phrases: {
      en: ['find jobs', 'search work', 'look for jobs', 'find work', 'available work', 'jobs near me'],
      hi: ['नौकरियां खोजें', 'काम तलाशो', 'उपलब्ध काम', 'आस-पास का काम'],
      te: ['పనులు వెతకండి', 'పని కోసం వెతుకు', 'లభ్యమయ్యే పనులు', 'దగ్గరలోని పనులు']
    },
    routeByRole: {
      WORKER: '/worker/jobs',
      EMPLOYER: '/employer/find-skilled',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Finding recommended jobs for your trade.',
      hi: 'आपके कौशल के अनुसार काम खोज रहा हूँ।',
      te: 'మీ నైపుణ్యానికి సరిపోయే పనులను వెతుకుతున్నాను.'
    },
    icon: 'Search'
  },

  VIEW_APPLICATIONS: {
    id: 'VIEW_APPLICATIONS',
    label: {
      en: 'My Applications',
      hi: 'मेरे आवेदन',
      te: 'నా దరఖాస్తులు'
    },
    phrases: {
      en: ['view applications', 'applied jobs', 'my applications', 'show job applications'],
      hi: ['मेरे आवेदन दिखाओ', 'आवेदन किए गए काम', 'मेरी अर्ज़ी'],
      te: ['నా దరఖాస్తులు చూపించు', 'అప్లై చేసిన పనులు', 'నా అర్జీలు']
    },
    routeByRole: {
      WORKER: '/worker/jobs',
      EMPLOYER: '/employer/jobs',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your job applications.',
      hi: 'आपके आवेदन खोल रहा हूँ।',
      te: 'మీ దరఖాస్తులను తెరుస్తున్నాను.'
    },
    icon: 'FileText'
  },

  VIEW_JOBS: {
    id: 'VIEW_JOBS',
    label: {
      en: 'Recommended Jobs',
      hi: 'अनुशंसित नौकरियां',
      te: 'సిఫార్సు చేసిన పనులు'
    },
    phrases: {
      en: ['show my jobs', 'open my jobs', 'view jobs', 'my jobs', 'take me to jobs', 'i want to see jobs'],
      hi: ['मेरे जॉब्स दिखाओ', 'मेरे काम खोलो', 'नौकरियां दिखाओ', 'काम देखना है'],
      te: ['నా ఉద్యోగాలు చూపించు', 'నా పనులు తెరువు', 'ఉద్యోగాలు చూపించు', 'పనులు చూడాలి']
    },
    routeByRole: {
      WORKER: '/worker/jobs',
      EMPLOYER: '/employer/jobs',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Showing jobs matching your skills.',
      hi: 'आपको उपलब्ध नौकरियां दिखा रहा हूँ।',
      te: 'మీకు అందుబాటులో ఉన్న ఉద్యోగాలను చూపిస్తున్నాను.'
    },
    icon: 'Briefcase'
  },

  VIEW_PAYMENTS: {
    id: 'VIEW_PAYMENTS',
    label: {
      en: 'Earnings & Payments',
      hi: 'कमाई और भुगतान',
      te: 'సంపాదన & చెల్లింపులు'
    },
    phrases: {
      en: ['show payments', 'my earnings', 'view payments', 'escrow balance', 'payment history', 'show money'],
      hi: ['भुगतान दिखाएं', 'मेरी कमाई', 'पेमेंट इतिहास', 'एस्क्रो बैलेंस', 'पैसे दिखाओ'],
      te: ['చెల్లింపులు చూపించు', 'నా సంపాదన', 'పేమెంట్ చరిత్ర', 'ఎస్క్రో బ్యాలెన్స్', 'పైసలు']
    },
    routeByRole: {
      WORKER: '/worker/earnings',
      EMPLOYER: '/employer/payments',
      ADMIN: '/admin/payments'
    },
    spokenResponse: {
      en: 'Opening your earnings and escrow payment details.',
      hi: 'आपकी कमाई और भुगतान विवरण खोल रहा हूँ।',
      te: 'మీ సంపాదన మరియు చెల్లింపు వివరాలను తెరుస్తున్నాను.'
    },
    icon: 'Banknote'
  },

  VIEW_RATINGS: {
    id: 'VIEW_RATINGS',
    label: {
      en: 'Ratings & Reviews',
      hi: 'रेटिंग और समीक्षाएं',
      te: 'రేటింగ్‌లు & సమీక్షలు'
    },
    phrases: {
      en: ['view ratings', 'my reviews', 'star ratings', 'employer feedback', 'show ratings'],
      hi: ['रेटिंग दिखाओ', 'समीक्षाएं', 'स्टार रेटिंग', 'फीडबैक'],
      te: ['రేటింగ్‌లు చూపించు', 'సమీక్షలు', 'స్టార్ రేటింగ్', 'ఫీడ్‌బ్యాక్']
    },
    routeByRole: {
      WORKER: '/worker/ratings',
      EMPLOYER: '/employer/dashboard',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your ratings and feedback.',
      hi: 'आपकी रेटिंग और समीक्षाएं खोल रहा हूँ।',
      te: 'మీ రేటింగ్‌లు మరియు ఫీడ్‌బ్యాక్‌ను తెరుస్తున్నాను.'
    },
    icon: 'Star'
  },

  VIEW_NOTIFICATIONS: {
    id: 'VIEW_NOTIFICATIONS',
    label: {
      en: 'Notifications',
      hi: 'सूचनाएं',
      te: 'నోటిఫికేషన్‌లు'
    },
    phrases: {
      en: ['show notifications', 'view alerts', 'my notifications', 'alerts'],
      hi: ['सूचनाएं दिखाओ', 'अलर्ट', 'नोटिफिकेशन'],
      te: ['నోటిఫికేషన్‌లు చూపించు', 'అలర్టులు', 'నోటిఫికేషన్']
    },
    routeByRole: {
      WORKER: '/worker/dashboard',
      EMPLOYER: '/employer/dashboard',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your notifications.',
      hi: 'आपकी सूचनाएं खोल रहा हूँ।',
      te: 'మీ నోటిఫికేషన్‌లను తెరుస్తున్నాను.'
    },
    icon: 'Bell'
  },

  UPDATE_AVAILABILITY: {
    id: 'UPDATE_AVAILABILITY',
    label: {
      en: 'Update Availability',
      hi: 'उपलब्धता अपडेट करें',
      te: 'లభ్యత మార్చు'
    },
    phrases: {
      en: ['update availability', 'change availability', 'set travel distance', 'work location', 'availability settings'],
      hi: ['उपलब्धता अपडेट करें', 'काम की स्थिति बदलें', 'दूरी सेट करें', 'उपलब्धता'],
      te: ['లభ్యత మార్చు', 'పని లభ్యత మార్చు', 'దూరం అమర్చు', 'లభ్యత అమరికలు']
    },
    routeByRole: {
      WORKER: '/worker/availability',
      EMPLOYER: '/employer/dashboard',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your availability settings.',
      hi: 'आपकी उपलब्धता सेटिंग खोल रहा हूँ।',
      te: 'మీ లభ్యత అమరికలను తెరుస్తున్నాను.'
    },
    icon: 'Clock'
  },

  VIEW_WORK_HISTORY: {
    id: 'VIEW_WORK_HISTORY',
    label: {
      en: 'Work History',
      hi: 'कार्य इतिहास',
      te: 'పని చరిత్ర'
    },
    phrases: {
      en: ['view work history', 'past jobs', 'work history', 'previous jobs'],
      hi: ['कार्य इतिहास दिखाओ', 'पुराने काम', 'पिछला अनुभव'],
      te: ['పని చరిత్ర చూపించు', 'పాత పనులు', 'గత అనుభవం']
    },
    routeByRole: {
      WORKER: '/worker/profile',
      EMPLOYER: '/employer/contracts',
      ADMIN: '/admin/contracts'
    },
    spokenResponse: {
      en: 'Opening your verified work history.',
      hi: 'आपका सत्यापित कार्य इतिहास खोल रहा हूँ।',
      te: 'మీ ధృవీకరించిన పని చరిత్రను తెరుస్తున్నాను.'
    },
    icon: 'History'
  },

  VIEW_PORTFOLIO: {
    id: 'VIEW_PORTFOLIO',
    label: {
      en: 'Work Portfolio',
      hi: 'पोर्टफोलियो',
      te: 'పోర్ట్‌ఫోలియో'
    },
    phrases: {
      en: ['view portfolio', 'my portfolio', 'show portfolio', 'photos of work'],
      hi: ['पोर्टफोलियो दिखाओ', 'मेरा पोर्टफोलियो', 'काम की तस्वीरें'],
      te: ['పోర్ట్‌ఫోలియో చూపించు', 'నా పోర్ట్‌ఫోలియో', 'పని ఫోటోలు']
    },
    routeByRole: {
      WORKER: '/worker/portfolio',
      EMPLOYER: '/employer/find-skilled',
      ADMIN: '/admin/dashboard'
    },
    spokenResponse: {
      en: 'Opening your work portfolio.',
      hi: 'आपका पोर्टफोलियो खोल रहा हूँ।',
      te: 'మీ పోర్ట్‌ఫోలియోను తెరుస్తున్నాను.'
    },
    icon: 'Folder'
  },

  LOGOUT: {
    id: 'LOGOUT',
    label: {
      en: 'Logout',
      hi: 'लॉगआउट',
      te: 'లాగౌట్'
    },
    phrases: {
      en: ['logout', 'log out', 'sign out', 'exit account'],
      hi: ['लॉगआउट', 'साइन आउट', 'बाहर निकलो'],
      te: ['లాగౌట్', 'సైన్ అవుట్', 'ఖాతా నుండి బయటకు వెళ్ళు']
    },
    routeByRole: {
      ACTION: 'LOGOUT'
    },
    spokenResponse: {
      en: 'Logging out of your account.',
      hi: 'आपके खाते से लॉगआउट कर रहा हूँ।',
      te: 'మీ ఖాతా నుండి లాగౌట్ చేస్తున్నాను.'
    },
    icon: 'LogOut'
  }
};

/**
 * Normalizes speech text by stripping punctuation, extra spaces, and lowercasing.
 */
export function normalizeTranscript(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[.,?!;:()'"\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface MatchResult {
  matchedIntent: VoiceIntentConfig | null;
  targetRoute: string | null;
  spokenResponse: string | null;
  confidence: number;
  candidateIntents: VoiceIntentConfig[];
}

export const MULTILINGUAL_SPOKEN_RESPONSES: Record<string, Record<string, string>> = {
  VIEW_DASHBOARD: {
    en: 'Opening your dashboard.',
    hi: 'आपका डैशबोर्ड खोल रहा हूँ।',
    te: 'మీ డాష్‌బోర్డ్‌ను తెరుస్తున్నాను.',
    ta: 'உங்கள் டாஷ்போர்டைத் திறக்கிறேன்.',
    mr: 'तुमचे डॅशबोर्ड उघडत आहे.',
    bn: 'আপনার ড্যাশবোর্ড খুলছি।',
    kn: 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારું ડેશબોર્ડ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ଡ୍ୟାସବୋର୍ଡ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡਾ ਡੈਸ਼ਬੋਰਡ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ ഡാഷ്‌ബോർഡ് തുറക്കുന്നു.',
    as: 'আপোনাৰ ড্যাশব’ৰ্ড খুলি থકા হৈছে।'
  },
  VIEW_PROFILE: {
    en: 'Opening your profile.',
    hi: 'आपकी प्रोफाइल खोल रहा हूँ।',
    te: 'మీ ప్రొఫైల్‌ను తెరుస్తున్నాను.',
    ta: 'உங்கள் சுயவிவரத்தைத் திறக்கிறேன்.',
    mr: 'तुमची प्रोफाइल उघडत आहे.',
    bn: 'আপনার প্রোফাইল খুলছি।',
    kn: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી પ્રોફાઇલ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ପ୍ରୋଫାଇଲ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੀ ਪ੍ਰੋਫਾਈਲ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ പ്രൊഫൈൽ തുറക്കുന്നു.',
    as: 'আপোনাৰ প্ৰফাইল খুলি থકા হৈছে।'
  },
  VIEW_EVIDENCE: {
    en: 'Opening your evidence and document proofs.',
    hi: 'आपके प्रमाण दस्तावेज़ खोल रहा हूँ।',
    te: 'మీ ఆధార పత్రాలను తెరుస్తున్నాను.',
    ta: 'உங்கள் சான்றுகள் மற்றும் ஆவணங்களைத் திறக்கிறேன்.',
    mr: 'तुमची पुरावा कागदपत्रे उघडत आहे.',
    bn: 'আপনার প্রমাণপত্রসমূহ খুলছি।',
    kn: 'ನಿಮ್ಮ ಪುರಾವೆ ದಾಖಲೆಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારા પુરાવાના દસ્તાવેજો ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ପ୍ରମାଣ ପତ୍ର ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੇ ਸਬੂਤ ਦਸਤਾਵੇਜ਼ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ തെളിവ് രേഖകൾ തുറക്കുന്നു.',
    as: 'আপোনাৰ প্ৰমাণ পত্ৰসমূহ খুলি থકા হৈছে।'
  },
  START_ASSESSMENT: {
    en: 'Starting your trade skill assessment.',
    hi: 'आपकी कौशल परीक्षा शुरू कर रहा हूँ।',
    te: 'మీ నైపుణ్య పరీక్షను ప్రారంభిస్తున్నాను.',
    ta: 'உங்கள் தொழில் திறன் தேர்வைத் தொடங்குகிறேன்.',
    mr: 'तुमची कौशल्य परीक्षा सुरू करत आहे.',
    bn: 'আপনার দক্ষতা পরীক্ষা শুরু করছি।',
    kn: 'ನಿಮ್ಮ ಕೌಶಲ್ಯ ಪರೀಕ್ಷೆಯನ್ನು ಪ್ರಾರಂಭಿಸುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી કૌશલ્ય પરીક્ષા શરૂ કરી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର କୌଶଳ ପରୀକ୍ଷା ଆରମ୍ଭ କରୁଛି।',
    pa: 'ਤੁਹਾਡਾ ਹੁਨਰ ਟੈਸਟ ਸ਼ੁਰੂ ਕਰ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ നൈപുണ്യ പരീക്ഷ ആരംഭിക്കുന്നു.',
    as: 'আপোনাৰ দক্ষতা পৰীক্ষা আৰম্ভ কৰা হৈছে।'
  },
  VIEW_TRUST_SCORE: {
    en: 'Opening your Digital Trust Card and score breakdown.',
    hi: 'आपका डिजिटल ट्रस्ट कार्ड खोल रहा हूँ।',
    te: 'మీ డిజిటల్ ట్రస్ట్ కార్డ్‌ను తెరుస్తున్నాను.',
    ta: 'உங்கள் டிஜிட்டல் டிரஸ்ட் கார்டைத் திறக்கிறேன்.',
    mr: 'तुमचे डिजिटल ट्रस्ट कार्ड उघडत आहे.',
    bn: 'আপনার ডিজিটাল ট্রাস্ট কার্ড খুলছি।',
    kn: 'ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಟ್ರಸ್ಟ್ ಕಾರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારું ડિજિટલ ટ્રસ્ટ કાર્ડ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ଡିଜିଟାଲ ଟ୍ରଷ୍ଟ କାର୍ଡ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡਾ ਡਿਜੀਟਲ ਟਰੱਸਟ ਕਾਰਡ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ ഡിജിറ്റൽ ട്രസ്റ്റ് കാർഡ് തുറക്കുന്നു.',
    as: 'আপোনাৰ ডিজিଟেল ট্ৰାষ্ট কাৰ্ড খুলি থકા হৈছে।'
  },
  FIND_JOBS: {
    en: 'Finding recommended jobs for your trade.',
    hi: 'आपके कौशल के अनुसार काम खोज रहा हूँ।',
    te: 'మీ నైపుణ్యానికి సరిపోయే పనులను వెతుకుతున్నాను.',
    ta: 'உங்கள் திறனுக்கு ஏற்ற வேலைகளைத் தேடுகிறேன்.',
    mr: 'तुमच्या कौशल्यानुसार काम शोधत आहे.',
    bn: 'আপনার দক্ষতার উপযোগী কাজ খুঁজছি।',
    kn: 'ನಿಮ್ಮ ಕೌಶಲ್ಯಕ್ಕೆ ಸೂಕ್ತವಾದ ಕೆಲಸ ಹುಡುಕುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારા કૌશલ્ય મુજબ કામ શોધી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କ କୌଶଳ ଅନୁଯାୟୀ କାମ ଖୋଜୁଛି।',
    pa: 'ਤੁਹਾਡੇ ਹੁਨਰ ਅਨੁਸਾਰ ਕੰਮ ਲੱਭ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ നൈപുണ്യത്തിന് അനുയോജ്യമായ ജോലികൾ കണ്ടെത്തുന്നു.',
    as: 'আপোনাৰ দক্ষতা অনুসৰি কাম বিচাৰি থকা হৈছে।'
  },
  VIEW_APPLICATIONS: {
    en: 'Opening your job applications.',
    hi: 'आपके आवेदन खोल रहा हूँ।',
    te: 'మీ దరఖాస్తులను తెరుస్తున్నాను.',
    ta: 'உங்கள் விண்ணப்பங்களைத் திறக்கிறேன்.',
    mr: 'तुमचे अर्ज उघडत आहे.',
    bn: 'আপনার আবেদনসমূহ খুলছি।',
    kn: 'ನಿಮ್ಮ ಅರ್ಜಿಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી અરજીઓ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ଆବେଦନ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੀਆਂ ਅਰਜ਼ੀਆਂ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ അപേക്ഷകൾ തുറക്കുന്നു.',
    as: 'আপোনাৰ আবেদনসমূহ খুলি থকা হৈছে।'
  },
  VIEW_JOBS: {
    en: 'Showing jobs matching your skills.',
    hi: 'आपको उपलब्ध नौकरियां दिखा रहा हूँ।',
    te: 'మీకు అందుబాటులో ఉన్న ఉద్యోగాలను చూపిస్తున్నాను.',
    ta: 'உங்களுக்குக் கிடைக்கும் வேலைகளைக் காட்டுகிறேன்.',
    mr: 'तुमच्यासाठी उपलब्ध नोकऱ्या दाखवत आहे.',
    bn: 'আপনার জন্য উপলব্ধ কাজসমূহ দেখাচ্ছি।',
    kn: 'ನಿಮಗೆ ಲಭ್ಯವಿರುವ ಕೆಲಸಗಳನ್ನು ತೋರಿಸುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારા માટે ઉપલબ્ધ નોકરીઓ દર્શાવી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କ ପାଇଁ ଉପଲବ୍ଧ କାମ ଦେଖାଉଛି।',
    pa: 'ਤੁਹਾਡੇ ਲਈ ਉਪਲਬਧ ਨੌਕਰੀਆਂ ਦਿਖਾ ਰਿਹਾ ਹਾਂ।',
    ml: 'ലഭ്യമായ ജോലികൾ കാണിക്കുന്നു.',
    as: 'আপোনাৰ বাবে উপলব্ধ কাম দেখুৱাই থকা হৈছে।'
  },
  VIEW_PAYMENTS: {
    en: 'Opening your earnings and escrow payment details.',
    hi: 'आपकी कमाई और भुगतान विवरण खोल रहा हूँ।',
    te: 'మీ సంపాదన మరియు చెల్లింపు వివరాలను తెరుస్తున్నాను.',
    ta: 'உங்கள் வருமானம் மற்றும் கட்டண விவரங்களைத் திறக்கிறேன்.',
    mr: 'तुमची कमाई आणि पेमेंट तपशील उघडत आहे.',
    bn: 'আপনার উপার্জন ও পেমেন্ট বিবরণ খুলছি।',
    kn: 'ನಿಮ್ಮ ಗಳಿಕೆ ಮತ್ತು ಪಾವತಿ ವಿವರಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી કમાણી અને ચુકવણીની વિગતો ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କ ରୋଜଗାର ଏବଂ ପେମେଣ୍ଟ ବିବରଣୀ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੀ ਕਮਾਈ ਅਤੇ ਭੁਗਤਾਨ ਦੇ ਵੇਰਵੇ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ വരുമാനവും പേയ്‌മെന്റ് വിവരങ്ങളും തുറക്കുന്നു.',
    as: 'আপোনাৰ উপাৰ্জন আৰু পেমেণ্টৰ বিৱৰণ খুলি থકા হৈছে।'
  },
  VIEW_RATINGS: {
    en: 'Opening your ratings and feedback.',
    hi: 'आपकी रेटिंग और समीक्षाएं खोल रहा हूँ।',
    te: 'మీ రేటింగ్‌లు మరియు ఫీడ్‌బ్యాక్‌ను తెరుస్తున్నాను.',
    ta: 'உங்கள் மதிப்பீடுகள் மற்றும் கருத்துகளைத் திறக்கிறேன்.',
    mr: 'तुमची रेटिंग्ज आणि अभिप्राय उघडत आहे.',
    bn: 'আপনার রেটিং এবং ফিডব্যাক খুলছি।',
    kn: 'ನಿಮ್ಮ ರೇಟಿಂಗ್ ಮತ್ತು ಅಭಿಪ್ರಾಯಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી રેટિંગ્સ અને રિવ્યુ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ରେଟିଂ ଏବଂ ସମୀକ୍ଷା ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੀ ਰੇਟਿੰਗ ਅਤੇ ਫੀਡਬੈਕ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ റേറ്റിംഗുകളും അവലോകനങ്ങളും തുറക്കുന്നു.',
    as: 'আপোনাৰ ৰেটিং আৰু সমীক্ষাসમূহ খুলি থকা হৈছে।'
  },
  VIEW_NOTIFICATIONS: {
    en: 'Opening your notifications.',
    hi: 'आपकी सूचनाएं खोल रहा हूँ।',
    te: 'మీ నోటిఫికేషన్‌లను తెరుస్తున్నాను.',
    ta: 'உங்கள் அறிவிப்புகளைத் திறக்கிறேன்.',
    mr: 'तुमच्या सूचना उघडत आहे.',
    bn: 'আপনার বিজ্ঞপ্তি খুলছি।',
    kn: 'ನಿಮ್ಮ ಸೂಚನೆಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી સૂચનાઓ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ସୂଚନା ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੀਆਂ ਸੂਚਨਾਵਾਂ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ അറിയിപ്പുകൾ തുറക്കുന്നു.',
    as: 'আপোনাৰ জাননীসমূহ খুলি থকা হৈছে।'
  },
  UPDATE_AVAILABILITY: {
    en: 'Opening your availability settings.',
    hi: 'आपकी उपलब्धता सेटिंग खोल रहा हूँ।',
    te: 'మీ లభ్యత అమరికలను తెరుస్తున్నాను.',
    ta: 'உங்கள் கிடைக்கும் அமைப்புகளைத் திறக்கிறேன்.',
    mr: 'तुमची उपलब्धता सेटिंग उघडत आहे.',
    bn: 'আপনার উপলব্ধতা সেটিংস খুলছি।',
    kn: 'ನಿಮ್ಮ ಲಭ್ಯತೆಯ ಸಂರಚನೆಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારી ઉપલબ્ધતા સેટિંગ્સ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ଉପଲବ୍ଧତା ସେଟିଂସ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡੀ ਉਪਲਬਧਤਾ ਸੈਟਿੰਗਾਂ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ ലഭ്യത ക്രമീകരണങ്ങൾ തുറക്കുന്നു.',
    as: 'আপোনাৰ উপলব্ধতা ছেটিংছ খুলি থকা হৈছে।'
  },
  VIEW_WORK_HISTORY: {
    en: 'Opening your verified work history.',
    hi: 'आपका सत्यापित कार्य इतिहास खोल रहा हूँ।',
    te: 'మీ ధృవీకరించిన పని చరిత్రను తెరుస్తున్నాను.',
    ta: 'உங்கள் சரிபார்க்கப்பட்ட பணி வரலாற்றைத் திறக்கிறேன்.',
    mr: 'तुमचा पडताळलेला काम इतिहास उघडत आहे.',
    bn: 'আপনার যাচাইকৃত কাজের ইতিহাস খুলছি।',
    kn: 'ನಿಮ್ಮ ಪರಿಶೀಲಿಸಿದ ಕೆಲಸದ ಇತಿಹಾಸವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારો ચકાસાયેલ કામનો ઇતિહાસ ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କ ଯାଞ୍ଚ ହୋଇଥିବା କାର୍ଯ୍ୟ ଇତିହାସ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡਾ ਪ੍ਰਮਾਣਿਤ ਕੰਮ ਦਾ ਇਤਿਹਾਸ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ പരിശോധിച്ച തൊഴിൽ ചരിത്രം തുറക്കുന്നു.',
    as: 'আপোনাৰ পৰীক্ষিত কামৰ ইতিহাস খুলি থকা হৈছে।'
  },
  VIEW_PORTFOLIO: {
    en: 'Opening your work portfolio.',
    hi: 'आपका पोर्टफोलियो खोल रहा हूँ।',
    te: 'మీ పోర్ట్‌ఫోలియోను తెరుస్తున్నాను.',
    ta: 'உங்கள் பணி இலாகாவைத் திறக்கிறேன்.',
    mr: 'तुमचे पोर्टफोलिओ उघडत आहे.',
    bn: 'আপনার পোর্টফোলিও খুলছি।',
    kn: 'ನಿಮ್ಮ ಪೋರ್ಟ್‌ಫೋಲಿಯೊ ತೆರೆಯುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારું પોર્ટફોલિયો ખોલી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କର ପୋର୍ଟଫୋଲିଓ ଖୋଲୁଛି।',
    pa: 'ਤੁਹਾਡਾ ਪੋਰਟਫੋਲੀਓ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ പോർട്ട്ഫോളിയോ തുറക്കുന്നു.',
    as: 'আপোনাৰ পৰ্টফ’ලිঅ’ খুলি থકા হৈছে।'
  },
  LOGOUT: {
    en: 'Logging out of your account.',
    hi: 'आपके खाते से लॉगआउट कर रहा हूँ।',
    te: 'మీ ఖాతా నుండి లాగౌట్ చేస్తున్నాను.',
    ta: 'உங்கள் கணக்கிலிருந்து வெளியேறுகிறேன்.',
    mr: 'तुमच्या खात्यातून लॉगआउट करत आहे.',
    bn: 'আপনার অ্যাকাউন্ট থেকে লগআউট করছি।',
    kn: 'ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಲಾಗ್‌ಔಟ್ ಮಾಡುತ್ತಿದ್ದೇವೆ.',
    gu: 'તમારા એકાઉન્ટમાંથી લૉગઆઉટ કરી રહ્યા છીએ.',
    or: 'ଆପଣଙ୍କ ଆକାଉଣ୍ଟରୁ ଲଗଆଉଟ କରୁଛି।',
    pa: 'ਤੁਹਾਡੇ ਖਾਤੇ ਤੋਂ ਲੌਗਆਊਟ ਕਰ ਰਿਹਾ ਹਾਂ।',
    ml: 'നിങ്ങളുടെ അക്കൗണ്ടിൽ നിന്ന് ലോഗ് ഔട്ട് ചെയ്യുന്നു.',
    as: 'আপোনাৰ একাউণ্টৰ পৰା লগઆઉટ কৰା হৈছে।'
  }
};

/**
 * Deterministic Fuzzy Intent Matcher.
 * Matches normalized transcript against English, Hindi, and Telugu command registries.
 */
export function matchVoiceIntent(
  rawTranscript: string,
  selectedLanguage: LanguageCode = 'en',
  userRole: 'WORKER' | 'EMPLOYER' | 'ADMIN' = 'WORKER'
): MatchResult {
  const normalized = normalizeTranscript(rawTranscript);

  if (!normalized) {
    return {
      matchedIntent: null,
      targetRoute: null,
      spokenResponse: null,
      confidence: 0,
      candidateIntents: [VOICE_INTENTS.VIEW_JOBS, VOICE_INTENTS.VIEW_PROFILE, VOICE_INTENTS.VIEW_TRUST_SCORE]
    };
  }

  let bestIntent: VoiceIntentConfig | null = null;
  let highestScore = 0;
  const intentScores: { intent: VoiceIntentConfig; score: number }[] = [];

  const languagesToSearch: LanguageCode[] = [selectedLanguage, 'en', 'hi', 'te'].filter(
    (v, i, a) => a.indexOf(v) === i
  ) as LanguageCode[];

  for (const intentKey of Object.keys(VOICE_INTENTS) as VoiceIntentId[]) {
    const intent = VOICE_INTENTS[intentKey];
    let maxIntentScore = 0;

    for (const lang of languagesToSearch) {
      const phrases = intent.phrases[lang] || [];
      for (const phrase of phrases) {
        const normPhrase = normalizeTranscript(phrase);

        // 1. Exact match bonus
        if (normalized === normPhrase) {
          maxIntentScore = Math.max(maxIntentScore, 1.0);
          break;
        }

        // 2. Substring inclusion
        if (normalized.includes(normPhrase) || normPhrase.includes(normalized)) {
          const ratio = Math.min(normPhrase.length, normalized.length) / Math.max(normPhrase.length, normalized.length);
          maxIntentScore = Math.max(maxIntentScore, 0.85 * ratio);
        }

        // 3. Keyword overlap score
        const phraseWords = normPhrase.split(' ');
        const transWords = normalized.split(' ');
        let overlap = 0;
        for (const w of phraseWords) {
          if (w.length > 2 && transWords.includes(w)) {
            overlap += 1;
          }
        }
        if (phraseWords.length > 0) {
          const keywordScore = (overlap / phraseWords.length) * 0.75;
          maxIntentScore = Math.max(maxIntentScore, keywordScore);
        }
      }
    }

    if (maxIntentScore > 0) {
      intentScores.push({ intent, score: maxIntentScore });
      if (maxIntentScore > highestScore) {
        highestScore = maxIntentScore;
        bestIntent = intent;
      }
    }
  }

  // Sort candidate intents by score descending
  intentScores.sort((a, b) => b.score - a.score);
  const candidates = intentScores.slice(0, 3).map(i => i.intent);

  // Fallback defaults if candidates empty
  if (candidates.length === 0) {
    candidates.push(VOICE_INTENTS.VIEW_JOBS, VOICE_INTENTS.VIEW_PROFILE, VOICE_INTENTS.VIEW_TRUST_SCORE);
  }

  // Threshold check: require min 0.35 score for auto-navigation
  if (bestIntent && highestScore >= 0.35) {
    let route: string | null = null;
    if (bestIntent.routeByRole.ACTION === 'LOGOUT') {
      route = 'LOGOUT';
    } else {
      route = bestIntent.routeByRole[userRole] || bestIntent.routeByRole.WORKER || '/worker/dashboard';
    }

    const intentRespMap = MULTILINGUAL_SPOKEN_RESPONSES[bestIntent.id];
    const spokenText = (intentRespMap && intentRespMap[selectedLanguage]) ||
                       bestIntent.spokenResponse[selectedLanguage] ||
                       bestIntent.spokenResponse.en;

    return {
      matchedIntent: bestIntent,
      targetRoute: route,
      spokenResponse: spokenText,
      confidence: highestScore,
      candidateIntents: candidates
    };
  }

  const UNRECOGNIZED_RESPONSES: Record<string, string> = {
    hi: 'माफ़ कीजिये, मैं समझ नहीं पाया। कृपया पुनः प्रयास करें।',
    te: 'క్షమించండి, నాకు అర్థం కాలేదు. దయచేసి మళ్ళీ చెప్పండి।',
    ta: 'மன்னிக்கவும், எனக்கு புரியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    mr: 'माफ करा, मला समजले नाही. कृपया पुन्हा प्रयत्न करा.',
    bn: 'দুঃখিত, আমি বুঝতে পারিনি। দয়া করে আবার চেষ্টা করুন।',
    kn: 'ಕ್ಷಮಿಸಿ, ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    gu: 'માફ કરશો, હું સમજી શક્યો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.',
    or: 'କ୍ଷମା କରିବେ, ମୁଁ ବୁଝିପାରିଲି ନାହିଁ। ଦୟାକରି ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ।',
    pa: 'ਮੁਆਫ਼ ਕਰਨਾ, ਮੈਨੂੰ ਸਮਝ ਨਹੀਂ ਆਇਆ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।',
    ml: 'ക്ഷമിക്കണം, എനിക്ക് മനസ്സിലായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
    as: 'ক্ষমা কৰিব, মই বুজি নাপালোঁ। দয়া কৰি পুনৰ চেষ্টা কৰক।',
    en: "Sorry, I didn't understand. Please repeat."
  };

  return {
    matchedIntent: null,
    targetRoute: null,
    spokenResponse: UNRECOGNIZED_RESPONSES[selectedLanguage] || UNRECOGNIZED_RESPONSES.en,
    confidence: highestScore,
    candidateIntents: candidates
  };
}
