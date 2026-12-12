import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Baby,
  Calendar,
  Compass,
  Gem,
  Mail,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';
import { buildMailtoLink } from '../config/vedastro';
import { useBirthProfile } from '../context/BirthProfileContext';
import {
  NK,
  NT,
  PN,
  PN_HI,
  SevenPlanetKey,
  SG,
  SGL,
  SS,
  TN,
  WD,
} from '../engine/astroData';
import {
  getNakshatraInfo,
  localToUtcMs,
  rv,
  siderealAt,
} from '../engine/astrology';

// ---------------------------------------------------------------------------
// Classical 108 Pada Syllables (27 Nakshatras x 4 Padas)
// ---------------------------------------------------------------------------
const PADA_SYLLABLES: Array<[string, string, string, string]> = [
  ['Chu', 'Che', 'Cho', 'La'],      // Ashwini
  ['Li', 'Lu', 'Le', 'Lo'],         // Bharani
  ['Aa', 'Ee', 'U', 'Ae'],          // Krittika
  ['O', 'Va', 'Vi', 'Vu'],          // Rohini
  ['Ve', 'Vo', 'Ka', 'Ki'],         // Mrigashira
  ['Ku', 'Gha', 'Ng', 'Chha'],      // Ardra
  ['Ke', 'Ko', 'Ha', 'Hi'],         // Punarvasu
  ['Hu', 'He', 'Ho', 'Da'],         // Pushya
  ['Di', 'Du', 'De', 'Do'],         // Ashlesha
  ['Ma', 'Mi', 'Mu', 'Me'],         // Magha
  ['Mo', 'Ta', 'Ti', 'Tu'],         // Purva Phalguni
  ['Te', 'To', 'Pa', 'Pi'],         // Uttara Phalguni
  ['Pu', 'Sha', 'Na', 'Tha'],       // Hasta
  ['Pe', 'Po', 'Ra', 'Ri'],         // Chitra
  ['Ru', 'Re', 'Ro', 'Ta'],         // Swati
  ['Ti', 'Tu', 'Te', 'To'],         // Vishakha
  ['Na', 'Ni', 'Nu', 'Ne'],         // Anuradha
  ['No', 'Ya', 'Yi', 'Yu'],         // Jyeshtha
  ['Ye', 'Yo', 'Bha', 'Bhi'],       // Mula
  ['Bhu', 'Dha', 'Pha', 'Dha'],     // Purva Ashadha
  ['Bhe', 'Bho', 'Ja', 'Ji'],       // Uttara Ashadha
  ['Ju', 'Je', 'Jo', 'Gha'],        // Shravana
  ['Ga', 'Gi', 'Gu', 'Ge'],         // Dhanishta
  ['Go', 'Sa', 'Si', 'Su'],         // Shatabhisha
  ['Se', 'So', 'Da', 'Di'],         // Purva Bhadrapada
  ['Du', 'Tha', 'Jha', 'Na'],       // Uttara Bhadrapada
  ['De', 'Do', 'Cha', 'Chi'],       // Revati
];

const NK_DEITIES = [
  'Ashwini Kumaras', 'Yama', 'Agni', 'Brahma / Prajapati', 'Soma', 'Rudra',
  'Aditi', 'Brihaspati', 'Nagas / Sarpa', 'Pitris (Ancestors)', 'Bhaga', 'Aryaman',
  'Savitr (Sun)', 'Tvashtar / Vishwakarma', 'Vayu', 'Indra & Agni', 'Mitra', 'Indra',
  'Nirriti', 'Apah (Waters)', 'Vishwadevas', 'Vishnu', 'Eight Vasus', 'Varuna',
  'Aja Ekapada', 'Ahir Budhnya', 'Pushan',
];

const NK_GANA = [
  'Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva', 'Manushya',
  'Deva', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya',
  'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa',
  'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Rakshasa',
  'Manushya', 'Manushya', 'Deva',
];

// Classical Gemstone & Rudraksha Data per Planet
const RATNA_DATA: Record<
  SevenPlanetKey,
  {
    stone: string;
    uparatna: string;
    metal: string;
    finger: string;
    day: string;
    rudraksha: string;
    mantra: string;
    weight: string;
  }
