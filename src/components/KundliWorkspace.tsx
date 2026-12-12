import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bookmark,
  Check,
  ChevronRight,
  Download,
  Lock,
  Printer,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { buildGmailComposeLink, buildMailtoLink, buildUpiUri, CFG, formatINR } from '../config/vedastro';
import { useBirthProfile } from '../context/BirthProfileContext';
import { useToast } from '../context/ToastContext';
import {
  downloadReceiptFile,
  generateOrderId,
  getUnlockForChart,
  makeChartId,
  OrderRecord,
  saveOrder,
  saveUnlockForChart,
} from '../lib/orderStore';
import { CheckoutPayload } from './CheckoutModal';
import { ShareCardModal } from './ShareCardModal';
import {
  CITIES,
  DT,
  FALLBACK_COUNTRIES,
  G9,
  GF,
  GV,
  HT,
  LT,
  NK,
  NT,
  PC,
  PlanetKey,
  PN,
  REMEDIES,
  SG,
  SGL,
  SS,
  TN,
  VG,
  WD,
  YN,
} from '../engine/astroData';
import {
  buildAntardashas,
  buildPratyantardashas,
  calcChart,
  ChartCalculation,
  computeUpagrahaTimes,
  DashaPeriod,
  formatDateShort,
  formatDeg,
  getNakshatraInfo,
  getVargaSign,
  localToUtcMs,
  nextIngress,
  planetState,
  planetStrengthScore,
  resolvePlace,
  rv,
  siderealAt,
} from '../engine/astrology';
import { ChartToken, KundliChartSvg } from './KundliChartSvg';
import { MasterPredictiveSuite } from './MasterPredictiveSuite';
import { UpiQrCode } from './UpiQrCode';
import { PlanetIconSvg, ZodiacIcon } from './ZodiacIcons';

export interface BirthInputData {
  name: string;
  dob: string;
  tob: string;
  pob: string;
  lat: number;
  lon: number;
  tz: string;
  approx?: boolean;
}

interface SavedChart extends BirthInputData {
  id: string;
  lagna: string;
  moon: string;
  savedAt: number;
}

type TabKey = 'overview' | 'master' | 'predictions' | 'charts' | 'planets' | 'dasha' | 'transit' | 'remedies' | 'year';

const STORAGE_KEY = 'vedastro_saved_charts_v1';

type FocusKey = 'all' | 'career' | 'love' | 'health' | 'timing';

const FOCUS_OPTIONS: Array<{ id: FocusKey; label: string }> = [
  { id: 'all', label: 'All Areas' },
  { id: 'career', label: 'Career & Money' },
  { id: 'love', label: 'Marriage & Love' },
  { id: 'health', label: 'Health & Peace' },
  { id: 'timing', label: 'Life Timing' },
];

interface KundliWorkspaceProps {
  prefillDob?: string;
  onSendToBooking: (details: { name: string; dob: string; tob: string; pob: string; summary: string }) => void;
  onOpenCheckout?: (payload: CheckoutPayload) => void;
  loadChartRequest?: { name: string; dob: string; tob: string; pob: string; ts: number } | null;
}

