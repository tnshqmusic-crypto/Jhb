import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Lang = 'en' | 'hi';

const DICT = {
  en: {
    nav_kundli: 'Kundli',
    nav_learn: 'Learn',
    nav_sky: 'Sky',
    nav_match: 'Match',
    nav_reviews: 'Reviews',
    nav_book: 'Book Reading',
    hero_eyebrow: 'Vedic & Tantrik Jyotish Observatory',
    hero_title: 'Step inside your sky. Understand your path.',
    hero_subtitle:
      'Explore live planets through a glass observatory, generate your full Janma Kundli, learn real Jyotish with interactive quizzes and myth-busters, or book an honest email reading with zero fear tactics.',
    hero_cta_kundli: 'Generate Free Kundli',
    hero_cta_learn: 'Play & Learn',
    explorer_1: 'Live Sky Orrery',
    explorer_1_sub: 'Time-travel planets',
    explorer_2: 'My Janma Kundli',
    explorer_2_sub: 'Free chart & Dasha',
    explorer_3: 'Play & Learn Lab',
    explorer_3_sub: 'Quiz, 12 houses & myths',
    explorer_4: 'Love & Match',
    explorer_4_sub: '36-Guna Milan',
    explorer_5: 'Rare Vedic Vault',
    explorer_5_sub: '27 Nakshatras & knots',
    snapshot_label: 'Instant Cosmic Snapshot',
    snapshot_hint: 'Pick your date of birth to instantly reveal your Vedic Sun sign, Moon Nakshatra, Mulank, and Life Path.',
    view_all: 'Explore All',
    view_kundli: 'Kundli',
    view_calculators: 'Calculators',
    view_sky: 'Live Sky',
    view_learn: 'Learn',
    view_match: 'Match',
    view_today: 'Today',
    view_tools: 'Tools',
    view_vault: 'Vault',
    view_book: 'Book',
    vault: 'Vault',
    quick_jump: 'Jump',
    profile_active: 'Active Profile',
    profile_none: 'No birth profile saved yet',
    email_desk: 'Email Desk',
  },
  hi: {
    nav_kundli: 'कुंडली',
    nav_learn: 'सीखें',
    nav_sky: 'ग्रह आकाश',
    nav_match: 'मिलान',
    nav_reviews: 'समीक्षा',
    nav_book: 'परामर्श बुक करें',
    hero_eyebrow: 'वैदिक और तांत्रिक ज्योतिष वेधशाला',
    hero_title: 'अपने आकाश को जानें। अपना मार्ग समझें।',
    hero_subtitle:
      'लाइव ग्रह स्थिति देखें, अपनी जन्म कुंडली बनाएं, क्विज़ और 12 भावों के माध्यम से असली ज्योतिष सीखें, या बिना किसी डर के ईमानदार ईमेल परामर्श बुक करें।',
    hero_cta_kundli: 'मुफ़्त कुंडली बनाएं',
    hero_cta_learn: 'सीखें और खेलें',
    explorer_1: 'लाइव ग्रह मंडल',
    explorer_1_sub: 'समय यात्रा करें',
    explorer_2: 'मेरी जन्म कुंडली',
    explorer_2_sub: 'चार्ट और दशा',
    explorer_3: 'ज्योतिष प्रयोगशाला',
    explorer_3_sub: 'क्विज़, 12 भाव और मिथक',
    explorer_4: 'कुंडली मिलान',
    explorer_4_sub: '36 गुण मिलान',
    explorer_5: 'दुर्लभ वैदिक ज्ञान',
    explorer_5_sub: '27 नक्षत्र और सूत्र',
    snapshot_label: 'त्वरित ग्रह झलक',
    snapshot_hint: 'अपनी जन्म तिथि चुनें और तुरंत सूर्य राशि, चंद्र नक्षत्र, मूलांक और भाग्यांक जानें।',
    view_all: 'सब देखें',
    view_kundli: 'कुंडली',
    view_calculators: 'गणक यंत्र',
    view_sky: 'आकाश',
    view_learn: 'सीखें',
    view_match: 'मिलान',
    view_today: 'आज का पंचांग',
    view_tools: 'साधन',
    view_vault: 'ज्ञान कोष',
    view_book: 'बुक करें',
    vault: 'तिजोरी',
    quick_jump: 'खोजें',
    profile_active: 'सक्रिय जन्म प्रोफ़ाइल',
    profile_none: 'अभी कोई जन्म प्रोफ़ाइल सहेजी नहीं गई',
    email_desk: 'ईमेल डेस्क',
  },
} as const;

export type DictKey = keyof typeof DICT.en;

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: DictKey) => string;
}

const LANG_KEY = 'vedastro_lang_v1';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => DICT.en[key],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'hi' || saved === 'en') setLangState(saved);
    } catch {
      // Ignore
    }
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      // Ignore
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'hi' : 'en');
  const t = (key: DictKey) => DICT[lang][key] || DICT.en[key];

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