> = {
  Su: {
    stone: 'Ruby (Manik)',
    uparatna: 'Red Garnet / Sunstone',
    metal: 'Gold or Copper',
    finger: 'Ring finger (right hand)',
    day: 'Sunday morning (Shukla Paksha)',
    rudraksha: '1 Mukhi or 12 Mukhi',
    mantra: 'Om Hraam Hreem Hraum Sah Suryaya Namah',
    weight: '3–5 carats',
  },
  Mo: {
    stone: 'Natural Pearl (Moti)',
    uparatna: 'Moonstone (Chandrakanta)',
    metal: 'Silver',
    finger: 'Little finger (right hand)',
    day: 'Monday evening (Shukla Paksha)',
    rudraksha: '2 Mukhi',
    mantra: 'Om Shraam Shreem Shraum Sah Chandraya Namah',
    weight: '5–7 carats',
  },
  Ma: {
    stone: 'Red Coral (Moonga)',
    uparatna: 'Carnelian',
    metal: 'Copper or Gold',
    finger: 'Ring finger',
    day: 'Tuesday morning',
    rudraksha: '3 Mukhi',
    mantra: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah',
    weight: '5–8 carats',
  },
  Me: {
    stone: 'Emerald (Panna)',
    uparatna: 'Green Peridot / Onyx',
    metal: 'Gold or Silver',
    finger: 'Little finger',
    day: 'Wednesday morning',
    rudraksha: '4 Mukhi',
    mantra: 'Om Braam Breem Braum Sah Budhaya Namah',
    weight: '3–6 carats',
  },
  Ju: {
    stone: 'Yellow Sapphire (Pukhraj)',
    uparatna: 'Citrine / Yellow Topaz',
    metal: 'Gold',
    finger: 'Index finger',
    day: 'Thursday morning',
    rudraksha: '5 Mukhi',
    mantra: 'Om Graam Greem Graum Sah Gurave Namah',
    weight: '4–6 carats',
  },
  Ve: {
    stone: 'Diamond or White Sapphire',
    uparatna: 'White Zircon / Opal',
    metal: 'Platinum or Silver',
    finger: 'Middle or Ring finger',
    day: 'Friday morning',
    rudraksha: '6 Mukhi',
    mantra: 'Om Draam Dreem Draum Sah Shukraya Namah',
    weight: '1–1.5 ct (diamond) / 5 ct (white sapphire)',
  },
  Sa: {
    stone: 'Blue Sapphire (Neelam)',
    uparatna: 'Amethyst / Iolite (Neeli)',
    metal: 'Silver or Panchdhatu',
    finger: 'Middle finger',
    day: 'Saturday evening',
    rudraksha: '7 Mukhi',
    mantra: 'Om Praam Preem Praum Sah Shanaye Namah',
    weight: '3–5 carats (always trial first!)',
  },
};

type MuhuratEventId = 'marriage' | 'home' | 'vehicle' | 'business' | 'naming';

const MUHURAT_RULES: Record<
  MuhuratEventId,
  {
    label: string;
    goodNk: string[];
    goodWeekdays: number[]; // 0=Sun..6=Sat
    avoidTithis: number[]; // 0-29
    note: string;
  }