function CosmicEnergyWave({
  months,
  blurred = false,
}: {
  months: Array<{ label: string; score: number }>;
  blurred?: boolean;
}) {
  const w = 640;
  const h = 165;
  const padX = 28;
  const padTop = 22;
  const padBottom = 30;
  const innerW = w - padX * 2;
  const innerH = h - padTop - padBottom;
  const pts = months.map((m, i) => {
    const x = padX + (i / Math.max(1, months.length - 1)) * innerW;
    const norm = Math.max(0, Math.min(1, (m.score - 20) / 76));
    const y = padTop + (1 - norm) * innerH;
    return { x, y, ...m };
  });

  const smoothPath = pts.reduce((acc, p, i, arr) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = arr[i - 1];
    const cx = ((prev.x + p.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, '');

  const areaPath = `${smoothPath} L ${pts[pts.length - 1].x.toFixed(1)} ${(h - padBottom).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(h - padBottom).toFixed(1)} Z`;

  return (
    <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5 sm:p-4">
      <div className="flex items-center justify-between text-[11px] mb-2">
        <span className="font-medium tracking-[0.14em] text-[var(--c-gold)]">12-MONTH COSMIC ENERGY WAVE</span>
        <span className="text-[var(--c-muted)]">Peak &gt; 65 · Review &lt; 50</span>
      </div>
      <div className={blurred ? 'blur-[4px] opacity-80 select-none pointer-events-none' : ''}>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible" role="img" aria-label="12-month cosmic energy curve">
          <defs>
            <linearGradient id="vedastroWaveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C99738" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#1B2854" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#C99738" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="vedastroWaveStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9A6C18" />
              <stop offset="50%" stopColor="#E6C26E" />
              <stop offset="100%" stopColor="#9A6C18" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => {
            const gy = padTop + g * innerH;
            return (
              <line
                key={g}
                x1={padX}
                y1={gy}
                x2={w - padX}
                y2={gy}
                stroke="#9A6C18"
                strokeOpacity="0.16"
                strokeDasharray="3 5"
              />
            );
          })}
          <path d={areaPath} fill="url(#vedastroWaveFill)" />
          <path d={smoothPath} fill="none" stroke="url(#vedastroWaveStroke)" strokeWidth="2.4" strokeLinecap="round" />
          {pts.map((p, i) => {
            const color = p.score >= 65 ? '#0D7A52' : p.score < 50 ? '#A1550D' : '#9A6C18';
            return (
              <g key={`${p.label}-${i}`}>
                <circle cx={p.x} cy={p.y} r="3.8" fill="#FFFFFF" stroke={color} strokeWidth="2.2" />
                {i % 2 === 0 && (
                  <text
                    x={p.x}
                    y={h - 9}
                    textAnchor="middle"
                    fill="#5D6682"
                    fontSize="10"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {p.label.split(' ')[0]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function KundliWorkspace({
  prefillDob,
  onSendToBooking,
  onOpenCheckout,
  loadChartRequest,
}: KundliWorkspaceProps) {
  const { profile, updateProfile } = useBirthProfile();
  const { notify } = useToast();
  const [name, setName] = useState(() => profile.name || '');
  const [dob, setDob] = useState(() => profile.dob || '');
  const [tob, setTob] = useState(() => profile.tob || '');
  const [pob, setPob] = useState(() => profile.pob || '');
  const [shareOpen, setShareOpen] = useState(false);
  const [mobileFormOpen, setMobileFormOpen] = useState(true);
  const [fallbackCountry, setFallbackCountry] = useState('IN');
  const [showFallback, setShowFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [savedCharts, setSavedCharts] = useState<SavedChart[]>([]);
  const [activeBirth, setActiveBirth] = useState<BirthInputData | null>(null);
  const [chart, setChart] = useState<ChartCalculation | null>(null);
  const [utcMs, setUtcMs] = useState<number>(0);

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [focusArea, setFocusArea] = useState<FocusKey>('all');
  const [selectedVarga, setSelectedVarga] = useState<number | 'm'>(1);
  const [selectedHouse, setSelectedHouse] = useState<number | null>(1);
  const [expandedAntar, setExpandedAntar] = useState<string | null>(null);
  const [showInlineFallback, setShowInlineFallback] = useState(false);

  // Persistent unlock states synced with localStorage orderStore
  const [unlockedKundli, setUnlockedKundli] = useState(false);
  const [unlockedYear, setUnlockedYear] = useState(false);
  const [utrKundli, setUtrKundli] = useState('');
  const [utrYear, setUtrYear] = useState('');
  const [activeOrderId, setActiveOrderId] = useState('');
  const [unlockPlan, setUnlockPlan] = useState<'kundli' | 'year' | 'bundle'>('bundle');
  const [unlockUtrInput, setUnlockUtrInput] = useState('');
  const [unlockError, setUnlockError] = useState('');

  const syncUnlockStateForBirth = (birth: BirthInputData | null) => {
    if (!birth) {
      setUnlockedKundli(false);
      setUnlockedYear(false);
      setUtrKundli('');
      setUtrYear('');
      setActiveOrderId('');
      return;
    }
    const rec = getUnlockForChart(makeChartId(birth.dob, birth.tob, birth.pob));
    if (rec) {
      setUnlockedKundli(rec.kundli);
      setUnlockedYear(rec.year);
      setUtrKundli(rec.utrKundli || '');
      setUtrYear(rec.utrYear || '');
      setActiveOrderId(rec.orderId || '');
    } else {
      setUnlockedKundli(false);
      setUnlockedYear(false);
      setUtrKundli('');
      setUtrYear('');
      setActiveOrderId('');
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSavedCharts(JSON.parse(raw));
    } catch {
      // Ignore storage read failure
    }
  }, []);

  useEffect(() => {
    if (!activeBirth) return;
    const onUpdate = () => syncUnlockStateForBirth(activeBirth);
    window.addEventListener('vedastro:store-updated', onUpdate);
    return () => window.removeEventListener('vedastro:store-updated', onUpdate);
  }, [activeBirth]);

  useEffect(() => {
    if (prefillDob) setDob(prefillDob);
  }, [prefillDob]);

  useEffect(() => {
    if (!dob && profile.dob) setDob(profile.dob);
    if (!tob && profile.tob) setTob(profile.tob);
    if (!pob && profile.pob) setPob(profile.pob);
    if (!name && profile.name) setName(profile.name);
  }, [profile.name, profile.dob, profile.tob, profile.pob]);

  useEffect(() => {
    if (!loadChartRequest) return;
    setName(loadChartRequest.name);
    setDob(loadChartRequest.dob);
    setTob(loadChartRequest.tob);
    setPob(loadChartRequest.pob);
    (async () => {
      const place = await resolvePlace(loadChartRequest.pob.trim());
      const fb = FALLBACK_COUNTRIES.IN;
      const coords = place || { lat: fb.lat, lon: fb.lon, tz: fb.tz, label: loadChartRequest.pob, approx: true };
      generateFromData({
        name: loadChartRequest.name,
        dob: loadChartRequest.dob,
        tob: loadChartRequest.tob,
        pob: coords.label,
        lat: coords.lat,
        lon: coords.lon,
        tz: coords.tz,
        approx: coords.approx,
      });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadChartRequest?.ts]);

  const persistSaved = (list: SavedChart[]) => {
    setSavedCharts(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 6)));
    } catch {
      // Ignore quota errors
    }
  };

  const generateFromData = (data: BirthInputData, preserveTab = false) => {
    const computedUtc = localToUtcMs(data.dob, data.tob, data.tz);
    if (Number.isNaN(computedUtc)) {
      setError('Please check your birth date and time.');
      return;
    }
    const calc = calcChart(computedUtc, data.lat, data.lon);
    setUtcMs(computedUtc);
    setChart(calc);
    setActiveBirth(data);
    setMobileFormOpen(false);
    syncUnlockStateForBirth(data);
    setError('');
    setSelectedHouse(1);
    if (!preserveTab) {
      setActiveTab('overview');
    }

    const ascSign = Math.floor(calc.sid.As / 30);
    const moonSign = Math.floor(calc.sid.Mo / 30);
    const entry: SavedChart = {
      ...data,
      id: `${data.dob}-${data.tob}-${data.pob.toLowerCase()}`,
      lagna: SG[ascSign],
      moon: SG[moonSign],
      savedAt: Date.now(),
    };
    const nextList = [entry, ...savedCharts.filter((s) => s.id !== entry.id)].slice(0, 5);
    persistSaved(nextList);

    // Share active birth details seamlessly across Hero, Planetarium, Rare Vault, Milan & Booking
    updateProfile({
      name: data.name || '',
      dob: data.dob,
      tob: data.tob,
      pob: data.pob,
    });
    if (!preserveTab) {
      notify(`${data.name || 'Birth chart'} synced across all tools.`);
    }

    window.setTimeout(() => {
      document.getElementById('kundli-print-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dob || !tob || !pob.trim()) {
      setError('Enter your date, exact time, and city of birth.');
      return;
    }
    setLoading(true);
    setError('');

    let place = await resolvePlace(pob.trim());
    let approx = false;
    if (!place) {
      const fb = FALLBACK_COUNTRIES[fallbackCountry] || FALLBACK_COUNTRIES.IN;
      place = {
        lat: fb.lat,
        lon: fb.lon,
        tz: fb.tz,
        label: `${pob.trim()} (${fb.name}, approx.)`,
        approx: true,
      };
      approx = true;
      setShowFallback(true);
    }

    setLoading(false);
    generateFromData({
      name: name.trim(),
      dob,
      tob,
      pob: place.label,
      lat: place.lat,
      lon: place.lon,
      tz: place.tz,
      approx,
    });
  };

  const loadSampleChart = () => {
    setName('Aarav Sharma');
    setDob('1996-11-14');
    setTob('08:35');
    setPob('Jaipur, Rajasthan');
    generateFromData({
      name: 'Aarav Sharma',
      dob: '1996-11-14',
      tob: '08:35',
      pob: 'Jaipur, Rajasthan',
      lat: 26.91,
      lon: 75.79,
      tz: 'Asia/Kolkata',
    });
  };

  const report = useMemo(() => {
    if (!chart || !activeBirth || !utcMs) return null;
    const s = chart.sid;
    const rt = chart.retro;
    const now = Date.now();
    const as = Math.floor(s.As / 30);
    const ms = Math.floor(s.Mo / 30);
    const nm = getNakshatraInfo(s.Mo);
    const hse = (lon: number) => ((Math.floor(lon / 30) - as + 12) % 12) + 1;

    // FIXED local timezone offset + true UTC midnight sunrise/sunset for Gulika & Mandi!
    const birthDateObj = new Date(utcMs);
    const localOffsetMin = Math.round(
      (Date.UTC(
        Number(activeBirth.dob.split('-')[0]),
        Number(activeBirth.dob.split('-')[1]) - 1,
        Number(activeBirth.dob.split('-')[2]),
        Number(activeBirth.tob.split(':')[0]),
        Number(activeBirth.tob.split(':')[1])
      ) -
        utcMs) /
        6e4
    );
    const up = computeUpagrahaTimes(utcMs, activeBirth.lat, activeBirth.lon, localOffsetMin);
    const gk = calcChart(up.gk, activeBirth.lat, activeBirth.lon).sid.As;
    const md = calcChart(up.md, activeBirth.lat, activeBirth.lon).sid.As;
    const dh = rv(s.Su + 133.3333);
    const vy = rv(360 - dh);
    const pa = rv(vy + 180);
    const ic = rv(360 - pa);
    const uk = rv(ic + 16.6667);

    const upagrahas = [
      { name: 'Gulika', lon: gk },
      { name: 'Mandi', lon: md },
      { name: 'Dhuma', lon: dh },
      { name: 'Vyatipata', lon: vy },
      { name: 'Parivesha', lon: pa },
      { name: 'Indrachapa', lon: ic },
      { name: 'Upaketu', lon: uk },
    ];

    const tt = rv(s.Mo - s.Su);
    const ti = Math.floor(tt / 12);
    const kr = Math.floor(tt / 6);
    const yoga = YN[Math.floor(rv(s.Su + s.Mo) / (40 / 3))];
    const tithi = `${ti < 15 ? 'Shukla' : 'Krishna'} ${ti === 29 ? 'Amavasya' : TN[ti % 15]}`;
    const karana =
      kr === 0
        ? 'Kimstughna'
        : kr >= 57
          ? ['Shakuni', 'Chatushpada', 'Naga'][kr - 57]
          : ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'][(kr - 1) % 7];

    // Vimshottari Dasha
    const MY = 365.25 * 864e5;
    const l0 = (['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'] as PlanetKey[])[nm.index % 9];
    const DL: PlanetKey[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'];
    const DY: Record<PlanetKey, number> = { Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17 };
    const frac = (s.Mo % (40 / 3)) / (40 / 3);
    let t0 = utcMs - DY[l0] * frac * MY;
    const mahadashas: DashaPeriod[] = DL.map((_, j) => {
      const lord = DL[(DL.indexOf(l0) + j) % 9];
      const item: DashaPeriod = [lord, t0, t0 + DY[lord] * MY];
      t0 = item[2];
      return item;
    });
    const currentMaha = mahadashas.find((m) => m[1] <= now && now < m[2]) || mahadashas[mahadashas.length - 1];
    const antardashas = buildAntardashas(currentMaha[0], currentMaha[1]);
    const currentAntar = antardashas.find((a) => a[1] <= now && now < a[2]) || antardashas[antardashas.length - 1];

    // Chara Karakas
    const karakas = (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as PlanetKey[])
      .slice()
      .sort((a, b) => (s[b] % 30) - (s[a] % 30));
    const karakaLabels = [
      ['Atmakaraka', 'Soul & core lesson'],
      ['Amatyakaraka', 'Career & counsel'],
      ['Bhratrikaraka', 'Courage & siblings'],
      ['Matrikaraka', 'Home & mother'],
      ['Putrakaraka', 'Children & creativity'],
      ['Gnatikaraka', 'Obstacles & growth'],
      ['Darakaraka', 'Spouse & partnership'],
    ];

    // Arudha Lagna
    const lagnaLord = SGL[as];
    const llSign = Math.floor(s[lagnaLord] / 30);
    let arudha = (llSign + ((llSign - as + 12) % 12)) % 12;
    if ([0, 6].includes((arudha - as + 12) % 12)) arudha = (arudha + 9) % 12;

    // Yogas & Doshas
    const sgOf = (k: PlanetKey) => Math.floor(s[k] / 30);
    const isKendra = (h: number) => [1, 4, 7, 10].includes(h);
    const yogas: Array<{ title: string; type: 'yoga' | 'caution'; desc: string }> = [];

    if (isKendra(((sgOf('Ju') - ms + 12) % 12) + 1)) {
      yogas.push({
        title: 'Gajakesari Yoga',
        type: 'yoga',
        desc: 'Jupiter in a kendra from Moon supports lasting wisdom, reputation, and recovery after setbacks.',
      });
    }
    if (sgOf('Su') === sgOf('Me')) {
      yogas.push({
        title: 'Budhaditya Yoga',
        type: 'yoga',
        desc: 'Sun and Mercury share a sign, sharpening analytical speed, writing, and persuasive expression.',
      });
    }
    if (sgOf('Mo') === sgOf('Ma')) {
      yogas.push({
        title: 'Chandra-Mangala Yoga',
        type: 'yoga',
        desc: 'Moon with Mars drives strong earning determination and intense emotional momentum.',
      });
    }
    if (sgOf('Ju') === sgOf('Ra')) {
      yogas.push({
        title: 'Guru-Chandala Pattern',
        type: 'caution',
        desc: 'Jupiter with Rahu pulls toward unconventional thinking—verify mentors and avoid over-promising.',
      });
    }
    const MP: Partial<Record<PlanetKey, string>> = { Ma: 'Ruchaka', Me: 'Bhadra', Ju: 'Hamsa', Ve: 'Malavya', Sa: 'Shasha' };
    (Object.keys(MP) as PlanetKey[]).forEach((k) => {
      const st = planetState(k, s, rt);
      if ((st.includes('Ex') || st.includes('Own')) && isKendra(hse(s[k]))) {
        yogas.push({
          title: `${MP[k]} Yoga (Panch Mahapurusha)`,
          type: 'yoga',
          desc: `${PN[k]} sits strongly in a kendra house—a classical signature of distinction in its domain.`,
        });
      }
    });
    const kl = [1, 4, 7, 10].map((h) => ({ l: SGL[(as + h - 1) % 12], h }));
    const tl = [5, 9].map((h) => ({ l: SGL[(as + h - 1) % 12], h }));
    outer: for (const a of kl) {
      for (const b of tl) {
        if (a.l !== b.l && sgOf(a.l) === sgOf(b.l)) {
          yogas.push({
            title: 'Raja Yoga',
            type: 'yoga',
            desc: `${PN[a.l]} (house ${a.h} lord) joins ${PN[b.l]} (house ${b.h} lord), linking consistent effort with visible fortune.`,
          });
          break outer;
        }
      }
    }
    const marsHouse = hse(s.Ma);
    if ([1, 2, 4, 7, 8, 12].includes(marsHouse)) {
      yogas.push({
        title: 'Mangal Dosha Indicated',
        type: 'caution',
        desc: `Mars sits in house ${marsHouse}. Judge strictly alongside cancellations, Jupiter aspects, and your partner's chart—never fear it blindly.`,
      });
    }
    if (!yogas.length) {
      yogas.push({
        title: 'Balanced Chart Signature',
        type: 'yoga',
        desc: 'No extreme headline yoga dominates; results rely steadily on planetary dignity and active Dasha timing.',
      });
    }

    // Planet strength scores
    const strengths = G9.map((k) => ({
      key: k,
      score: planetStrengthScore(k, s, rt, as),
      house: hse(s[k]),
      sign: sgOf(k),
      states: planetState(k, s, rt),
      nakshatra: getNakshatraInfo(s[k]),
    }));

    // Life-area predictions
    const benefics: PlanetKey[] = ['Ju', 'Ve', 'Me', 'Mo'];
    const lordOf = (h: number) => SGL[(as + h - 1) % 12];
    const areas = [
      { label: 'Career & Public Standing', houses: [10] },
      { label: 'Marriage & Partnership', houses: [7] },
      { label: 'Wealth & Savings', houses: [2, 11] },
      { label: 'Health & Vitality', houses: [1, 6] },
      { label: 'Children & Learning', houses: [5] },
      { label: 'Home & Inner Peace', houses: [4] },
    ].map((area) => {
      let val = 50;
      const notes: string[] = [];
      area.houses.forEach((h) => {
        const L = lordOf(h);
        const st = planetState(L, s, rt);
        const lh = hse(s[L]);
        if (st.includes('Ex') || st.includes('Own')) val += 12;
        if (st.includes('Db')) val -= 12;
        if ([1, 4, 5, 7, 9, 10, 11].includes(lh)) val += 8;
        if ([6, 8, 12].includes(lh)) val -= 8;
        G9.forEach((k) => {
          if (hse(s[k]) === h) val += benefics.includes(k) ? 6 : -5;
        });
        notes.push(`${PN[L]} rules house ${h} and sits in house ${lh} (${HT[lh - 1]})`);
      });
      const activeNow = area.houses.some((h) => lordOf(h) === currentMaha[0] || hse(s[currentMaha[0]]) === h);
      if (activeNow) val += 7;
      const score = Math.max(20, Math.min(93, Math.round(val)));
      return {
        ...area,
        score,
        status: score >= 70 ? 'Strong Support' : score >= 55 ? 'Steady with Effort' : 'Patience Advised',
        note: `${notes.join('. ')}.${activeNow ? ` Your running ${PN[currentMaha[0]]} Mahadasha actively highlights this area now.` : ''}`,
      };
    });

    // Live Gochar transit
    const transit = calcChart(now, activeBirth.lat, activeBirth.lon);
    const ts = transit.sid;
    const fm = (k: PlanetKey) => ((Math.floor(ts[k] / 30) - ms + 12) % 12) + 1;
    const satDiff = (Math.floor(ts.Sa / 30) - ms + 12) % 12;
    const sadeSati =
      (
        {
          11: 'Sade Sati, First Phase (Saturn 12th from Moon): discipline around expenses, sleep, and emotional security matters most.',
          0: 'Sade Sati, Peak Phase (Saturn over Moon): deep restructuring of mind, priorities, and resilience.',
          1: 'Sade Sati, Final Phase (Saturn 2nd from Moon): financial and family duties gradually stabilize as pressure lifts.',
          7: 'Ashtama Shani (Saturn 8th from Moon): deliberate, slower period—avoid rushed financial risks.',
          3: 'Kantaka Shani (Saturn 4th from Moon): protect peace at home and pace major property decisions.',
        } as Record<number, string>
      )[satDiff] || 'No Sade Sati or Ashtama Shani active right now.';

    const transitRows = G9.map((k) => {
      const fromMoon = fm(k);
      return {
        key: k,
        sign: Math.floor(ts[k] / 30),
        deg: formatDeg(ts[k]),
        nk: getNakshatraInfo(ts[k]),
        fromLagna: ((Math.floor(ts[k] / 30) - as + 12) % 12) + 1,
        fromMoon,
        favorable: GF[k].includes(fromMoon),
        retro: !!transit.retro[k],
      };
    });

    const ingresses = (['Ju', 'Sa', 'Ra'] as PlanetKey[])
      .map((k) => {
        const g = nextIngress(k, now);
        return g ? { planet: k, sign: g.sg, at: g.at } : null;
      })
      .filter(Boolean) as Array<{ planet: PlanetKey; sign: number; at: number }>;

    // 12-Month Year Ahead Forecast
    const ok7 = (h: number) => [1, 4, 5, 7, 9, 10, 11].includes(h);
    const months = Array.from({ length: 12 }, (_, m) => {
      const t = now + m * 30.44 * 864e5;
      const md_ = mahadashas.find((x) => x[1] <= t && t < x[2]) || mahadashas[8];
      const aa = buildAntardashas(md_[0], md_[1]);
      const ad_ = aa.find((a) => a[1] <= t && t < a[2]) || aa[8];
      const jh = ((Math.floor(siderealAt('Ju', t) / 30) - ms + 12) % 12) + 1;
      const sh = ((Math.floor(siderealAt('Sa', t) / 30) - ms + 12) % 12) + 1;
      const raw =
        50 +
        (GF.Ju.includes(jh) ? 14 : 0) +
        (GF.Sa.includes(sh) ? 10 : 0) +
        (ok7(hse(s[md_[0]])) ? 8 : -6) +
        (ok7(hse(s[ad_[0]])) ? 6 : -3);
      return {
        label: new Date(t).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
        t,
        maha: md_[0],
        antar: ad_[0],
        jupiterHouse: jh,
        saturnHouse: sh,
        score: Math.max(22, Math.min(94, raw)),
      };
    });

    const sortedMonths = [...months].sort((a, b) => b.score - a.score);

    // Draw helper for D1..D60 & Chandra & Transit
    const buildHouses = (v: number | 'm' | 'transit'): { base: number; houses: ChartToken[][]; title: string } => {
      const houses: ChartToken[][] = Array.from({ length: 12 }, () => []);
      if (v === 'transit') {
        G9.forEach((k) => houses[(Math.floor(ts[k] / 30) - as + 12) % 12].push({ k, r: !!transit.retro[k] }));
        houses[0].unshift({ k: 'As' });
        return { base: as, houses, title: `Transit (Gochar) · ${formatDateShort(now, activeBirth.tz)}` };
      }
      if (v === 'm') {
        G9.forEach((k) => houses[(sgOf(k) - ms + 12) % 12].push({ k, r: !!rt[k] }));
        houses[(as - ms + 12) % 12].unshift({ k: 'As' });
        return { base: ms, houses, title: 'Chandra Kundli (Moon Chart)' };
      }
      const base = getVargaSign(v, s.As);
      G9.forEach((k) => houses[(getVargaSign(v, s[k]) - base + 12) % 12].push({ k, r: !!rt[k] }));
      houses[0].unshift({ k: 'As' });
      if (v === 1) {
        houses[(Math.floor(gk / 30) - as + 12) % 12].push({ k: 'Gk', t: true });
        houses[(Math.floor(md / 30) - as + 12) % 12].push({ k: 'Md', t: true });
      }
      return { base, houses, title: VG.find((x) => x[0] === v)?.[1] || `D${v}` };
    };

    const selectedHouseInfo = (hNum: number) => {
      const signIdx = (as + hNum - 1) % 12;
      const lord = SGL[signIdx];
      const occupants = G9.filter((k) => hse(s[k]) === hNum);
      return { house: hNum, signIdx, lord, occupants, theme: HT[hNum - 1] };
    };

    return {
      as,
      ms,
      nm,
      tithi,
      yoga,
      karana,
      weekday: WD[up.wd],
      nightBirth: up.night,
      upagrahas,
      arudha,
      mahadashas,
      currentMaha,
      antardashas,
      currentAntar,
      karakas,
      karakaLabels,
      yogas,
      strengths,
      areas,
      sadeSati,
      transitRows,
      favorableCount: transitRows.filter((r) => r.favorable).length,
      ingresses,
      months,
      bestMonths: sortedMonths.slice(0, 3).sort((a, b) => a.t - b.t),
      carefulMonths: sortedMonths.slice(-2).sort((a, b) => a.t - b.t),
      buildHouses,
      selectedHouseInfo,
      birthDateObj,
    };
  }, [chart, activeBirth, utcMs]);

  const focusMeta = useMemo(() => {
    if (!report) return null;
    const byId: Record<FocusKey, { label: string; insight: string; recTab: TabKey; vargas: string }> = {
      all: {
        label: 'Complete Life Overview',
        insight: `Your ${SG[report.as]} Lagna chart has ${report.yogas.length} notable yoga signature${report.yogas.length === 1 ? '' : 's'} active under ${PN[report.currentMaha[0]]} Mahadasha.`,
        recTab: 'predictions',
        vargas: 'D1, D9, D10 & 12-Month Timing',
      },
      career: {
        label: 'Career & Money',
        insight: `Your 10th & 11th house patterns are activated by ${PN[report.currentMaha[0]]}–${PN[report.currentAntar[0]]}. Unlock D10 Dasamsha, D2 Hora wealth chart & peak career months.`,
        recTab: 'charts',
        vargas: 'D10 Dasamsha + D2 Hora',
      },
      love: {
        label: 'Marriage & Love',
        insight: `${report.yogas.some((y) => y.title.includes('Mangal')) ? 'Mangal placement detected—check cancellations calmly.' : 'No primary Mangal Dosha flagged.'} Unlock D9 Navamsha & Darakaraka spouse indicators.`,
        recTab: 'planets',
        vargas: 'D9 Navamsha + Darakaraka',
      },
      health: {
        label: 'Health & Peace',
        insight: `${report.sadeSati.split(':')[0]}. Unlock Gulika/Mandi micro-points, vitality score & practical Dasha remedies.`,
        recTab: 'remedies',
        vargas: 'Shani Watch + Remedies',
      },
      timing: {
        label: 'Life Timing',
        insight: `Your running ${PN[report.currentAntar[0]]} Antardasha shifts soon. Unlock exact Pratyantardasha switch dates & your 12-month cosmic wave.`,
        recTab: 'year',
        vargas: 'Pratyantardasha + 12-Month Wave',
      },
    };
    return byId[focusArea];
  }, [report, focusArea]);

  const handleUnlock = (plan: 'kundli' | 'year' | 'bundle') => {
    const clean = unlockUtrInput.replace(/\D/g, '');
    if (clean.length !== 12) {
      setUnlockError(`Enter all 12 digits of your UTR reference (${clean.length}/12 entered).`);
      return;
    }
    setUnlockError('');
    const newOrderId = generateOrderId();
    const amt = plan === 'bundle' ? CFG.bundlePrice : plan === 'year' ? CFG.yearPrice : CFG.chartPrice;
    const title =
      plan === 'bundle'
        ? 'Full Kundli + Year Ahead Bundle'
        : plan === 'year'
          ? 'Year Ahead 12-Month Forecast'
          : 'Full Vedic Kundli Report';

    if (activeBirth) {
      const chartId = makeChartId(activeBirth.dob, activeBirth.tob, activeBirth.pob);
      const existing = getUnlockForChart(chartId);
      const nextKundli = Boolean(existing?.kundli || plan === 'kundli' || plan === 'bundle');
      const nextYear = Boolean(existing?.year || plan === 'year' || plan === 'bundle');
      saveUnlockForChart({
        chartId,
        name: activeBirth.name,
        dob: activeBirth.dob,
        tob: activeBirth.tob,
        pob: activeBirth.pob,
        kundli: nextKundli,
        year: nextYear,
        utrKundli: plan === 'kundli' || plan === 'bundle' ? clean : existing?.utrKundli,
        utrYear: plan === 'year' || plan === 'bundle' ? clean : existing?.utrYear,
        orderId: newOrderId,
        updatedAt: Date.now(),
      });
      const rec: OrderRecord = {
        orderId: newOrderId,
        createdAt: Date.now(),
        kind: plan,
        title,
        amount: amt,
        name: activeBirth.name || 'Guest',
        email: '',
        dob: activeBirth.dob,
        tob: activeBirth.tob,
        pob: activeBirth.pob,
        question: focusMeta?.label,
        utr: clean,
        status: 'Instant Unlock Complete',
      };
      saveOrder(rec);
    }

    if (plan === 'kundli' || plan === 'bundle') {
      setUnlockedKundli(true);
      setUtrKundli(clean);
    }
    if (plan === 'year' || plan === 'bundle') {
      setUnlockedYear(true);
      setUtrYear(clean);
    }
    setActiveOrderId(newOrderId);
    setUnlockUtrInput('');
  };

  const triggerCheckoutModal = (plan: 'kundli' | 'year' | 'bundle') => {
    setUnlockPlan(plan);
    if (!activeBirth) return;
    if (onOpenCheckout) {
      const amt = plan === 'bundle' ? CFG.bundlePrice : plan === 'year' ? CFG.yearPrice : CFG.chartPrice;
      const title =
        plan === 'bundle'
          ? 'Full Kundli + Year Ahead Bundle'
          : plan === 'year'
            ? 'Year Ahead 12-Month Forecast'
            : 'Full Vedic Kundli Report';
      onOpenCheckout({
        kind: plan,
        title,
        amount: amt,
        allowBundleBump: true,
        name: activeBirth.name,
        dob: activeBirth.dob,
        tob: activeBirth.tob,
        pob: activeBirth.pob,
        focusLabel: focusMeta?.label,
      });
    } else {
      setShowInlineFallback(true);
    }
  };

  const renderUnlockGate = (defaultPlan: 'kundli' | 'year' | 'bundle') => {
    const activePlan = unlockPlan || defaultPlan;
    const amt = activePlan === 'bundle' ? CFG.bundlePrice : activePlan === 'year' ? CFG.yearPrice : CFG.chartPrice;
    const label =
      activePlan === 'bundle'
        ? 'Full Kundli + Year Ahead Bundle'
        : activePlan === 'year'
          ? 'Year Ahead Forecast'
          : 'Full Kundli Report';

    return (
      <div className="no-print mt-6 rounded-xl border border-[var(--c-line)] bg-gradient-to-b from-[var(--c-surface)] via-[var(--c-surface-soft)] to-[var(--c-elevated)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium tracking-[0.18em] text-[var(--c-gold)]">
              Instant Permanent Unlock · {activeBirth?.name || 'Your Chart'}
            </p>
            <h4 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-[var(--c-ink)]">
              {focusArea !== 'all' && focusMeta
                ? `Unlock your ${focusMeta.label} blueprint`
                : 'Unlock your complete Vedic analysis'}
            </h4>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--c-emerald)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Saved permanently on this device
          </div>
        </div>

        {/* Itemized Value Comparison Anchor */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            {
              id: 'kundli' as const,
              title: 'Full Kundli',
              price: CFG.chartPrice,
              sub: '16 charts, Dasha, Yogas, Transit & Remedies',
            },
            {
              id: 'bundle' as const,
              title: 'Complete Bundle',
              price: CFG.bundlePrice,
              orig: CFG.chartPrice + CFG.yearPrice,
              sub: 'Full Kundli + 12-Month Wave · Save ₹50',
              best: true,
            },
            {
              id: 'year' as const,
              title: 'Year Ahead',
              price: CFG.yearPrice,
              sub: 'Month-by-month wave & peak timing windows',
            },
          ].map((p) => {
            const selected = activePlan === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setUnlockPlan(p.id);
                  setUnlockError('');
                }}
                className={`text-left rounded-lg border p-3.5 transition-all duration-150 ${
                  selected
                    ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                    : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--c-ink)]">{p.title}</span>
                  {p.best && <span className="text-[10px] font-semibold tracking-wider text-[var(--c-gold)]">MOST CHOSEN</span>}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono-tabular text-xl font-semibold text-[var(--c-gold)]">
                    {formatINR(p.price)}
                  </span>
                  {p.orig && (
                    <span className="font-mono-tabular text-xs text-[var(--c-muted)] line-through">
                      {formatINR(p.orig)}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-snug text-[var(--c-muted)]">{p.sub}</p>
              </button>
            );
          })}
        </div>

        {/* Clean High-Trust Checkout CTA Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--c-line)] pt-5">
          <div className="text-xs text-[var(--c-muted)] space-y-0.5">
            <div className="text-[var(--c-ink)] font-medium">
              Includes printable PDF + Order ID receipt + lifetime browser access
            </div>
            <div className="text-[11px] text-[var(--c-muted)]">
              Direct PNB UPI ({CFG.upi}) · Support: {CFG.email}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => triggerCheckoutModal(activePlan)}
              className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-6 py-3 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5 whitespace-nowrap"
            >
              Checkout · {formatINR(amt)}
            </button>
            <button
              type="button"
              onClick={() => setShowInlineFallback((v) => !v)}
              className="text-xs text-[var(--c-body)] underline underline-offset-4 hover:text-[var(--c-gold)]"
            >
              {showInlineFallback ? 'Hide inline QR' : 'Pay inline here'}
            </button>
          </div>
        </div>

        {/* Optional Inline QR Fallback */}
        {showInlineFallback && (
          <div className="mt-6 grid gap-6 border-t border-[var(--c-line)] pt-6 md:grid-cols-[auto_1fr] items-center">
            <div className="flex justify-center">
              <UpiQrCode amount={amt} note={`Vedastro ${label}`} size={160} />
            </div>
            <div className="space-y-3">
              <a
                href={buildUpiUri(amt, `Vedastro ${label}`)}
                className="inline-flex w-full items-center justify-center rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-3 text-sm font-semibold text-[var(--c-on-gold)]"
              >
                Open UPI App · {formatINR(amt)}
              </a>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={unlockUtrInput}
                  onChange={(e) => setUnlockUtrInput(e.target.value)}
                  placeholder="12-digit UTR after paying"
                  className="flex-1 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleUnlock(activePlan)}
                  className="rounded-lg border border-[var(--c-gold)] bg-[var(--c-ruby)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:brightness-110 whitespace-nowrap shrink-0"
                >
                  Unlock Now
                </button>
              </div>
              {unlockError && <p className="text-xs font-medium text-[var(--c-danger)]">{unlockError}</p>}
            </div>
          </div>
        )}
      </div>
    );
  };

  const tabs: Array<{ id: TabKey; label: string; locked: boolean }> = [
    { id: 'overview', label: 'Overview', locked: false },
    { id: 'master', label: 'Master Engine', locked: false },
    { id: 'predictions', label: 'Predictions', locked: !unlockedKundli },
    { id: 'charts', label: '16 Charts', locked: !unlockedKundli },
    { id: 'planets', label: 'Planets', locked: !unlockedKundli },
    { id: 'dasha', label: 'Dasha', locked: !unlockedKundli },
    { id: 'transit', label: 'Transit', locked: !unlockedKundli },
    { id: 'remedies', label: 'Remedies', locked: !unlockedKundli },
    { id: 'year', label: 'Year Ahead', locked: !unlockedYear },
  ];

  const isCurrentTabLocked =
    (activeTab === 'year' && !unlockedYear) ||
    (!['overview', 'master', 'year'].includes(activeTab) && !unlockedKundli);

  const d1Data = report?.buildHouses(1);
  const vargaData = report?.buildHouses(selectedVarga);
  const transitData = report?.buildHouses('transit');
  const activeHouseDetail = report && selectedHouse ? report.selectedHouseInfo(selectedHouse) : null;

  const paidSummaryAmount =
    unlockedKundli && unlockedYear && utrKundli === utrYear
      ? CFG.bundlePrice
      : unlockedYear && !unlockedKundli
        ? CFG.yearPrice
        : CFG.chartPrice;

  const paidUtrDisplay = utrKundli || utrYear;

  return (
    <section id="kundli-section" className="relative border-t border-[var(--c-line)] py-14 md:py-24 overflow-x-clip">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-8">
        <div className="no-print flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Janma Kundli Engine</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Your complete Vedic Kundli
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--c-muted)]">
              Generate your Lagna chart, running Vimshottari Dasha, and core profile free. Unlock all 16 divisional
              charts, Gulika &amp; Mandi, live transits, remedies, and your 12-month forecast anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={loadSampleChart}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-[var(--c-line)] px-4 py-2 text-xs font-medium text-[var(--c-gold)] transition-colors hover:border-[var(--c-gold)] hover:bg-[var(--c-gold-soft)] whitespace-nowrap shrink-0 md:self-auto"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Try Sample Chart
          </button>
        </div>

        {/* Saved Recent Charts (horizontal swipe strip on mobile) */}
        {savedCharts.length > 0 && (
          <div className="no-print mt-5 flex items-center gap-3 overflow-x-auto no-scrollbar border-b border-[var(--c-line)] pb-3 text-xs">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[var(--c-muted)] whitespace-nowrap">
              <Bookmark className="h-3.5 w-3.5 text-[var(--c-gold)]" />
              Saved:
            </span>
            {savedCharts.map((item) => (
              <div key={item.id} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--c-line)] bg-[var(--c-surface)] px-3 py-1">
                <button
                  type="button"
                  onClick={() => {
                    setName(item.name);
                    setDob(item.dob);
                    setTob(item.tob);
                    setPob(item.pob);
                    generateFromData(item);
                  }}
                  className="text-[var(--c-gold)] hover:underline whitespace-nowrap font-medium"
                >
                  {item.name || item.dob} · {item.lagna}
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${item.name || item.dob}`}
                  onClick={() => persistSaved(savedCharts.filter((x) => x.id !== item.id))}
                  className="text-[var(--c-muted)] hover:text-[var(--c-danger)]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 grid items-start gap-6 lg:mt-8 lg:gap-8 lg:grid-cols-[340px_1fr]">
          {/* Mobile Compact Summary Bar once chart exists (saves full phone screen!) */}
          {activeBirth && report && !mobileFormOpen && (
            <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] px-4 py-3 text-xs lg:hidden">
              <div className="min-w-0">
                <div className="truncate font-semibold text-[var(--c-ink)]">{activeBirth.name || 'My Kundli'}</div>
                <div className="truncate font-mono-tabular text-[11px] text-[var(--c-muted)]">
                  {activeBirth.dob} · {activeBirth.tob} · {activeBirth.pob}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileFormOpen(true)}
                className="shrink-0 rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-gold-soft)] px-3 py-1.5 font-semibold text-[var(--c-gold)] whitespace-nowrap"
              >
                Edit
              </button>
            </div>
          )}

          {/* Input Form (always visible on desktop; collapsible on mobile after generation) */}
          <form
            onSubmit={handleSubmit}
            className={`no-print min-w-0 max-w-full rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 sm:p-6 shadow-[var(--c-shadow)] ${
              activeBirth && report && !mobileFormOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-medium text-[var(--c-ink)]">Enter Birth Details</h3>
              {activeBirth && report && (
                <button
                  type="button"
                  onClick={() => setMobileFormOpen(false)}
                  className="rounded-md px-2 py-1 text-xs font-medium text-[var(--c-muted)] lg:hidden"
                >
                  Hide
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--c-muted)]">Calculated locally in your browser · Syncs across all tools.</p>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="k-name" className="block text-xs font-medium text-[var(--c-body)]">
                  Name (optional)
                </label>
                <input
                  id="k-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="k-dob" className="block text-xs font-medium text-[var(--c-body)]">
                    Date of birth
                  </label>
                  <input
                    id="k-dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="k-tob" className="block text-xs font-medium text-[var(--c-body)]">
                    Time of birth
                  </label>
                  <input
                    id="k-tob"
                    type="time"
                    value={tob}
                    onChange={(e) => setTob(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="k-pob" className="block text-xs font-medium text-[var(--c-body)]">
                  City of birth
                </label>
                <input
                  id="k-pob"
                  type="text"
                  list="vedastro-cities"
                  value={pob}
                  onChange={(e) => setPob(e.target.value)}
                  placeholder="Start typing city (e.g. Jaipur, Mumbai)"
                  required
                  autoComplete="off"
                  className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
                />
                {/* 1-tap city chips for effortless mobile input */}
                <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {['New Delhi, Delhi', 'Mumbai, Maharashtra', 'Jaipur, Rajasthan', 'Bengaluru, Karnataka', 'Kolkata, West Bengal', 'Hyderabad, Telangana'].map((city) => {
                    const short = city.split(',')[0];
                    const active = pob.toLowerCase().startsWith(short.toLowerCase());
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setPob(city)}
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                            : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                        }`}
                      >
                        {short}
                      </button>
                    );
                  })}
                </div>
                <datalist id="vedastro-cities">
                  {CITIES.map((c) => (
                    <option key={`${c.n}-${c.s}`} value={`${c.n}, ${c.s}`} />
                  ))}
                </datalist>
              </div>

              {showFallback && (
                <div>
                  <label htmlFor="k-country" className="block text-xs font-medium text-[var(--c-body)]">
                    Country (used if exact city isn&apos;t matched)
                  </label>
                  <select
                    id="k-country"
                    value={fallbackCountry}
                    onChange={(e) => setFallbackCountry(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  >
                    {Object.entries(FALLBACK_COUNTRIES).map(([code, info]) => (
                      <option key={code} value={code}>
                        {info.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {error && <p className="text-xs font-medium text-[var(--c-danger)]">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-3 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
              >
                {loading ? 'Resolving Coordinates…' : 'Generate My Kundli'}
              </button>
            </div>

            <div className="mt-6 border-t border-[var(--c-line)] pt-4 text-xs leading-relaxed text-[var(--c-muted)]">
              Includes Lahiri ayanamsa · Whole-sign houses · Fixed true-sunrise Gulika &amp; Mandi · North &amp; South Indian styles.
            </div>
          </form>

          {/* Report Output Canvas (min-w-0 prevents wide swipe strips/tables from blowing out grid on mobile) */}
          <div
            id="kundli-print-area"
            className={`min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-4 sm:p-7 shadow-[var(--c-shadow)] ${
              !report || !activeBirth ? 'hidden lg:block lg:min-h-[420px]' : 'block'
            }`}
          >
            {!report || !activeBirth ? (
              <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center px-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--c-line)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]">
                  <span className="font-display text-3xl">ॐ</span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-medium text-[var(--c-ink)]">
                  Your Janma Kundli appears here
                </h3>
                <p className="mt-2 max-w-[44ch] text-sm text-[var(--c-muted)]">
                  Enter your birth details on the left—or tap &ldquo;Try Sample Chart&rdquo; to explore the complete interactive experience right away.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-[var(--c-muted)]">
                  <span>Lagna &amp; Moon Profile</span>
                  <span>·</span>
                  <span>16 Divisional Charts</span>
                  <span>·</span>
                  <span>Vimshottari &amp; Pratyantardasha</span>
                  <span>·</span>
                  <span>Live Gochar Transits</span>
                </div>
              </div>
            ) : (
              <div className="min-w-0">
                {/* Report Header */}
                <div className="border-b border-[var(--c-line)] pb-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-medium tracking-[0.22em] text-[var(--c-gold)]">
                        Janma Kundli Report · Vedastro
                      </p>
                      <h3 className="mt-1 font-display text-3xl font-medium text-[var(--c-ink)] print-dark-text">
                        {activeBirth.name || 'Personal Birth Chart'}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--c-muted)] print-dark-text">
                        {activeBirth.dob} · {activeBirth.tob} · {activeBirth.pob}
                      </p>
                    </div>
                    <div className="no-print flex items-center gap-2">
                      {/* North vs South chart switcher */}
                      <div className="flex rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setChartStyle('north')}
                          className={`rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                            chartStyle === 'north' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                          }`}
                        >
                          North
                        </button>
                        <button
                          type="button"
                          onClick={() => setChartStyle('south')}
                          className={`rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                            chartStyle === 'south' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                          }`}
                        >
                          South
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShareOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--c-gold)] hover:border-[var(--c-gold)] whitespace-nowrap"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Share
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] px-3 py-1.5 text-xs text-[var(--c-gold)] hover:border-[var(--c-gold)] whitespace-nowrap"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        PDF
                      </button>
                    </div>
                  </div>

                  {/* Clean Metadata Summary Row (zero-pill discipline) */}
                  <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--c-line)] pt-4 sm:grid-cols-4">
                    <div>
                      <div className="text-[11px] text-[var(--c-muted)]">Lagna (Ascendant)</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--c-ink)] print-dark-text">
                        <ZodiacIcon index={report.as} size={15} className="text-[var(--c-gold)]" />
                        {SG[report.as]} ({SS[report.as]})
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--c-muted)]">Moon Sign (Rashi)</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--c-ink)] print-dark-text">
                        <ZodiacIcon index={report.ms} size={15} className="text-[var(--c-gold)]" />
                        {SG[report.ms]} ({SS[report.ms]})
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--c-muted)]">Janma Nakshatra</div>
                      <div className="mt-0.5 text-sm font-semibold text-[var(--c-ink)] print-dark-text">
                        {report.nm.name} · Pada {report.nm.pada}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--c-muted)]">Running Dasha</div>
                      <div className="mt-0.5 text-sm font-semibold text-[var(--c-gold)] print-accent-text">
                        {PN[report.currentMaha[0]]}–{PN[report.currentAntar[0]]}
                      </div>
                    </div>
                  </div>

                  {activeBirth.approx && (
                    <p className="mt-3 text-xs text-[var(--c-amber)]">
                      Exact city was not matched, so a central country coordinate was used. Lagna may shift—email{' '}
                      <a href={`mailto:${CFG.email}`} className="underline">{CFG.email}</a> for exact coordinates.
                    </p>
                  )}

                  {/* Inline Mobile Unlock Strip (replaces bottom floating bar on phones to keep chart unobstructed) */}
                  {(!unlockedKundli || !unlockedYear) && (
                    <div className="no-print mt-4 flex items-center justify-between gap-2.5 rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-3.5 py-2.5 text-[11px] lg:hidden">
                      <span className="truncate text-[var(--c-body)]">
                        <strong className="font-semibold text-[var(--c-ink)]">{SG[report.as]} Lagna</strong>
                        <span className="mx-1.5 text-[var(--c-gold)]/70">·</span>
                        {!unlockedKundli && !unlockedYear
                          ? `${report.yogas.length} ${report.yogas.length === 1 ? 'yoga' : 'yogas'} + 12-mo wave`
                          : 'Year Ahead locked'}
                      </span>
                      <button
                        type="button"
                        onClick={() => triggerCheckoutModal(!unlockedKundli && !unlockedYear ? 'bundle' : !unlockedYear ? 'year' : 'kundli')}
                        className="shrink-0 rounded-full bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-3 py-1.5 text-[11px] font-semibold text-[var(--c-on-gold)] whitespace-nowrap"
                      >
                        Unlock {!unlockedKundli && !unlockedYear ? formatINR(CFG.bundlePrice) : formatINR(!unlockedYear ? CFG.yearPrice : CFG.chartPrice)}
                      </button>
                    </div>
                  )}

                  {/* Personalized Life Question Focus Selector (horizontal swipe on mobile) */}
                  {focusMeta && (
                    <div className="no-print mt-4 border-t border-[var(--c-line)] pt-4">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-[11px]">
                        <span className="mr-1 shrink-0 text-[var(--c-muted)] whitespace-nowrap">Focus:</span>
                        {FOCUS_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setFocusArea(opt.id);
                              if (opt.id === 'timing') setUnlockPlan('year');
                              else setUnlockPlan('bundle');
                            }}
                            className={`shrink-0 rounded-md border px-2.5 py-1 transition-colors whitespace-nowrap ${
                              focusArea === opt.id
                                ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)] font-medium'
                                : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="mt-2 text-xs text-[var(--c-body)] leading-relaxed">
                        <span className="text-[var(--c-gold)] font-medium">{focusMeta.vargas}:</span> {focusMeta.insight}
                      </p>
                    </div>
                  )}
                </div>

                {/* Unlocked Confirmation Banner (with receipt download + email verification!) */}
                {(unlockedKundli || unlockedYear) && (() => {
                  const paidProduct =
                    unlockedKundli && unlockedYear
                      ? 'Full Kundli + Year Ahead Bundle'
                      : unlockedYear
                        ? 'Year Ahead Forecast'
                        : 'Full Kundli Report';
                  const orderCode = activeOrderId || 'SAVED-REPORT';
                  const verifySubj = `Order ${orderCode}: ${paidProduct} (${formatINR(paidSummaryAmount)})`;
                  const verifyBody = `Namaste Vedastro,\n\nI paid ${formatINR(paidSummaryAmount)} via UPI (${CFG.upi}) for my ${paidProduct}.\n\nOrder ID: ${orderCode}\nUTR: ${paidUtrDisplay}\nName: ${activeBirth.name || '-'}\nBirth Details: ${activeBirth.dob} ${activeBirth.tob}, ${activeBirth.pob}\n\nThank you.`;
                  return (
                    <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] px-4 py-2.5 text-xs text-[var(--c-emerald)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5" />
                        {paidProduct} unlocked &amp; saved
                        {activeOrderId && (
                          <span className="ml-1 font-mono-tabular text-[11px] text-[var(--c-gold)]">({activeOrderId})</span>
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          href={buildMailtoLink(verifySubj, verifyBody)}
                          className="font-semibold text-[var(--c-gold)] underline underline-offset-2"
                        >
                          Verify by Email
                        </a>
                        <a
                          href={buildGmailComposeLink(verifySubj, verifyBody)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--c-body)] hover:text-[var(--c-ink)]"
                        >
                          Open Gmail
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            downloadReceiptFile(
                              {
                                orderId: orderCode,
                                createdAt: Date.now(),
                                kind: unlockedKundli && unlockedYear ? 'bundle' : unlockedYear ? 'year' : 'kundli',
                                title: paidProduct,
                                amount: paidSummaryAmount,
                                name: activeBirth.name || 'Guest',
                                email: '',
                                dob: activeBirth.dob,
                                tob: activeBirth.tob,
                                pob: activeBirth.pob,
                                utr: paidUtrDisplay,
                                status: 'Instant Unlock Complete',
                              },
                              CFG.upi,
                              CFG.email
                            )
                          }
                          className="inline-flex items-center gap-1 text-[var(--c-body)] hover:text-[var(--c-ink)]"
                        >
                          <Download className="h-3 w-3" />
                          Receipt
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Navigation Tabs (clean scrollbar-free swipe strip on mobile) */}
                <div
                  role="tablist"
                  className="no-print mt-5 flex gap-1 overflow-x-auto no-scrollbar border-b border-[var(--c-line)] pb-2"
                >
                  {tabs.map((t) => {
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => {
                          setActiveTab(t.id);
                          if (t.id === 'year' && !unlockedYear) setUnlockPlan('year');
                          else if (t.locked) setUnlockPlan('bundle');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]'
                            : 'text-[var(--c-muted)] hover:bg-[var(--c-gold-soft)] hover:text-[var(--c-ink)]'
                        }`}
                      >
                        {t.locked && <Lock className="h-3 w-3 opacity-80" />}
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="mt-6"
                  >
                    {/* OVERVIEW (Free Complete Lagna View + Interactive House Click!) */}
                    {activeTab === 'overview' && d1Data && (
                      <div className="min-w-0 space-y-6">
                        <div className="grid min-w-0 gap-6 xl:grid-cols-[1.05fr_0.95fr] items-start">
                          <div className="w-full min-w-0">
                            <KundliChartSvg
                              houses={d1Data.houses}
                              baseSign={d1Data.base}
                              styleMode={chartStyle}
                              label="D1 Lagna Kundli"
                              selectedHouse={selectedHouse}
                              onSelectHouse={setSelectedHouse}
                            />
                            <p className="mt-2.5 text-center text-[11px] text-[var(--c-muted)]">
                              Tap any house to inspect sign, ruling lord &amp; occupants · Gk/Md mark Gulika &amp; Mandi
                            </p>
                          </div>

                          <div className="min-w-0 space-y-5">
                            {activeHouseDetail && (
                              <div className="rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-elevated)] p-4">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--c-gold)]">
                                    House {activeHouseDetail.house} · {SG[activeHouseDetail.signIdx]} ({SS[activeHouseDetail.signIdx]})
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSendToBooking({
                                        name: activeBirth.name,
                                        dob: activeBirth.dob,
                                        tob: activeBirth.tob,
                                        pob: activeBirth.pob,
                                        summary: `Question about House ${activeHouseDetail.house} (${SG[activeHouseDetail.signIdx]} — ${activeHouseDetail.theme}), ruled by ${PN[activeHouseDetail.lord]}.`,
                                      })
                                    }
                                    className="no-print shrink-0 text-[10.5px] font-semibold text-[var(--c-gold)] underline underline-offset-2 whitespace-nowrap"
                                  >
                                    Ask →
                                  </button>
                                </div>
                                <p className="mt-1.5 text-sm font-medium text-[var(--c-ink)]">
                                  Governs {activeHouseDetail.theme}
                                </p>
                                <p className="mt-1.5 text-xs text-[var(--c-muted)]">
                                  Ruled by <span className="text-[var(--c-ink)] font-medium">{PN[activeHouseDetail.lord]}</span>.{' '}
                                  {activeHouseDetail.occupants.length > 0
                                    ? `Occupied by ${activeHouseDetail.occupants.map((k) => PN[k]).join(', ')}.`
                                    : 'No primary planet sits here; its results follow its ruling lord.'}
                                </p>
                              </div>
                            )}

                            {/* Live 9-Planet Elemental Balance & Ascendant Cusp Margin */}
                            {chart && (() => {
                              const counts = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
                              (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const).forEach((k) => {
                                const elIdx = Math.floor(chart.sid[k] / 30) % 4;
                                if (elIdx === 0) counts.Fire += 1;
                                else if (elIdx === 1) counts.Earth += 1;
                                else if (elIdx === 2) counts.Air += 1;
                                else counts.Water += 1;
                              });
                              const ascDeg = chart.sid.As % 30;
                              const cuspWarn = ascDeg < 3 || ascDeg > 27;
                              return (
                                <div className="space-y-3 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-semibold text-[var(--c-gold)] uppercase tracking-[0.12em]">
                                      Chart Element Balance
                                    </span>
                                    <span className="font-mono-tabular text-[var(--c-muted)]">
                                      Lagna {ascDeg.toFixed(1)}°
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                                    {[
                                      { name: 'Fire', val: counts.Fire, bar: '#D2452F' },
                                      { name: 'Earth', val: counts.Earth, bar: '#4FB286' },
                                      { name: 'Air', val: counts.Air, bar: '#C99738' },
                                      { name: 'Water', val: counts.Water, bar: '#4A6FA5' },
                                    ].map((el) => (
                                      <div key={el.name} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] px-2 py-2">
                                        <div className="font-mono-tabular text-sm font-semibold text-[var(--c-ink)]">
                                          {Math.round((el.val / 9) * 100)}%
                                        </div>
                                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                                          <div
                                            className="h-full rounded-full"
                                            style={{ width: `${Math.round((el.val / 9) * 100)}%`, backgroundColor: el.bar }}
                                          />
                                        </div>
                                        <div className="mt-1 text-[10px] text-[var(--c-muted)]">{el.name}</div>
                                      </div>
                                    ))}
                                  </div>
                                  {cuspWarn && (
                                    <p className="text-[11px] leading-snug text-[var(--c-amber)]">
                                      Your Lagna sits near a sign boundary ({ascDeg.toFixed(1)}°). Even a 5–10 minute difference in birth time could shift your rising sign — ask for a quick rectification check if unsure.
                                    </p>
                                  )}
                                </div>
                              );
                            })()}

                            <div>
                              <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">Core Nature</h4>
                              <p className="mt-1.5 text-sm leading-relaxed text-[var(--c-body)]">
                                <strong className="text-[var(--c-ink)]">{SG[report.as]} Lagna.</strong> {LT[report.as]}
                              </p>
                              <p className="mt-2 text-sm leading-relaxed text-[var(--c-body)]">
                                <strong className="text-[var(--c-ink)]">{report.nm.name} Moon.</strong> {NT[report.nm.index]}.
                              </p>
                            </div>

                            <div className="border-t border-[var(--c-line)] pt-4">
                              <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">Active Period Now</h4>
                              <p className="mt-1.5 text-sm leading-relaxed text-[var(--c-body)]">
                                You are running{' '}
                                <strong className="text-[var(--c-ink)]">{PN[report.currentMaha[0]]} Mahadasha</strong> (until{' '}
                                {formatDateShort(report.currentMaha[2], activeBirth.tz)}) and{' '}
                                <strong className="text-[var(--c-ink)]">{PN[report.currentAntar[0]]} Antardasha</strong> (until{' '}
                                {formatDateShort(report.currentAntar[2], activeBirth.tz)}). Themes of{' '}
                                {DT[report.currentMaha[0]]} dominate your decisions right now.
                              </p>
                            </div>

                            <div className="border-t border-[var(--c-line)] pt-4 text-xs text-[var(--c-muted)]">
                              <span>Tithi: <strong className="text-[var(--c-ink)]">{report.tithi}</strong></span>
                              <span className="mx-2">·</span>
                              <span>Yoga: <strong className="text-[var(--c-ink)]">{report.yoga}</strong></span>
                              <span className="mx-2">·</span>
                              <span>Karana: <strong className="text-[var(--c-ink)]">{report.karana}</strong></span>
                              <span className="mx-2">·</span>
                              <span>Day: <strong className="text-[var(--c-ink)]">{report.weekday}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* Free teaser: top Yoga + strengths peek */}
                        <div className="border-t border-[var(--c-line)] pt-5">
                          <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">
                            Key Yogas Flagged ({report.yogas.length})
                          </h4>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            {report.yogas.slice(0, unlockedKundli ? report.yogas.length : 2).map((y) => (
                              <div key={y.title} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                                <div className="text-sm font-semibold text-[var(--c-ink)]">
                                  {y.title}
                                  <span className={`ml-2 text-[11px] font-normal ${y.type === 'yoga' ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]'}`}>
                                    {y.type === 'yoga' ? 'Supportive' : 'Review'}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--c-muted)]">{y.desc}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Direct Discovery Bridge to Master Predictive Engine */}
                        <button
                          type="button"
                          onClick={() => setActiveTab('master')}
                          className="no-print flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-4 py-3.5 text-left transition-colors hover:border-[var(--c-gold)]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--c-gold)]">
                              <Sparkles className="h-3.5 w-3.5 shrink-0" />
                              Open Master Predictive Engine (Free)
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--c-body)]">
                              0–90 Life Timeline · 5-Yr Event Timing · ±30m Rectifier · 337 SAV &amp; Shadbala · Varshaphal · KP &amp; Jaimini
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--c-gold)]" />
                        </button>

                        {!unlockedKundli && renderUnlockGate('bundle')}
                      </div>
                    )}

                    {/* MASTER PREDICTIVE ENGINE (Free: Timeline, Event Timing, Rectifier, SAV, Shadbala, Varshaphal, KP, Chara, Yogini) */}
                    {activeTab === 'master' && chart && activeBirth && (
                      <MasterPredictiveSuite
                        chart={chart}
                        birthUtcMs={utcMs}
                        lat={activeBirth.lat}
                        lon={activeBirth.lon}
                        tz={activeBirth.tz}
                        isDayBirth={!report.nightBirth}
                        mahadashas={report.mahadashas}
                        antardashas={report.antardashas}
                        chartStyle={chartStyle}
                        onAskAstrologer={(summary) =>
                          onSendToBooking({
                            name: activeBirth.name,
                            dob: activeBirth.dob,
                            tob: activeBirth.tob,
                            pob: activeBirth.pob,
                            summary,
                          })
                        }
                      />
                    )}

                    {/* Real Computed Open-Loop Teaser for Locked Tabs */}
                    {isCurrentTabLocked && activeTab !== 'overview' && activeTab !== 'master' && (() => {
                      const sortedAreas = [...report.areas].sort((a, b) => b.score - a.score);
                      const peakArea = sortedAreas[0];
                      const lowArea = sortedAreas[sortedAreas.length - 1];
                      const strongCount = report.strengths.filter(
                        (s) => s.states.includes('Ex') || s.states.includes('Own')
                      ).length;
                      const atmakaraka = report.karakas[0];
                      const darakaraka = report.karakas[6];
                      const nextAntarIdx = report.antardashas.indexOf(report.currentAntar);
                      const nextAntar =
                        nextAntarIdx >= 0 && nextAntarIdx < report.antardashas.length - 1
                          ? report.antardashas[nextAntarIdx + 1]
                          : null;
                      const nextIngressItem = report.ingresses[0];
                      const nextIngDays = nextIngressItem
                        ? Math.max(1, Math.round((nextIngressItem.at - Date.now()) / 864e5))
                        : null;
                      const peakMonthCount = report.months.filter((m) => m.score >= 65).length;
                      const careMonthCount = report.months.filter((m) => m.score < 50).length;

                      return (
                        <div className="space-y-4">
                          {activeTab === 'year' ? (
                            <div className="space-y-4">
                              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                                <div className="rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] p-4">
                                  <div className="text-[var(--c-emerald)] font-medium">Peak Action Windows Detected</div>
                                  <div className="mt-1 font-display text-2xl text-[var(--c-ink)]">
                                    {peakMonthCount} High-Momentum Months
                                  </div>
                                  <div className="mt-1 blur-[4px] select-none text-[var(--c-muted)]" aria-hidden="true">
                                    Mar 2027 · Jul 2027 · Oct 2027
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[var(--c-amber)]/35 bg-[var(--c-amber-soft)] p-4">
                                  <div className="text-[var(--c-amber)] font-medium">Caution &amp; Patience Windows</div>
                                  <div className="mt-1 font-display text-2xl text-[var(--c-ink)]">
                                    {careMonthCount} Review Months Ahead
                                  </div>
                                  <div className="mt-1 blur-[4px] select-none text-[var(--c-muted)]" aria-hidden="true">
                                    Jan 2027 · Aug 2027
                                  </div>
                                </div>
                              </div>
                              <CosmicEnergyWave months={report.months} blurred />
                            </div>
                          ) : (
                            <div className="grid gap-3 sm:grid-cols-2 text-xs">
                              <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                                <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--c-gold)]">
                                  {activeTab === 'predictions'
                                    ? 'STRONGEST LIFE PILLAR'
                                    : activeTab === 'planets'
                                      ? 'JAIMINI SOUL SIGNATURE'
                                      : activeTab === 'transit'
                                        ? 'LIVE SKY SUPPORT NOW'
                                        : activeTab === 'dasha'
                                          ? 'CURRENT SHIFT COUNTDOWN'
                                          : activeTab === 'remedies'
                                            ? 'RUNNING DASHA REMEDY'
                                            : 'DIVISIONAL CHARTS READY'}
                                </div>
                                <div className="mt-1.5 font-display text-2xl text-[var(--c-ink)]">
                                  {activeTab === 'predictions'
                                    ? peakArea.label
                                    : activeTab === 'planets'
                                      ? `Atmakaraka: ${PN[atmakaraka]}`
                                      : activeTab === 'transit'
                                        ? `${report.favorableCount} of 9 Planets Supportive`
                                        : activeTab === 'dasha'
                                          ? `${PN[report.currentMaha[0]]}–${PN[report.currentAntar[0]]}`
                                          : activeTab === 'remedies'
                                            ? `${PN[report.currentMaha[0]]} Alignment Plan`
                                            : '16 Vargas + Chandra Chart'}
                                </div>
                                <p className="mt-1.5 blur-[4px] select-none text-[var(--c-muted)]" aria-hidden="true">
                                  Detailed house-by-house activation score, dignity notes, and timing guidance prepared for your chart.
                                </p>
                              </div>

                              <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                                <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--c-amber)]">
                                  {activeTab === 'predictions'
                                    ? 'AREA NEEDING CAREFUL TIMING'
                                    : activeTab === 'planets'
                                      ? 'PARTNERSHIP & DIGNITY'
                                      : activeTab === 'transit'
                                        ? 'SATURN & NEXT MAJOR SHIFT'
                                        : activeTab === 'dasha'
                                          ? 'NEXT ANTARDASHA WINDOW'
                                          : activeTab === 'remedies'
                                            ? 'SUPPORTING ANTAR PLAN'
                                            : 'KEY FOCUS CHARTS'}
                                </div>
                                <div className="mt-1.5 font-display text-2xl text-[var(--c-ink)]">
                                  {activeTab === 'predictions'
                                    ? lowArea.label
                                    : activeTab === 'planets'
                                      ? `Darakaraka: ${PN[darakaraka]} · ${strongCount} Strong`
                                      : activeTab === 'transit'
                                        ? nextIngressItem
                                          ? `${PN[nextIngressItem.planet]} shifts in ${nextIngDays}d`
                                          : report.sadeSati.split(':')[0]
                                        : activeTab === 'dasha'
                                          ? nextAntar
                                            ? `Next: ${PN[report.currentMaha[0]]}–${PN[nextAntar[0]]}`
                                            : `Ends ${formatDateShort(report.currentAntar[2], activeBirth.tz)}`
                                          : activeTab === 'remedies'
                                            ? `${PN[report.currentAntar[0]]} Daily Habit & Charity`
                                            : 'D9 Navamsha · D10 Dasamsha'}
                                </div>
                                <p className="mt-1.5 blur-[4px] select-none text-[var(--c-muted)]" aria-hidden="true">
                                  Specific dates, Gulika/Mandi positions, practical remedies, and sign-change triggers unlock instantly below.
                                </p>
                              </div>
                            </div>
                          )}

                          {renderUnlockGate(activeTab === 'year' ? 'year' : 'bundle')}
                        </div>
                      );
                    })()}

                    {/* PREDICTIONS */}
                    {activeTab === 'predictions' && unlockedKundli && (
                      <div className="space-y-5">
                        <p className="text-xs text-[var(--c-muted)]">
                          Scored from house lords, exaltation/debilitation, benefics, and activation by your running {PN[report.currentMaha[0]]} Mahadasha.
                        </p>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {report.areas.map((a) => (
                            <div key={a.label} className="print-panel rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-sm font-semibold text-[var(--c-ink)]">{a.label}</span>
                                <span className="font-mono-tabular text-xs text-[var(--c-gold)]">{a.status} · {a.score}%</span>
                              </div>
                              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#8A1830] via-[#C99A3E] to-[#F5D78A]"
                                  style={{ width: `${a.score}%` }}
                                />
                              </div>
                              <p className="mt-2.5 text-xs leading-relaxed text-[var(--c-muted)]">{a.note}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 16 DIVISIONAL CHARTS */}
                    {activeTab === 'charts' && unlockedKundli && vargaData && (
                      <div className="space-y-5">
                        <div className="no-print flex flex-wrap gap-1.5">
                          {VG.map(([val, label]) => (
                            <button
                              key={String(val)}
                              type="button"
                              onClick={() => setSelectedVarga(val)}
                              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                selectedVarga === val
                                  ? 'border-[var(--c-gold)] bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]'
                                  : 'border-[var(--c-line)] bg-[var(--c-elevated)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <KundliChartSvg
                          houses={vargaData.houses}
                          baseSign={vargaData.base}
                          styleMode={chartStyle}
                          label={vargaData.title}
                        />
                        <p className="text-center text-xs text-[var(--c-muted)]">
                          {VG.find((x) => x[0] === selectedVarga)?.[2]}
                        </p>
                      </div>
                    )}

                    {/* PLANETS & STRENGTHS + UPAGRAHAS */}
                    {activeTab === 'planets' && unlockedKundli && (
                      <div className="space-y-6">
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-[var(--c-line)] text-[var(--c-gold)]">
                                <th className="py-2.5 pr-4 font-semibold">Graha</th>
                                <th className="py-2.5 pr-4 font-semibold">Sign</th>
                                <th className="py-2.5 pr-4 font-semibold">Degree</th>
                                <th className="py-2.5 pr-4 font-semibold">Nakshatra</th>
                                <th className="py-2.5 pr-4 font-semibold">House</th>
                                <th className="py-2.5 pr-4 font-semibold">D9 Navamsha</th>
                                <th className="py-2.5 pr-4 font-semibold">State</th>
                                <th className="py-2.5 font-semibold">Strength</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--c-line)]">
                              {report.strengths.map((row) => (
                                <tr key={row.key}>
                                  <td className="py-2.5 pr-4 font-medium text-[var(--c-ink)]">
                                    <span className="inline-flex items-center gap-2">
                                      <PlanetIconSvg planet={row.key} size={22} retro={row.states.includes('R')} />
                                      {PN[row.key]}
                                    </span>
                                  </td>
                                  <td className="py-2.5 pr-4 text-[var(--c-body)]">{SG[row.sign]}</td>
                                  <td className="py-2.5 pr-4 font-mono-tabular text-[var(--c-body)]">{formatDeg(chart!.sid[row.key])}</td>
                                  <td className="py-2.5 pr-4 text-[var(--c-body)]">{row.nakshatra.name} P{row.nakshatra.pada}</td>
                                  <td className="py-2.5 pr-4 font-mono-tabular text-[var(--c-ink)]">{row.house}</td>
                                  <td className="py-2.5 pr-4 text-[var(--c-body)]">{SG[getVargaSign(9, chart!.sid[row.key])]}</td>
                                  <td className="py-2.5 pr-4 text-[var(--c-muted)]">
                                    {row.states.length
                                      ? row.states.map((s) => ({ Ex: 'Exalted', Db: 'Debilitated', Own: 'Own sign', R: 'Retro', Cb: 'Combust' }[s])).join(', ')
                                      : 'Neutral'}
                                  </td>
                                  <td className="py-2.5 font-mono-tabular">
                                    <div className="flex items-center gap-2">
                                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--c-elevated)]">
                                        <div className="h-full rounded-full" style={{ width: `${row.score}%`, backgroundColor: PC[row.key] }} />
                                      </div>
                                      <span className="text-[var(--c-ink)]">{row.score}%</span>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="border-t border-[var(--c-line)] pt-5">
                          <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">
                            Upagrahas (True Sunrise Gulika &amp; Mandi)
                          </h4>
                          <p className="mt-1 text-xs text-[var(--c-muted)]">
                            Computed for {report.nightBirth ? 'nighttime' : 'daytime'} birth using true UTC sunrise/sunset for your birthplace. Arudha Lagna: <strong className="text-[var(--c-ink)]">{SG[report.arudha]}</strong>.
                          </p>
                          <div className="mt-3 overflow-x-auto">
                            <table className="w-full border-collapse text-left text-xs">
                              <thead>
                                <tr className="border-b border-[var(--c-line)] text-[var(--c-gold)]">
                                  <th className="py-2 pr-4 font-semibold">Upagraha</th>
                                  <th className="py-2 pr-4 font-semibold">Sign</th>
                                  <th className="py-2 pr-4 font-semibold">Degree</th>
                                  <th className="py-2 pr-4 font-semibold">Nakshatra</th>
                                  <th className="py-2 font-semibold">House</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--c-line)]">
                                {report.upagrahas.map((u) => {
                                  const q = getNakshatraInfo(u.lon);
                                  const h = ((Math.floor(u.lon / 30) - report.as + 12) % 12) + 1;
                                  return (
                                    <tr key={u.name}>
                                      <td className="py-2 pr-4 font-medium text-[var(--c-ink)]">{u.name}</td>
                                      <td className="py-2 pr-4 text-[var(--c-body)]">{SG[Math.floor(u.lon / 30)]}</td>
                                      <td className="py-2 pr-4 font-mono-tabular text-[var(--c-body)]">{formatDeg(u.lon)}</td>
                                      <td className="py-2 pr-4 text-[var(--c-body)]">{q.name} P{q.pada}</td>
                                      <td className="py-2 font-mono-tabular text-[var(--c-ink)]">{h}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div className="border-t border-[var(--c-line)] pt-5">
                          <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">Chara Karakas (Jaimini)</h4>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                            {report.karakas.map((k, idx) => (
                              <div key={k} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-3 py-2.5">
                                <div className="text-[var(--c-gold)] font-medium">{report.karakaLabels[idx][0]}</div>
                                <div className="mt-0.5 text-[var(--c-ink)] font-semibold">{PN[k]} · {formatDeg(chart!.sid[k])}</div>
                                <div className="text-[11px] text-[var(--c-muted)]">{report.karakaLabels[idx][1]}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* VIMSHOTTARI DASHA + PRATYANTARDASHA */}
                    {activeTab === 'dasha' && unlockedKundli && (
                      <div className="space-y-6">
                        <div>
                          <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">Mahadasha Timeline</h4>
                          <div className="mt-3 grid gap-2 sm:grid-cols-3 text-xs">
                            {report.mahadashas.map((m) => {
                              const isCurrent = m === report.currentMaha;
                              return (
                                <div
                                  key={`${m[0]}-${m[1]}`}
                                  className={`rounded-lg border px-3.5 py-2.5 ${
                                    isCurrent ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]' : 'border-[var(--c-line)] bg-[var(--c-elevated)]'
                                  }`}
                                >
                                  <div className="font-semibold text-[var(--c-ink)]">
                                    {PN[m[0]]} {isCurrent && <span className="ml-1 text-[10px] text-[var(--c-gold)]">· ACTIVE</span>}
                                  </div>
                                  <div className="mt-0.5 font-mono-tabular text-[var(--c-muted)]">
                                    {formatDateShort(Math.max(m[1], utcMs), activeBirth.tz)} → {formatDateShort(m[2], activeBirth.tz)}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-display text-xl font-medium text-[var(--c-gold)]">
                            Antardashas in {PN[report.currentMaha[0]]} Mahadasha
                          </h4>
                          <p className="mt-1 text-xs text-[var(--c-muted)]">Click any row to expand Pratyantardasha sub-periods.</p>
                          <div className="mt-3 space-y-2">
                            {report.antardashas.map((a) => {
                              const isCurr = a === report.currentAntar;
                              const rowKey = `${report.currentMaha[0]}-${a[0]}`;
                              const open = expandedAntar === rowKey;
                              const pratys = open ? buildPratyantardashas(report.currentMaha[0], a[0], a[1]) : [];
                              return (
                                <div key={rowKey} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedAntar(open ? null : rowKey)}
                                    className={`flex w-full items-center justify-between px-4 py-3 text-left text-xs transition-colors hover:bg-[var(--c-gold-soft)] ${
                                      isCurr ? 'bg-[var(--c-gold-soft)]' : ''
                                    }`}
                                  >
                                    <span className="font-semibold text-[var(--c-ink)]">
                                      {PN[report.currentMaha[0]]} · {PN[a[0]]}
                                      {isCurr && <span className="ml-2 text-[10px] text-[var(--c-gold)]">Running now</span>}
                                    </span>
                                    <span className="inline-flex items-center gap-2 font-mono-tabular text-[var(--c-body)]">
                                      {formatDateShort(a[1], activeBirth.tz)} – {formatDateShort(a[2], activeBirth.tz)}
                                      <ChevronRight className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-90 text-[var(--c-gold)]' : ''}`} />
                                    </span>
                                  </button>
                                  {open && (
                                    <div className="border-t border-[var(--c-line)] bg-[var(--c-surface-soft)] px-4 py-3 grid gap-2 sm:grid-cols-3 text-[11px]">
                                      {pratys.map((p) => (
                                        <div key={`${rowKey}-${p[0]}`} className="flex flex-col border-b border-[var(--c-line)] pb-1.5 sm:border-0">
                                          <span className="font-medium text-[var(--c-gold)]">{PN[p[0]]}</span>
                                          <span className="font-mono-tabular text-[var(--c-muted)]">
                                            {formatDateShort(p[1], activeBirth.tz)} – {formatDateShort(p[2], activeBirth.tz)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* LIVE TRANSIT */}
                    {activeTab === 'transit' && unlockedKundli && transitData && (
                      <div className="space-y-6">
                        <div className="grid gap-6 xl:grid-cols-[1fr_1fr] items-start">
                          <KundliChartSvg
                            houses={transitData.houses}
                            baseSign={transitData.base}
                            styleMode={chartStyle}
                            label={transitData.title}
                          />
                          <div className="space-y-4">
                            <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                              <p className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">Saturn &amp; Sade Sati Watch</p>
                              <p className="mt-1.5 text-sm leading-relaxed text-[var(--c-body)]">{report.sadeSati}</p>
                            </div>
                            <div className="text-xs text-[var(--c-muted)]">
                              Overall sky support:{' '}
                              <strong className="text-[var(--c-ink)]">{report.favorableCount} of 9 planets</strong> are transiting classically favourable houses from your Moon sign.
                            </div>
                            <div className="border-t border-[var(--c-line)] pt-3">
                              <p className="text-xs font-semibold text-[var(--c-gold)] mb-2">Upcoming Major Sign Changes</p>
                              <ul className="space-y-2 text-xs text-[var(--c-body)]">
                                {report.ingresses.map((ing) => {
                                  const daysLeft = Math.max(1, Math.round((ing.at - Date.now()) / 864e5));
                                  return (
                                    <li key={ing.planet} className="flex flex-wrap items-center justify-between gap-2">
                                      <span>
                                        <strong className="text-[var(--c-ink)]">{PN[ing.planet]}</strong> enters{' '}
                                        {SG[ing.sign]} on{' '}
                                        <span className="font-mono-tabular">{formatDateShort(ing.at, activeBirth.tz)}</span>
                                      </span>
                                      <span className="font-mono-tabular text-[11px] text-[var(--c-gold)]">
                                        in {daysLeft} days
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-[var(--c-line)] text-[var(--c-gold)]">
                                <th className="py-2 pr-4 font-semibold">Graha</th>
                                <th className="py-2 pr-4 font-semibold">Transit Sign</th>
                                <th className="py-2 pr-4 font-semibold">Degree</th>
                                <th className="py-2 pr-4 font-semibold">Nakshatra</th>
                                <th className="py-2 pr-4 font-semibold">From Lagna</th>
                                <th className="py-2 pr-4 font-semibold">From Moon</th>
                                <th className="py-2 font-semibold">Effect</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--c-line)]">
                              {report.transitRows.map((tr) => (
                                <tr key={tr.key}>
                                  <td className="py-2 pr-4 font-medium text-[var(--c-ink)]">
                                    {PN[tr.key]}
                                    {tr.retro && tr.key !== 'Ra' && tr.key !== 'Ke' ? ' (R)' : ''}
                                  </td>
                                  <td className="py-2 pr-4 text-[var(--c-body)]">{SG[tr.sign]}</td>
                                  <td className="py-2 pr-4 font-mono-tabular text-[var(--c-body)]">{tr.deg}</td>
                                  <td className="py-2 pr-4 text-[var(--c-body)]">{tr.nk.name} P{tr.nk.pada}</td>
                                  <td className="py-2 pr-4 font-mono-tabular text-[var(--c-ink)]">H{tr.fromLagna}</td>
                                  <td className="py-2 pr-4 font-mono-tabular text-[var(--c-ink)]">H{tr.fromMoon}</td>
                                  <td className={`py-2 font-medium ${tr.favorable ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]'}`}>
                                    {tr.favorable ? 'Supportive' : 'Testing'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* REMEDIES & GEMSTONE GUIDANCE */}
                    {activeTab === 'remedies' && unlockedKundli && (() => {
                      const mahaLord = report.currentMaha[0];
                      const antarLord = report.currentAntar[0];
                      const remM = REMEDIES[mahaLord];
                      const remA = REMEDIES[antarLord];
                      return (
                        <div className="space-y-5">
                          <p className="text-xs text-[var(--c-muted)]">
                            Practical, grounded guidance tailored to your running {PN[mahaLord]}–{PN[antarLord]} Dasha period. No fear-based rituals.
                          </p>
                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-5 space-y-3">
                              <div className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">
                                Primary · {PN[mahaLord]} Mahadasha
                              </div>
                              <p className="text-sm leading-relaxed text-[var(--c-body)]">{remM.habit}</p>
                              <div className="border-t border-[var(--c-line)] pt-3 space-y-1.5 text-xs text-[var(--c-body)]">
                                <div><strong className="text-[var(--c-ink)]">Mantra:</strong> {remM.mantra}</div>
                                <div><strong className="text-[var(--c-ink)]">Best Day:</strong> {remM.day}</div>
                                <div><strong className="text-[var(--c-ink)]">Simple Charity:</strong> {remM.charity}</div>
                                <div><strong className="text-[var(--c-ink)]">Colour &amp; Direction:</strong> {remM.color} · {remM.direction}</div>
                                <div><strong className="text-[var(--c-ink)]">Reference Stone:</strong> {remM.gemstone}</div>
                                <p className="pt-1 text-[11px] text-[var(--c-amber)]">{remM.caution}</p>
                              </div>
                            </div>

                            <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-5 space-y-3">
                              <div className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">
                                Supporting · {PN[antarLord]} Antardasha
                              </div>
                              <p className="text-sm leading-relaxed text-[var(--c-body)]">{remA.habit}</p>
                              <div className="border-t border-[var(--c-line)] pt-3 space-y-1.5 text-xs text-[var(--c-body)]">
                                <div><strong className="text-[var(--c-ink)]">Mantra:</strong> {remA.mantra}</div>
                                <div><strong className="text-[var(--c-ink)]">Best Day:</strong> {remA.day}</div>
                                <div><strong className="text-[var(--c-ink)]">Simple Charity:</strong> {remA.charity}</div>
                                <div><strong className="text-[var(--c-ink)]">Lucky Number:</strong> <span className="font-mono-tabular">{remA.number}</span></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* YEAR AHEAD */}
                    {activeTab === 'year' && unlockedYear && (
                      <div className="space-y-6">
                        <CosmicEnergyWave months={report.months} />

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] p-4">
                            <p className="text-xs font-medium text-[var(--c-emerald)]">Strongest Action Windows</p>
                            <p className="mt-1 font-display text-xl text-[var(--c-ink)]">
                              {report.bestMonths.map((m) => m.label).join(' · ')}
                            </p>
                            <p className="mt-1 text-xs text-[var(--c-muted)]">
                              Favourable alignment for launches, career moves, proposals, and decisive commitments.
                            </p>
                          </div>
                          <div className="rounded-lg border border-[var(--c-amber)]/35 bg-[var(--c-amber-soft)] p-4">
                            <p className="text-xs font-medium text-[var(--c-amber)]">Patience &amp; Review Months</p>
                            <p className="mt-1 font-display text-xl text-[var(--c-ink)]">
                              {report.carefulMonths.map((m) => m.label).join(' · ')}
                            </p>
                            <p className="mt-1 text-xs text-[var(--c-muted)]">
                              Keep routines clean, avoid unnecessary conflict, and double-check major agreements.
                            </p>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-[var(--c-line)] text-[var(--c-gold)]">
                                <th className="py-2 pr-4 font-semibold">Month</th>
                                <th className="py-2 pr-4 font-semibold">Active Period</th>
                                <th className="py-2 pr-4 font-semibold">Jupiter</th>
                                <th className="py-2 pr-4 font-semibold">Saturn</th>
                                <th className="py-2 font-semibold">Outlook</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--c-line)]">
                              {report.months.map((m) => (
                                <tr key={m.label}>
                                  <td className="py-2.5 pr-4 font-medium text-[var(--c-ink)]">{m.label}</td>
                                  <td className="py-2.5 pr-4 text-[var(--c-body)]">
                                    {PN[m.maha]}–{PN[m.antar]}
                                  </td>
                                  <td className="py-2.5 pr-4 font-mono-tabular text-[var(--c-muted)]">House {m.jupiterHouse}</td>
                                  <td className="py-2.5 pr-4 font-mono-tabular text-[var(--c-muted)]">House {m.saturnHouse}</td>
                                  <td className={`py-2.5 font-mono-tabular font-medium ${m.score >= 65 ? 'text-[var(--c-emerald)]' : m.score < 50 ? 'text-[var(--c-amber)]' : 'text-[var(--c-body)]'}`}>
                                    {m.score >= 65 ? 'Supportive' : m.score < 50 ? 'Go slow' : 'Steady'} · {m.score}%
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Bottom Action Bridge to Consultation */}
                <div className="no-print mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--c-line)] pt-5">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onSendToBooking({
                          name: activeBirth.name,
                          dob: activeBirth.dob,
                          tob: activeBirth.tob,
                          pob: activeBirth.pob,
                          summary: `Lagna: ${SG[report.as]}, Moon: ${SG[report.ms]} (${report.nm.name}), Dasha: ${PN[report.currentMaha[0]]}-${PN[report.currentAntar[0]]}`,
                        })
                      }
                      className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-2.5 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5"
                    >
                      Get This Chart Read Personally
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChart(null);
                        setActiveBirth(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] px-4 py-2.5 text-xs text-[var(--c-muted)] hover:border-[var(--c-gold)] hover:text-[var(--c-ink)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      New Chart
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--c-muted)]">
                    Chitra Paksha Lahiri · Whole-sign houses · Mean Rahu
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Sticky Unlock Bar (Desktop only — mobile uses clean inline strip to keep chart unobstructed) */}
      {report && activeBirth && (!unlockedKundli || !unlockedYear) && (
        <div className="no-print fixed bottom-4 left-1/2 z-30 hidden -translate-x-1/2 items-center justify-between gap-3 rounded-full border border-[var(--c-line-gold)] bg-[var(--c-surface)]/95 px-4 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.45)] backdrop-blur-md lg:flex">
          <div className="truncate text-xs">
            <span className="font-semibold text-[var(--c-ink)]">{SG[report.as]} Lagna</span>
            <span className="mx-1.5 text-[var(--c-gold)]/60">·</span>
            <span className="text-[var(--c-muted)]">
              {!unlockedKundli && !unlockedYear
                ? `${report.yogas.length} ${report.yogas.length === 1 ? 'yoga' : 'yogas'} + 12-mo wave`
                : 'Year Ahead locked'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => triggerCheckoutModal(!unlockedKundli && !unlockedYear ? 'bundle' : !unlockedYear ? 'year' : 'kundli')}
            className="shrink-0 rounded-full bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--c-on-gold)] whitespace-nowrap hover:brightness-105"
          >
            Unlock {!unlockedKundli && !unlockedYear ? formatINR(CFG.bundlePrice) : formatINR(!unlockedYear ? CFG.yearPrice : CFG.chartPrice)}
          </button>
        </div>
      )}

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        data={
          report && activeBirth
            ? {
                kind: 'kundli',
                eyebrow: 'Janma Kundli Blueprint',
                title: activeBirth.name || 'Personal Birth Chart',
                subtitle: `${activeBirth.dob} · ${activeBirth.tob} · ${activeBirth.pob}`,
                highlightLabel: 'Lagna (Rising Sign)',
                highlightValue: `${SG[report.as]} (${SS[report.as]})`,
                stats: [
                  { label: 'Moon Sign', value: `${SG[report.ms]} (${SS[report.ms]})` },
                  { label: 'Janma Nakshatra', value: `${report.nm.name} P${report.nm.pada}` },
                  { label: 'Active Dasha', value: `${PN[report.currentMaha[0]]}–${PN[report.currentAntar[0]]}` },
                  { label: 'Key Yogas', value: report.yogas[0]?.title || `${report.yogas.length} Active` },
                ],
                footerNote: 'Chitra Paksha Lahiri · Vedastro Observatory',
              }
            : null
        }
      />
    </section>
  );
}