> = {
  marriage: {
    label: 'Marriage (Vivah)',
    goodNk: ['Rohini', 'Mrigashira', 'Magha', 'Uttara Phalguni', 'Hasta', 'Swati', 'Anuradha', 'Mula', 'Uttara Ashadha', 'Uttara Bhadrapada', 'Revati'],
    goodWeekdays: [1, 3, 4, 5],
    avoidTithis: [3, 8, 13, 18, 23, 28, 29],
    note: 'Prefers stable Nakshatras & benefic weekdays (Mon/Wed/Thu/Fri), avoiding Rikta Tithis.',
  },
  home: {
    label: 'Griha Pravesh (Home)',
    goodNk: ['Rohini', 'Mrigashira', 'Uttara Phalguni', 'Chitra', 'Anuradha', 'Uttara Ashadha', 'Uttara Bhadrapada', 'Revati', 'Pushya'],
    goodWeekdays: [1, 3, 4, 5, 6],
    avoidTithis: [3, 8, 13, 18, 23, 28, 29],
    note: 'Steady (Dhruva) & soft Nakshatras support long-term peace and household prosperity.',
  },
  vehicle: {
    label: 'Buy Vehicle',
    goodNk: ['Ashwini', 'Punarvasu', 'Pushya', 'Hasta', 'Chitra', 'Swati', 'Shravana', 'Dhanishta', 'Revati', 'Rohini'],
    goodWeekdays: [1, 3, 4, 5],
    avoidTithis: [3, 8, 13, 18, 23, 28, 29],
    note: 'Swift & movable Nakshatras protect smooth journeys and reduce mechanical friction.',
  },
  business: {
    label: 'Start Business',
    goodNk: ['Ashwini', 'Rohini', 'Pushya', 'Uttara Phalguni', 'Hasta', 'Swati', 'Anuradha', 'Uttara Ashadha', 'Shravana', 'Revati'],
    goodWeekdays: [1, 3, 4, 5],
    avoidTithis: [3, 8, 13, 18, 23, 28, 29],
    note: 'Wednesday (Mercury), Thursday (Jupiter), and Friday (Venus) amplify trade & steady growth.',
  },
  naming: {
    label: 'Namakaran (Naming)',
    goodNk: ['Ashwini', 'Rohini', 'Mrigashira', 'Punarvasu', 'Pushya', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Anuradha', 'Shravana', 'Revati'],
    goodWeekdays: [1, 3, 4, 5],
    avoidTithis: [3, 8, 13, 18, 23, 28, 29],
    note: 'Gentle & auspicious lunar mansions bless the child’s name resonance and temperament.',
  },
};

const NAME_SUGGESTIONS: Record<string, string[]> = {
  Chu: ['Chutki', 'Chulbul'],
  Che: ['Chetan', 'Chetna'],
  Cho: ['Cholan', 'Chokhi'],
  La: ['Lakshya', 'Lavanya', 'Laksh'],
  Li: ['Lina', 'Lipika', 'Likhit'],
  Lu: ['Lubna', 'Luv'],
  Le: ['Lekha', 'Lekhan'],
  Lo: ['Lokesh', 'Lomash', 'Lopa'],
  Aa: ['Aarav', 'Aanya', 'Aadhya'],
  Ee: ['Eeshan', 'Eesha', 'Eeshani'],
  U: ['Uday', 'Urvi', 'Utkarsh'],
  Ae: ['Ekansh', 'Esha'],
  O: ['Omkar', 'Ojas', 'Oviya'],
  Va: ['Varun', 'Vanya', 'Vivaan'],
  Vi: ['Vikram', 'Vidhi', 'Vihaan'],
  Vu: ['Vruksha', 'Vrunda'],
  Ve: ['Vedant', 'Veda', 'Veer'],
  Vo: ['Voma', 'Voshit'],
  Ka: ['Kabir', 'Kavya', 'Karan'],
  Ki: ['Kiran', 'Kiara', 'Kishor'],
  Ku: ['Kunal', 'Kuhu', 'Kush'],
  Gha: ['Ghanashyam', 'Ghatika'],
  Ng: ['Ngan'],
  Chha: ['Chhavi', 'Chhaya'],
  Ke: ['Keshav', 'Ketan', 'Keya'],
  Ko: ['Komal', 'Kovid'],
  Ha: ['Harsh', 'Hansika', 'Hari'],
  Hi: ['Himanshu', 'Hina', 'Hitesh'],
  Hu: ['Hunar', 'Hursh'],
  He: ['Hemant', 'Hema', 'Heer'],
  Ho: ['Hosh', 'Holi'],
  Da: ['Darsh', 'Damini', 'Dev'],
  Di: ['Divya', 'Diya', 'Diksha'],
  Du: ['Durga', 'Dushyant'],
  De: ['Devansh', 'Devika', 'Deepak'],
  Do: ['Dolan', 'Dona'],
  Ma: ['Madhav', 'Maya', 'Manav'],
  Mi: ['Mihir', 'Mira', 'Mitali'],
  Mu: ['Mukund', 'Muskan', 'Mukul'],
  Me: ['Meera', 'Mehul', 'Meghna'],
  Mo: ['Mohit', 'Moksh', 'Mona'],
  Ta: ['Tanvi', 'Tanmay', 'Tara'],
  Ti: ['Tisha', 'Tilak'],
  Tu: ['Tushar', 'Tulsi', 'Tuhin'],
  Te: ['Tejas', 'Tejal'],
  To: ['Tosha', 'Toral'],
  Pa: ['Parth', 'Pari', 'Pranav'],
  Pi: ['Pihu', 'Piyush'],
  Pu: ['Pujit', 'Purva', 'Punit'],
  Sha: ['Shashank', 'Shanya', 'Shauri'],
  Na: ['Naksh', 'Naina', 'Naman'],
  Tha: ['Thanvi', 'Thakur'],
  Pe: ['Pehar', 'Perina'],
  Po: ['Pooja', 'Poonam'],
  Ra: ['Raghav', 'Rhea', 'Reyansh'],
  Ri: ['Rishabh', 'Riya', 'Ritvik'],
  Ru: ['Rudra', 'Ruhi', 'Ruhan'],
  Re: ['Rehan', 'Revati', 'Reya'],
  Ro: ['Rohan', 'Roshni', 'Rohit'],
  Ni: ['Nikhil', 'Nisha', 'Nivaan'],
  Nu: ['Nupur', 'Nutan'],
  Ne: ['Neha', 'Neel', 'Neil'],
  No: ['Nora', 'Nohar'],
  Ya: ['Yash', 'Yashi', 'Yaksh'],
  Yi: ['Yisha', 'Yina'],
  Yu: ['Yug', 'Yuvraj', 'Yukti'],
  Ye: ['Yeshu', 'Yena'],
  Yo: ['Yogesh', 'Yogi', 'Yoshita'],
  Bha: ['Bhavya', 'Bharat', 'Bhumi'],
  Bhi: ['Bhim', 'Bhinna'],
  Bhu: ['Bhuvan', 'Bhumika'],
  Dha: ['Dhruv', 'Dhara', 'Dhanvi'],
  Pha: ['Phalgun', 'Phalguni'],
  Bhe: ['Bherav', 'Bhela'],
  Bho: ['Bholanath', 'Bhoomi'],
  Ja: ['Jatin', 'Jaya', 'Jhanvi'],
  Ji: ['Jiya', 'Jigar', 'Jivika'],
  Ju: ['Juhi', 'Jugal'],
  Je: ['Jeevan', 'Jeevika'],
  Jo: ['Joshi', 'Joya'],
  Ga: ['Gaurav', 'Gargi', 'Garv'],
  Gi: ['Girish', 'Gita', 'Gitanjali'],
  Gu: ['Gunjan', 'Gurav'],
  Ge: ['Geet', 'Geetika'],
  Go: ['Gopal', 'Gauri', 'Govind'],
  Sa: ['Samar', 'Saanvi', 'Sahil'],
  Si: ['Siddharth', 'Siya', 'Simran'],
  Su: ['Surya', 'Suhani', 'Sumit'],
  Se: ['Sejal', 'Sena'],
  So: ['Soham', 'Sonal', 'Sonali'],
  Jha: ['Jhalak', 'Jharna'],
  Cha: ['Charvi', 'Chaitanya'],
  Chi: ['Chirag', 'Chitra'],
};

type CalcTab = 'muhurat' | 'sadesati' | 'ratna' | 'babyname' | 'calendar';

interface VedicCalculatorsStudioProps {
  onSendInquiry: (subject: string, body: string) => void;
}

export function VedicCalculatorsStudio({ onSendInquiry }: VedicCalculatorsStudioProps) {
  const { profile, hasProfile } = useBirthProfile();
  const [tab, setTab] = useState<CalcTab>('muhurat');

  // Shared derived Moon/Lagna signs when profile exists
  const profileSigns = useMemo(() => {
    if (!hasProfile || !profile.dob) return null;
    const ms = localToUtcMs(profile.dob, profile.tob || '12:00', 'Asia/Kolkata');
    if (Number.isNaN(ms)) return null;
    const moLon = siderealAt('Mo', ms);
    const suLon = siderealAt('Su', ms);
    return {
      moonSign: Math.floor(moLon / 30),
      moonNk: getNakshatraInfo(moLon),
      sunSign: Math.floor(suLon / 30),
    };
  }, [hasProfile, profile.dob, profile.tob]);

  // 1. Muhurat Finder state
  const [muhuratEvent, setMuhuratEvent] = useState<MuhuratEventId>('business');

  const muhuratDays = useMemo(() => {
    const rule = MUHURAT_RULES[muhuratEvent];
    const now = new Date();
    now.setUTCHours(4, 30, 0, 0); // ~10:00 AM IST morning anchor
    const results: Array<{
      ms: number;
      dateStr: string;
      weekday: string;
      tithiLabel: string;
      nkName: string;
      score: number;
      taraNote: string;
    }> = [];

    for (let i = 1; i <= 30; i++) {
      const ms = now.getTime() + i * 864e5;
      const d = new Date(ms);
      const wd = d.getUTCDay();
      const mo = siderealAt('Mo', ms);
      const su = siderealAt('Su', ms);
      const diff = rv(mo - su);
      const ti = Math.floor(diff / 12);
      const nk = getNakshatraInfo(mo);

      if (rule.avoidTithis.includes(ti)) continue;

      let score = 52;
      if (rule.goodNk.includes(nk.name)) score += 24;
      if (rule.goodWeekdays.includes(wd)) score += 12;
      if ([1, 2, 4, 6, 9, 10, 12].includes(ti % 15)) score += 6;

      let taraNote = '';
      if (profileSigns) {
        const taraIdx = ((nk.index - profileSigns.moonNk.index + 27) % 27) % 9;
        const taraMap = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyak', 'Sadhana', 'Naidhana', 'Mitra', 'Param Mitra'];
        taraNote = taraMap[taraIdx];
        if ([1, 3, 5, 7, 8].includes(taraIdx)) score += 6;
        else if ([2, 4, 6].includes(taraIdx)) score -= 12;
      }

      score = Math.max(25, Math.min(98, score));
      if (score < 64) continue;

      results.push({
        ms,
        dateStr: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        weekday: WD[wd],
        tithiLabel: `${ti < 15 ? 'Shukla' : 'Krishna'} ${ti === 29 ? 'Amavasya' : TN[ti % 15]}`,
        nkName: nk.name,
        score,
        taraNote,
      });
    }

    return results.sort((a, b) => b.score - a.score).slice(0, 8);
  }, [muhuratEvent, profileSigns]);

  // 2. 30-Year Sade Sati & Dhaiya Timeline state
  const [ssMoonSign, setSsMoonSign] = useState<number>(() => profileSigns?.moonSign ?? 0);
  useEffect(() => {
    if (profileSigns) setSsMoonSign(profileSigns.moonSign);
  }, [profileSigns?.moonSign]);

  const sadeSatiData = useMemo(() => {
    const startMs = Date.now();
    const currentSaturn = Math.floor(siderealAt('Sa', startMs) / 30);
    const distNow = (currentSaturn - ssMoonSign + 12) % 12;
    const statusNow =
      distNow === 11
        ? { label: 'Rising Sade Sati (1st Phase)', desc: 'Saturn transiting 12th from Moon — simplify expenses, guard sleep, build inner structure.', tone: 'amber' }
        : distNow === 0
          ? { label: 'Peak Sade Sati (2nd Phase)', desc: 'Saturn directly on Moon — intense accountability that forges lifelong maturity.', tone: 'amber' }
          : distNow === 1
            ? { label: 'Setting Sade Sati (3rd Phase)', desc: 'Saturn in 2nd from Moon — stabilize family, speech & compounding income.', tone: 'gold' }
            : distNow === 3
              ? { label: 'Kantaka Shani (4th Dhaiya)', desc: '2.5-year home & career pivot encouraging stronger roots and patience.', tone: 'gold' }
              : distNow === 7
                ? { label: 'Ashtama Shani (8th Dhaiya)', desc: '2.5-year deep transformation cycle — prioritize health, steady routine & patience.', tone: 'amber' }
                : { label: 'Clear — No Sade Sati', desc: `Saturn sits in ${SG[currentSaturn]} (House ${distNow + 1} from your Moon). Clean tailwind for growth.`, tone: 'emerald' };

    // Scan next 30 years in 15-day increments to build Saturn sign windows
    const stepMs = 15 * 864e5;
    const periods: Array<{ kind: string; phase: string; start: string; end: string; sign: string }> = [];
    let prevSign = currentSaturn;
    let windowStart = startMs;
    const endHorizon = startMs + 30 * 365.25 * 864e5;

    const classify = (sg: number) => {
      const d = (sg - ssMoonSign + 12) % 12;
      if (d === 11) return { kind: 'Sade Sati', phase: 'Rising (12th)' };
      if (d === 0) return { kind: 'Sade Sati', phase: 'Peak (1st)' };
      if (d === 1) return { kind: 'Sade Sati', phase: 'Setting (2nd)' };
      if (d === 3) return { kind: 'Dhaiya', phase: 'Kantaka (4th)' };
      if (d === 7) return { kind: 'Dhaiya', phase: 'Ashtama (8th)' };
      return null;
    };

    for (let t = startMs + stepMs; t <= endHorizon; t += stepMs) {
      const sg = Math.floor(siderealAt('Sa', t) / 30);
      if (sg !== prevSign) {
        const cls = classify(prevSign);
        if (cls) {
          periods.push({
            ...cls,
            sign: SG[prevSign],
            start: new Date(windowStart).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
            end: new Date(t).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
          });
        }
        prevSign = sg;
        windowStart = t;
      }
    }
    const lastCls = classify(prevSign);
    if (lastCls) {
      periods.push({
        ...lastCls,
        sign: SG[prevSign],
        start: new Date(windowStart).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
        end: new Date(endHorizon).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      });
    }

    return { currentSaturn, statusNow, periods };
  }, [ssMoonSign]);

  // 3. Gemstone & Rudraksha Advisor state
  const [ratnaLagna, setRatnaLagna] = useState<number>(0);
  const ratnaCards = useMemo(() => {
    const h1Sign = ratnaLagna;
    const h5Sign = (ratnaLagna + 4) % 12;
    const h9Sign = (ratnaLagna + 8) % 12;
    return [
      { role: 'Life Stone · 1st Lord (Lagna)', lord: SGL[h1Sign], sign: SG[h1Sign], info: RATNA_DATA[SGL[h1Sign]] },
      { role: 'Intellect & Joy · 5th Lord', lord: SGL[h5Sign], sign: SG[h5Sign], info: RATNA_DATA[SGL[h5Sign]] },
      { role: 'Fortune & Grace · 9th Lord', lord: SGL[h9Sign], sign: SG[h9Sign], info: RATNA_DATA[SGL[h9Sign]] },
    ];
  }, [ratnaLagna]);

  // 4. Baby Name & Akshara state
  const [bnDob, setBnDob] = useState(() => profile.dob || '');
  const [bnTob, setBnTob] = useState(() => profile.tob || '09:00');
  const [bnNkIdx, setBnNkIdx] = useState(() => profileSigns?.moonNk.index ?? 0);
  const [bnPada, setBnPada] = useState(() => profileSigns?.moonNk.pada ?? 1);

  const handleBabyDate = (d: string, t: string) => {
    setBnDob(d);
    setBnTob(t);
    if (!d) return;
    const ms = localToUtcMs(d, t || '12:00', 'Asia/Kolkata');
    if (!Number.isNaN(ms)) {
      const nk = getNakshatraInfo(siderealAt('Mo', ms));
      setBnNkIdx(nk.index);
      setBnPada(nk.pada);
    }
  };

  const activeSyllable = PADA_SYLLABLES[bnNkIdx][bnPada - 1];
  const suggestedNames = NAME_SUGGESTIONS[activeSyllable] || ['Ask for curated list'];

  // 5. 90-Day Vrat, Ekadashi, Purnima & Sankranti Calendar
  const [calFilter, setCalFilter] = useState<'all' | 'ekadashi' | 'moon' | 'sankranti' | 'vrat'>('all');

  const upcomingEvents = useMemo(() => {
    const start = new Date();
    start.setUTCHours(2, 0, 0, 0);
    const items: Array<{ date: string; day: string; title: string; kind: 'ekadashi' | 'moon' | 'sankranti' | 'vrat'; detail: string }> = [];

    let prevTi = -1;
    let prevSuSign = -1;

    for (let i = 0; i <= 90; i++) {
      const ms = start.getTime() + i * 864e5;
      const d = new Date(ms);
      const mo = siderealAt('Mo', ms);
      const su = siderealAt('Su', ms);
      const ti = Math.floor(rv(mo - su) / 12);
      const suSign = Math.floor(su / 30);
      const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const dayStr = WD[d.getUTCDay()].slice(0, 3);

      if (prevTi !== -1 && ti !== prevTi) {
        if (ti === 10) items.push({ date: dateStr, day: dayStr, title: 'Shukla Ekadashi', kind: 'ekadashi', detail: 'Waxing 11th lunar day · fasting & clarity' });
        if (ti === 25) items.push({ date: dateStr, day: dayStr, title: 'Krishna Ekadashi', kind: 'ekadashi', detail: 'Waning 11th lunar day · detox & devotion' });
        if (ti === 14) items.push({ date: dateStr, day: dayStr, title: `Purnima (${SG[Math.floor(mo / 30)]})`, kind: 'moon', detail: 'Full Moon peak · gratitude, Satyanarayan puja' });
        if (ti === 29) items.push({ date: dateStr, day: dayStr, title: `Amavasya (${SG[Math.floor(mo / 30)]})`, kind: 'moon', detail: 'New Moon · ancestor remembrance & quiet reset' });
        if (ti === 18) items.push({ date: dateStr, day: dayStr, title: 'Sankashti Chaturthi', kind: 'vrat', detail: 'Moonrise Ganesha fast for removing obstacles' });
        if (ti === 12 || ti === 27) items.push({ date: dateStr, day: dayStr, title: ti === 12 ? 'Shukla Pradosh Vrat' : 'Krishna Pradosh Vrat', kind: 'vrat', detail: 'Evening Shiva meditation during twilight' });
      }
      if (prevSuSign !== -1 && suSign !== prevSuSign) {
        items.push({ date: dateStr, day: dayStr, title: `${SS[suSign]} Sankranti`, kind: 'sankranti', detail: `Sun enters ${SG[suSign]} · auspicious charity day` });
      }

      prevTi = ti;
      prevSuSign = suSign;
    }

    return items;
  }, []);

  const filteredCalendar = upcomingEvents.filter((e) => calFilter === 'all' || e.kind === calFilter);

  return (
    <section id="calculators-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        {/* Clean Editorial Heading */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--c-gold)] uppercase">
              Essential Vedic Calculators
            </p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Every tool people search for — real math
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--c-body)]">
              Auspicious Muhurat dates, your 30-year Sade Sati timeline, safe gemstone &amp; Rudraksha guides,
              baby name Nakshatra syllables, and a live 90-day Ekadashi &amp; Sankranti calendar.
            </p>
          </div>
        </div>

        {/* Crisp 5-Tool Tab Bar */}
        <div className="mt-8 flex overflow-x-auto no-scrollbar rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-1 text-xs shadow-[var(--c-shadow)]">
          {[
            { id: 'muhurat' as const, label: 'Muhurat Finder', icon: Compass },
            { id: 'sadesati' as const, label: 'Sade Sati (30-Yr)', icon: Timer },
            { id: 'ratna' as const, label: 'Gemstone & Rudraksha', icon: Gem },
            { id: 'babyname' as const, label: 'Baby Name Akshara', icon: Baby },
            { id: 'calendar' as const, label: '90-Day Vrat Calendar', icon: Calendar },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] text-[#1E1404]'
                    : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* 1. MUHURAT FINDER */}
          {tab === 'muhurat' && (
            <motion.div
              key="calc-muhurat"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-6 rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-6 sm:p-7 shadow-[var(--c-shadow)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--c-line)] pb-5">
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(MUHURAT_RULES) as MuhuratEventId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMuhuratEvent(id)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        muhuratEvent === id
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-body)] hover:border-[var(--c-line-gold)]'
                      }`}
                    >
                      {MUHURAT_RULES[id].label}
                    </button>
                  ))}
                </div>
                <p className="text-[11.5px] text-[var(--c-muted)] max-w-[38ch]">
                  {MUHURAT_RULES[muhuratEvent].note}
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {muhuratDays.map((day, idx) => (
                  <div
                    key={day.ms}
                    className={`rounded-xl border p-4 transition-colors ${
                      idx === 0
                        ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]/50'
                        : 'border-[var(--c-line)] bg-[var(--c-surface-soft)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[var(--c-gold)]">{idx === 0 ? 'TOP PICK' : day.weekday}</span>
                      <span className="font-mono-tabular font-semibold text-[var(--c-emerald)]">{day.score}%</span>
                    </div>
                    <div className="mt-1.5 font-display text-2xl text-[var(--c-ink)]">{day.dateStr}</div>
                    <div className="mt-1 text-xs text-[var(--c-body)]">{day.nkName} · {day.tithiLabel}</div>
                    {day.taraNote && (
                      <div className="mt-2 text-[11px] font-medium text-[var(--c-gold)]">
                        Personal Tara: {day.taraNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--c-line)] pt-4 text-xs">
                <span className="text-[var(--c-muted)]">
                  {profileSigns
                    ? `Scores personalized using your saved ${SG[profileSigns.moonSign]} Moon (${profileSigns.moonNk.name}).`
                    : 'Tip: Enter your birth date above to personalize scores with Tara Bala.'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onSendInquiry(
                      `Exact Muhurat Request — ${MUHURAT_RULES[muhuratEvent].label}`,
                      `Namaste Vedastro,\n\nI would like an exact lagna-level Muhurat check for ${MUHURAT_RULES[muhuratEvent].label}.\nTop candidate date seen: ${muhuratDays[0]?.dateStr || 'upcoming'}.\n`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2 font-semibold text-[#1E1404]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Request Exact Hour Muhurat
                </button>
              </div>
            </motion.div>
          )}

          {/* 2. 30-YEAR SADE SATI & DHAIYA TIMELINE */}
          {tab === 'sadesati' && (
            <motion.div
              key="calc-ss"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-6 space-y-5"
            >
              <div className="sky-portal rounded-2xl border border-[#E3BC66]/35 p-6 text-[#F7F3EA]">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E6C26E] uppercase">
                      Select Your Moon Sign (Rashi)
                    </p>
                    <h3 className="mt-1 font-display text-3xl text-white">{sadeSatiData.statusNow.label}</h3>
                    <p className="mt-1.5 max-w-[56ch] text-xs leading-relaxed text-[#CBD5F0]">
                      {sadeSatiData.statusNow.desc}
                    </p>
                  </div>
                  <select
                    aria-label="Choose Moon Sign for Sade Sati"
                    value={ssMoonSign}
                    onChange={(e) => setSsMoonSign(Number(e.target.value))}
                    className="rounded-lg border border-[#E6C26E]/45 bg-[#0D1530] px-4 py-2.5 text-sm font-medium text-white focus:border-[#E6C26E] focus:outline-none"
                  >
                    {SG.map((sg, i) => (
                      <option key={sg} value={i}>
                        {sg} ({SS[i]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 shadow-[var(--c-shadow)]">
                <div className="text-xs font-semibold tracking-[0.14em] text-[var(--c-gold)] uppercase mb-4">
                  Next 30 Years of Saturn Cycles for {SG[ssMoonSign]} Moon
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sadeSatiData.periods.map((p, idx) => (
                    <div
                      key={`${p.start}-${idx}`}
                      className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[var(--c-ink)]">{p.kind}</span>
                        <span className="font-mono-tabular text-[11px] text-[var(--c-gold)]">{p.phase}</span>
                      </div>
                      <div className="mt-1.5 font-mono-tabular text-sm font-semibold text-[var(--c-ink)]">
                        {p.start} → {p.end}
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--c-muted)]">Saturn in {p.sign}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* 3. GEMSTONE, RUDRAKSHA & MANTRA ADVISOR */}
          {tab === 'ratna' && (
            <motion.div
              key="calc-ratna"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] px-5 py-4 shadow-[var(--c-shadow)]">
                <div>
                  <div className="text-xs font-semibold text-[var(--c-gold)]">Select Your Ascendant (Lagna)</div>
                  <p className="text-[11.5px] text-[var(--c-muted)]">
                    Classical Jyotish only prescribes stones for friendly Trikona lords (1st, 5th &amp; 9th).
                  </p>
                </div>
                <select
                  aria-label="Choose Lagna sign for Gemstone guide"
                  value={ratnaLagna}
                  onChange={(e) => setRatnaLagna(Number(e.target.value))}
                  className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface-soft)] px-4 py-2 text-sm font-medium text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                >
                  {SG.map((sg, i) => (
                    <option key={sg} value={i}>
                      {sg} Lagna ({SS[i]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {ratnaCards.map((c) => (
                  <div
                    key={c.role}
                    className="rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 shadow-[var(--c-shadow)] space-y-3"
                  >
                    <div>
                      <div className="text-[11px] font-semibold tracking-[0.12em] text-[var(--c-gold)] uppercase">
                        {c.role}
                      </div>
                      <h3 className="mt-1 font-display text-2xl text-[var(--c-ink)]">{c.info.stone}</h3>
                      <p className="text-xs text-[var(--c-muted)]">
                        {c.sign} · Ruled by {PN[c.lord]} ({PN_HI[c.lord]})
                      </p>
                    </div>
                    <div className="space-y-1.5 border-t border-[var(--c-line)] pt-3 text-xs text-[var(--c-body)]">
                      <div><strong className="text-[var(--c-ink)]">Affordable substitute:</strong> {c.info.uparatna}</div>
                      <div><strong className="text-[var(--c-ink)]">Metal &amp; finger:</strong> {c.info.metal} · {c.info.finger}</div>
                      <div><strong className="text-[var(--c-ink)]">Weight &amp; day:</strong> {c.info.weight} · {c.info.day}</div>
                      <div><strong className="text-[var(--c-ink)]">Rudraksha:</strong> {c.info.rudraksha}</div>
                    </div>
                    <div className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-gold-soft)] p-3 text-[11px]">
                      <div className="font-semibold text-[var(--c-gold)]">Free Mantra Alternative</div>
                      <div className="mt-0.5 italic text-[var(--c-ink)]">{c.info.mantra}</div>
                    </div>
                  </div>
                ))}
              </div>

              <p className="inline-flex items-center gap-2 text-xs text-[var(--c-muted)]">
                <ShieldCheck className="h-4 w-4 text-[var(--c-emerald)] shrink-0" />
                Honest guidance: never wear Blue Sapphire, Coral, or Emerald purely from Lagna without checking chart dignity &amp; running Dasha.
              </p>
            </motion.div>
          )}

          {/* 4. BABY NAME & NAKSHATRA AKSHARA FINDER */}
          {tab === 'babyname' && (
            <motion.div
              key="calc-baby"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-6 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]"
            >
              <div className="rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 shadow-[var(--c-shadow)] space-y-4">
                <div className="text-xs font-semibold tracking-[0.14em] text-[var(--c-gold)] uppercase">
                  Find Starting Syllable
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bn-dob" className="block text-xs text-[var(--c-muted)]">Birth Date</label>
                    <input
                      id="bn-dob"
                      type="date"
                      value={bnDob}
                      onChange={(e) => handleBabyDate(e.target.value, bnTob)}
                      className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2 text-sm font-mono-tabular text-[var(--c-ink)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="bn-tob" className="block text-xs text-[var(--c-muted)]">Birth Time</label>
                    <input
                      id="bn-tob"
                      type="time"
                      value={bnTob}
                      onChange={(e) => handleBabyDate(bnDob, e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2 text-sm font-mono-tabular text-[var(--c-ink)]"
                    />
                  </div>
                </div>
                <div className="text-[11px] text-[var(--c-muted)]">Or pick directly from the 27 Nakshatras:</div>
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <select
                    aria-label="Select Nakshatra"
                    value={bnNkIdx}
                    onChange={(e) => setBnNkIdx(Number(e.target.value))}
                    className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface-soft)] px-3 py-2 text-sm text-[var(--c-ink)]"
                  >
                    {NK.map((name, i) => (
                      <option key={name} value={i}>
                        {i + 1}. {name}
                      </option>
                    ))}
                  </select>
                  <div className="flex rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-0.5 text-xs">
                    {[1, 2, 3, 4].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setBnPada(p)}
                        className={`rounded-md px-3 py-1.5 font-semibold ${
                          bnPada === p ? 'bg-[var(--c-gold-bright)] text-[#1E1404]' : 'text-[var(--c-muted)]'
                        }`}
                      >
                        P{p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="sky-portal rounded-2xl border border-[#E3BC66]/35 p-6 text-[#F7F3EA] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#E6C26E]">
                    <span>{NK[bnNkIdx]} · Pada {bnPada}</span>
                    <span>{NK_GANA[bnNkIdx]} Gana</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-4">
                    <span className="font-display text-6xl font-semibold text-[#F5DA92]">{activeSyllable}</span>
                    <span className="text-xs text-[#CBD5F0]">
                      Classical starting sound · Deity: <strong className="text-white">{NK_DEITIES[bnNkIdx]}</strong>
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#CBD5F0]">{NT[bnNkIdx]}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {suggestedNames.map((nm) => (
                      <span
                        key={nm}
                        className="rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        {nm}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="text-[#B8C6E6]">
                    All 4 Padas: {PADA_SYLLABLES[bnNkIdx].join(' · ')}
                  </span>
                  <a
                    href={buildMailtoLink(
                      `Baby Name Consultation — ${NK[bnNkIdx]} Pada ${bnPada}`,
                      `Namaste Vedastro,\n\nWe would love curated baby name suggestions starting with "${activeSyllable}" (${NK[bnNkIdx]} Pada ${bnPada}).\n`
                    )}
                    className="inline-flex items-center gap-1 font-semibold text-[#F5DA92] hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Curate Names
                  </a>
                </div>
              </div>
            </motion.div>
          )}

          {/* 5. 90-DAY VRAT, EKADASHI, PURNIMA & SANKRANTI CALENDAR */}
          {tab === 'calendar' && (
            <motion.div
              key="calc-cal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-6 rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 shadow-[var(--c-shadow)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--c-line)] pb-4">
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    { id: 'all' as const, label: 'All Events' },
                    { id: 'ekadashi' as const, label: 'Ekadashi' },
                    { id: 'moon' as const, label: 'Purnima / Amavasya' },
                    { id: 'sankranti' as const, label: 'Sankranti' },
                    { id: 'vrat' as const, label: 'Pradosh / Chaturthi' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCalFilter(f.id)}
                      className={`rounded-lg border px-3 py-1.5 font-medium transition-colors ${
                        calFilter === f.id
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                          : 'border-[var(--c-line)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono-tabular text-[11px] text-[var(--c-muted)]">
                  Next 90 days · {filteredCalendar.length} dates
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCalendar.slice(0, 18).map((ev, i) => (
                  <div
                    key={`${ev.date}-${ev.title}-${i}`}
                    className="flex items-start gap-3 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5"
                  >
                    <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface)] py-1.5 text-center">
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--c-gold)]">{ev.date}</span>
                      <span className="text-[10px] text-[var(--c-muted)]">{ev.day}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--c-ink)]">{ev.title}</div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[var(--c-muted)]">{ev.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
