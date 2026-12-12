import { FormEvent, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Compass, Flame, Hash, Mail, RotateCcw, Sparkles, CircleDot } from 'lucide-react';
import { buildMailtoLink, CFG, formatINR } from '../config/vedastro';
import {
  DR,
  G9,
  GF,
  GRAHA_CARDS,
  NUMEROLOGY_MEANINGS,
  PlanetKey,
  PN,
  PN_HI,
  REMEDIES,
  SG,
  SS,
  WD,
} from '../engine/astroData';
import {
  computeNumerology,
  computePrashna,
  getNakshatraInfo,
  NumerologyResult,
  PrashnaResult,
  siderealAt,
} from '../engine/astrology';
import { PlanetIconSvg } from './ZodiacIcons';

type ToolTab = 'card' | 'mala' | 'prashna' | 'numerology';

const STREAK_KEY = 'vedastro_daily_streak_v1';
const MALA_KEY = 'vedastro_japa_total_v1';

const MALA_PRESETS: Array<{ id: string; label: string; sanskrit: string; note: string }> = [
  { id: 'shiva', label: 'Om Namah Shivaya', sanskrit: 'ॐ नमः शिवाय', note: 'Grounding, inner calm & dissolving fear' },
  { id: 'gayatri', label: 'Sun · Surya Beej', sanskrit: REMEDIES.Su.mantra, note: 'Vitality, confidence & authority' },
  { id: 'moon', label: 'Moon · Chandra Beej', sanskrit: REMEDIES.Mo.mantra, note: 'Emotional steadiness & restful sleep' },
  { id: 'jupiter', label: 'Jupiter · Guru Beej', sanskrit: REMEDIES.Ju.mantra, note: 'Wisdom, fortune & clear judgment' },
  { id: 'saturn', label: 'Saturn · Shani Beej', sanskrit: REMEDIES.Sa.mantra, note: 'Patience, relief during Sade Sati' },
  { id: 'rahu', label: 'Rahu · Calm & Clarity', sanskrit: REMEDIES.Ra.mantra, note: 'Clearing illusion & restless mind' },
];

const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const seededRand = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const LO_SHU_LAYOUT = [4, 9, 2, 3, 5, 7, 8, 1, 6];

interface InteractiveToolsProps {
  onSendPrashnaToBooking: (question: string, summary: string) => void;
}

function playSoftBell(isComplete = false) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = isComplete ? 528 : 396;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(isComplete ? 0.14 : 0.045, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (isComplete ? 1.4 : 0.25));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isComplete ? 1.5 : 0.3));
  } catch {
    // Ignore audio errors
  }
}

export function InteractiveTools({ onSendPrashnaToBooking }: InteractiveToolsProps) {
  const [activeTab, setActiveTab] = useState<ToolTab>('card');

  // --- Daily Graha Card State ---
  const [moonSignFilter, setMoonSignFilter] = useState<string>('');
  const [round, setRound] = useState(0);
  const [flippedIdx, setFlippedIdx] = useState<number | null>(null);
  const [cardOutcome, setCardOutcome] = useState<{
    planet: PlanetKey;
    upright: boolean;
    luck: number;
    label: string;
    note: string;
  } | null>(null);
  const [streak, setStreak] = useState(1);

  // --- 108-Bead Digital Japa Mala State ---
  const [malaPresetId, setMalaPresetId] = useState('shiva');
  const [beadCount, setBeadCount] = useState(0);
  const [totalMalas, setTotalMalas] = useState(0);
  const [bellOn, setBellOn] = useState(true);

  useEffect(() => {
    try {
      const today = new Date().toLocaleDateString('en-CA');
      const raw = localStorage.getItem(STREAK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { count: number; lastDate: string };
        setStreak(parsed.count || 1);
      } else {
        localStorage.setItem(STREAK_KEY, JSON.stringify({ count: 1, lastDate: today }));
      }
      const savedMala = Number(localStorage.getItem(MALA_KEY) || '0');
      if (!Number.isNaN(savedMala)) setTotalMalas(savedMala);
    } catch {
      // Ignore storage error
    }
  }, []);

  const incrementBead = () => {
    setBeadCount((prev) => {
      const next = prev + 1;
      if (next >= 108) {
        if (bellOn) playSoftBell(true);
        setTotalMalas((tm) => {
          const updated = tm + 1;
          try {
            localStorage.setItem(MALA_KEY, String(updated));
          } catch {
            // ignore
          }
          return updated;
        });
        return 0;
      }
      if (bellOn && next % 9 === 0) playSoftBell(false);
      try {
        navigator.vibrate?.(12);
      } catch {
        // Ignore on unsupported devices
      }
      return next;
    });
  };

  useEffect(() => {
    if (activeTab !== 'mala') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'INPUT' && (e.target as HTMLElement)?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        incrementBead();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const recordPullStreak = () => {
    try {
      const today = new Date().toLocaleDateString('en-CA');
      const yesterday = new Date(Date.now() - 864e5).toLocaleDateString('en-CA');
      const raw = localStorage.getItem(STREAK_KEY);
      let count = 1;
      if (raw) {
        const parsed = JSON.parse(raw) as { count: number; lastDate: string };
        if (parsed.lastDate === today) count = parsed.count;
        else if (parsed.lastDate === yesterday) count = parsed.count + 1;
      }
      setStreak(count);
      localStorage.setItem(STREAK_KEY, JSON.stringify({ count, lastDate: today }));
    } catch {
      // Ignore
    }
  };

  const todayStr = new Date().toLocaleDateString('en-CA');
  const todayMoon = siderealAt('Mo', Date.now());
  const todayMoonSign = Math.floor(todayMoon / 30);
  const todayNk = getNakshatraInfo(todayMoon);
  const todayRuler = DR[new Date().getDay()];

  const handleCardPick = (idx: number) => {
    if (flippedIdx !== null) return;
    const rng = seededRand(hashStr(`${todayStr}|${moonSignFilter}|${round}`));
    const deck = G9.slice();
    for (let j = deck.length - 1; j > 0; j--) {
      const m = Math.floor(rng() * (j + 1));
      [deck[j], deck[m]] = [deck[m], deck[j]];
    }
    const planet = deck[idx];
    const r2 = seededRand(hashStr(`${todayStr}|${moonSignFilter}|${round}|${idx}`));
    const upright = r2() < 0.64;
    let luck = upright ? 62 + r2() * 26 : 40 + r2() * 22;
    let note = `Moon travels through ${todayNk.name} Nakshatra in ${SG[todayMoonSign]}.`;

    if (todayRuler === planet) {
      luck += 5;
      note += ` ${PN[planet]} also rules today (${WD[new Date().getDay()]}), amplifying this card's message.`;
    }
    if (moonSignFilter !== '') {
      const house = ((todayMoonSign - Number(moonSignFilter) + 12) % 12) + 1;
      const ok = GF.Mo.includes(house);
      luck += ok ? 7 : -5;
      note += ` Today's Moon lands in your ${house}th house (${ok ? 'supportive' : 'reflective'}).`;
    }
    const finalLuck = Math.round(Math.max(22, Math.min(96, luck)));
    const label = finalLuck >= 76 ? 'A Shining Day' : finalLuck >= 60 ? 'A Supportive Day' : finalLuck >= 48 ? 'A Steady Day' : 'Move Gently';

    setFlippedIdx(idx);
    setCardOutcome({ planet, upright, luck: finalLuck, label, note });
    recordPullStreak();
  };

  const resetDeck = () => {
    setRound((r) => r + 1);
    setFlippedIdx(null);
    setCardOutcome(null);
  };

  // --- Prashna (Horary Oracle) State ---
  const [prashnaQ, setPrashnaQ] = useState('');
  const [sacredNum, setSacredNum] = useState(27);
  const [prashnaResult, setPrashnaResult] = useState<PrashnaResult | null>(null);

  const handlePrashna = (e: FormEvent) => {
    e.preventDefault();
    const clamped = Math.max(1, Math.min(108, Number(sacredNum) || 27));
    setSacredNum(clamped);
    setPrashnaResult(computePrashna(clamped));
  };

  // --- Numerology State ---
  const [numDob, setNumDob] = useState('1996-11-14');
  const [numRes, setNumRes] = useState<NumerologyResult | null>(() => computeNumerology('1996-11-14'));

  const handleNumerology = (e: FormEvent) => {
    e.preventDefault();
    setNumRes(computeNumerology(numDob));
  };

  const activeMalaPreset = MALA_PRESETS.find((p) => p.id === malaPresetId) || MALA_PRESETS[0];
  const malaRadius = 104;
  const malaCirc = 2 * Math.PI * malaRadius;

  return (
    <section id="tools-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Interactive Sacred Sanctuary</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Daily Card, 108 Japa Mala, Prashna &amp; Numerology
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--c-muted)]">
              Tools designed so you actually want to return every morning: draw a daily Graha card, complete a calm
              108-bead mantra cycle, cast a Horary Prashna, or decode your Lo Shu birth matrix.
            </p>
          </div>

          <div className="flex flex-wrap rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-1 text-xs self-start md:self-auto">
            {[
              { id: 'card' as const, label: 'Daily Card', icon: Sparkles },
              { id: 'mala' as const, label: '108 Japa Mala', icon: CircleDot },
              { id: 'prashna' as const, label: 'Prashna', icon: Compass },
              { id: 'numerology' as const, label: 'Numerology', icon: Hash },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-medium transition-colors whitespace-nowrap ${
                    active ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 sm:p-8">
          <AnimatePresence mode="wait">
            {/* TAB 1: DAILY GRAHA CARD */}
            {activeTab === 'card' && (
              <motion.div
                key="tab-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--c-line)]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--c-body)]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--c-gold)] font-medium">
                      <Flame className="h-3.5 w-3.5" />
                      Daily streak: {streak} {streak === 1 ? 'day' : 'days'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Today: {WD[new Date().getDay()]} ({PN[todayRuler]}) · Moon in {SG[todayMoonSign]} ({todayNk.name})
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="gc-moon" className="text-[var(--c-muted)]">Personalise by Moon sign:</label>
                    <select
                      id="gc-moon"
                      value={moonSignFilter}
                      onChange={(e) => {
                        setMoonSignFilter(e.target.value);
                        resetDeck();
                      }}
                      className="rounded-md border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-2.5 py-1.5 text-xs text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    >
                      <option value="">Any / Skip</option>
                      {SG.map((s, i) => (
                        <option key={s} value={i}>
                          {s} ({SS[i]})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="mt-5 text-center text-sm text-[var(--c-muted)]">
                  Pause for one calm breath, hold your intention for today, and choose one of the nine hidden Graha cards.
                </p>

                <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9 max-w-[920px] mx-auto">
                  {Array.from({ length: 9 }, (_, i) => {
                    const isFlipped = flippedIdx === i;
                    const dimmed = flippedIdx !== null && !isFlipped;
                    return (
                      <button
                        key={`${round}-${i}`}
                        type="button"
                        disabled={flippedIdx !== null}
                        onClick={() => handleCardPick(i)}
                        aria-label={`Choose card ${i + 1} of 9`}
                        className={`group perspective-1000 aspect-[5/8] w-full transition-all duration-300 ${
                          isFlipped ? 'scale-105 z-10' : dimmed ? 'opacity-35 grayscale' : 'hover:-translate-y-2 cursor-pointer'
                        }`}
                      >
                        <div
                          className={`relative h-full w-full transform-style-3d transition-transform duration-700 ${
                            isFlipped ? 'rotate-y-180' : ''
                          }`}
                        >
                          <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-lg border border-[var(--c-line)] bg-[radial-gradient(circle_at_50%_38%,#3a2511,#120d08)] shadow-inner">
                            <div className="h-1.5 w-1.5 rotate-45 bg-[var(--c-gold-soft)] mb-2" />
                            <span className="font-display text-2xl sm:text-3xl text-[var(--c-gold)]">ॐ</span>
                            <div className="h-1.5 w-1.5 rotate-45 bg-[var(--c-gold-soft)] mt-2" />
                          </div>
                          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-lg border border-[var(--c-gold)] bg-gradient-to-b from-[#2A1D10] to-[#110D09] p-1.5 text-center">
                            {isFlipped && cardOutcome && (
                              <>
                                <PlanetIconSvg planet={cardOutcome.planet} size={34} />
                                <span className="mt-1 font-display text-sm font-semibold text-[#F5D78A]">
                                  {PN_HI[cardOutcome.planet]}
                                </span>
                                <span className="text-[9px] tracking-[0.14em] text-[var(--c-body)]">
                                  {cardOutcome.upright ? 'UPRIGHT' : 'SHADOW'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {cardOutcome && (() => {
                  const data = GRAHA_CARDS[cardOutcome.planet];
                  const body = `My Vedastro Graha Card today is ${PN[cardOutcome.planet]} (${
                    cardOutcome.upright ? 'Upright' : 'Shadow'
                  }): "${data.title}" · Alignment ${cardOutcome.luck}%.\n\nI would love to explore my full chart further.`;
                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-8 mx-auto max-w-[760px] rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-6 shadow-[var(--c-shadow)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-medium tracking-[0.18em] text-[var(--c-gold)]">
                            {cardOutcome.upright ? 'Upright Draw' : 'Shadow Lesson'} · {PN[cardOutcome.planet]} ({PN_HI[cardOutcome.planet]})
                          </p>
                          <h3 className="mt-1 font-display text-3xl font-medium text-[var(--c-ink)]">{data.title}</h3>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-[var(--c-muted)]">{cardOutcome.label}</div>
                          <div className="font-mono-tabular text-2xl font-semibold text-[var(--c-gold)]">{cardOutcome.luck}%</div>
                        </div>
                      </div>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#8A1830] via-[#C99A3E] to-[#F5D78A]"
                          style={{ width: `${cardOutcome.luck}%` }}
                        />
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-[var(--c-body)]">
                        {cardOutcome.upright ? data.upright : data.shadow}
                      </p>
                      <p className="mt-2 text-xs text-[var(--c-muted)]">{cardOutcome.note}</p>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2 text-xs">
                        <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                          <span className="font-semibold text-[var(--c-emerald)]">Do today</span>
                          <p className="mt-1 text-[var(--c-body)]">{data.doToday}</p>
                        </div>
                        <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                          <span className="font-semibold text-[var(--c-amber)]">Avoid today</span>
                          <p className="mt-1 text-[var(--c-body)]">{data.avoid}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--c-body)]">
                        <span>Colour: <strong className="text-[var(--c-ink)]">{data.color}</strong></span>
                        <span>Number: <strong className="font-mono-tabular text-[var(--c-ink)]">{data.number}</strong></span>
                        <span>Focus: <strong className="text-[var(--c-ink)]">{data.focus}</strong></span>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <a
                          href={buildMailtoLink(`Daily Graha Card — ${PN[cardOutcome.planet]}`, body)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2 text-xs font-semibold text-[var(--c-on-gold)]"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Email About This Card
                        </a>
                        <a
                          href="#kundli-section"
                          className="rounded-lg border border-[var(--c-line)] px-4 py-2 text-xs font-medium text-[var(--c-gold)] hover:border-[var(--c-gold)]"
                        >
                          Get Full Kundli · {formatINR(CFG.chartPrice)}
                        </a>
                        <button
                          type="button"
                          onClick={resetDeck}
                          className="rounded-lg border border-[var(--c-line)] px-4 py-2 text-xs text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                        >
                          Pull Again
                        </button>
                      </div>
                    </motion.div>
                  );
                })()}
              </motion.div>
            )}

            {/* TAB 2: INTERACTIVE 108-BEAD DIGITAL JAPA MALA */}
            {activeTab === 'mala' && (
              <motion.div
                key="tab-mala"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] items-center"
              >
                {/* Mantra Selector */}
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium tracking-[0.18em] text-[var(--c-gold)]">Sacred Mantra Practice</p>
                    <h3 className="mt-1 font-display text-3xl font-medium text-[var(--c-ink)]">
                      Digital 108-Bead Japa Mala
                    </h3>
                    <p className="mt-2 text-sm text-[var(--c-muted)] leading-relaxed">
                      Tap the central Rudraksha ring (or press <strong className="text-[var(--c-gold)]">Spacebar</strong>) with each breath.
                      Your completed malas are tracked quietly inside your browser.
                    </p>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {MALA_PRESETS.map((p) => {
                      const active = p.id === malaPresetId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setMalaPresetId(p.id);
                            setBeadCount(0);
                          }}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                              : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] hover:border-[var(--c-line-gold)]'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[var(--c-ink)]">{p.label}</div>
                          <div className="mt-0.5 text-[10.5px] text-[var(--c-muted)]">{p.note}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setBellOn((b) => !b)}
                      className={`rounded-md border px-3 py-1.5 font-medium ${
                        bellOn ? 'border-[var(--c-gold)] text-[var(--c-gold)]' : 'border-[var(--c-line)] text-[var(--c-muted)]'
                      }`}
                    >
                      Chime {bellOn ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBeadCount(0)}
                      className="inline-flex items-center gap-1 text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset current round
                    </button>
                    <span className="text-[var(--c-muted)]">
                      Completed malas: <strong className="font-mono-tabular text-[var(--c-gold)]">{totalMalas}</strong>
                    </span>
                  </div>
                </div>

                {/* Tactile 108-Bead Circular Mala Ring */}
                <div className="flex flex-col items-center justify-center py-4">
                  <button
                    type="button"
                    onClick={incrementBead}
                    className="group relative flex h-64 w-64 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E3BC66] active:scale-[0.985] transition-transform"
                    aria-label={`Count mantra bead ${beadCount + 1} of 108`}
                  >
                    <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90 drop-shadow-[0_18px_38px_rgba(12,20,48,0.38)]">
                      <defs>
                        <radialGradient id="mala-sapphire" cx="50%" cy="38%" r="65%">
                          <stop offset="0%" stopColor="#1B2D63" />
                          <stop offset="65%" stopColor="#0F1938" />
                          <stop offset="100%" stopColor="#080E21" />
                        </radialGradient>
                        <linearGradient id="mala-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#F5DA92" />
                          <stop offset="100%" stopColor="#C89A3E" />
                        </linearGradient>
                      </defs>
                      <circle cx={120} cy={120} r={malaRadius} fill="url(#mala-sapphire)" stroke="rgba(230,194,110,0.28)" strokeWidth={7} />
                      <circle
                        cx={120}
                        cy={120}
                        r={malaRadius}
                        fill="none"
                        stroke="url(#mala-gold)"
                        strokeWidth={7}
                        strokeLinecap="round"
                        strokeDasharray={malaCirc}
                        strokeDashoffset={malaCirc * (1 - beadCount / 108)}
                        style={{ transition: 'stroke-dashoffset 180ms ease-out' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                      <div className="font-display text-2xl text-[#F4D98D] leading-snug">
                        {activeMalaPreset.sanskrit}
                      </div>
                      <div className="mt-2 font-mono-tabular text-4xl font-semibold text-white">
                        {beadCount}
                        <span className="text-lg text-[#B8C6E6]"> / 108</span>
                      </div>
                      <div className="mt-2 text-[11px] tracking-[0.14em] text-[#CBD5F0] uppercase group-hover:text-[#F4D98D] transition-colors">
                        Tap or Spacebar
                      </div>
                    </div>
                  </button>

                  <a
                    href="#book-section"
                    className="mt-5 text-xs font-medium text-[var(--c-gold)] underline underline-offset-4 hover:text-[#F5D78A]"
                  >
                    Get a personal mantra tailored to your Dasha · ₹349
                  </a>
                </div>
              </motion.div>
            )}

            {/* TAB 3: PRASHNA HORARY ORACLE */}
            {activeTab === 'prashna' && (
              <motion.div
                key="tab-prashna"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="grid gap-8 lg:grid-cols-[1fr_1fr] items-start"
              >
                <form onSubmit={handlePrashna} className="space-y-4">
                  <h3 className="font-display text-2xl font-medium text-[var(--c-ink)]">
                    Ask Without Needing a Birth Time
                  </h3>
                  <p className="text-sm text-[var(--c-muted)] leading-relaxed">
                    Prashna (Horary Jyotish) reads the exact sky at the moment your question crystallizes.
                    Focus clearly on one yes/timing question and choose any number between 1 and 108 that comes intuitively.
                  </p>
                  <div>
                    <label htmlFor="prashna-q" className="block text-xs font-medium text-[var(--c-body)]">
                      Your focused question
                    </label>
                    <textarea
                      id="prashna-q"
                      rows={3}
                      value={prashnaQ}
                      onChange={(e) => setPrashnaQ(e.target.value)}
                      placeholder="e.g. Will my career transition succeed in the next 3 months?"
                      className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="prashna-num" className="font-medium text-[var(--c-body)]">
                        Sacred Prashna Number (1–108)
                      </label>
                      <span className="font-mono-tabular text-[var(--c-gold)] font-semibold">{sacredNum}</span>
                    </div>
                    <input
                      id="prashna-num"
                      type="range"
                      min={1}
                      max={108}
                      value={sacredNum}
                      onChange={(e) => setSacredNum(Number(e.target.value))}
                      className="mt-2 w-full accent-[#E3BC66]"
                    />
                    <div className="mt-1 flex justify-between text-[10px] text-[var(--c-muted)]">
                      <span>1</span>
                      <span>54</span>
                      <span>108</span>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-6 py-3 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5"
                  >
                    Cast Prashna Reading
                  </button>
                </form>

                <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-elevated)] p-6 min-h-[260px] flex flex-col justify-center">
                  {!prashnaResult ? (
                    <div className="text-center text-sm text-[var(--c-muted)]">
                      <Compass className="h-8 w-8 text-[var(--c-gold)]/60 mx-auto mb-3" />
                      Your live Prashna Lagna, Moon placement, and timing verdict appear here.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">
                          Number #{prashnaResult.sacredNumber} · {SG[prashnaResult.ascSign]} Lagna
                        </span>
                        <span className="font-mono-tabular text-sm font-semibold text-[var(--c-gold)]">
                          {prashnaResult.confidence}% alignment
                        </span>
                      </div>
                      <h4 className="font-display text-3xl font-medium text-[var(--c-ink)]">{prashnaResult.verdict}</h4>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#8A1830] via-[#C99A3E] to-[#55C494]"
                          style={{ width: `${prashnaResult.confidence}%` }}
                        />
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--c-body)]">{prashnaResult.summary}</p>
                      <p className="text-xs text-[var(--c-muted)]">{prashnaResult.guidance}</p>
                      <button
                        type="button"
                        onClick={() =>
                          onSendPrashnaToBooking(
                            prashnaQ || 'Urgent Prashna Horary question',
                            `Prashna #${prashnaResult.sacredNumber}: ${prashnaResult.verdict} (${SG[prashnaResult.ascSign]} Lagna, Moon H${prashnaResult.moonHouse})`
                          )
                        }
                        className="mt-2 inline-flex rounded-lg border border-[#E3BC66]/45 bg-[var(--c-ruby)] px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
                      >
                        Book Exact Personal Prashna · ₹299
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* TAB 4: VEDIC NUMEROLOGY & LO SHU GRID */}
            {activeTab === 'numerology' && (
              <motion.div
                key="tab-num"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                <form onSubmit={handleNumerology} className="flex flex-wrap items-end gap-4 border-b border-[var(--c-line)] pb-5">
                  <div>
                    <label htmlFor="num-dob" className="block text-xs font-medium text-[var(--c-body)]">
                      Enter your Date of Birth
                    </label>
                    <input
                      id="num-dob"
                      type="date"
                      value={numDob}
                      onChange={(e) => setNumDob(e.target.value)}
                      required
                      className="mt-1.5 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-2.5 text-sm font-semibold text-[var(--c-on-gold)]"
                  >
                    Calculate Numbers
                  </button>
                </form>

                {numRes && (() => {
                  const mInfo = NUMEROLOGY_MEANINGS[numRes.mulank];
                  const bInfo = NUMEROLOGY_MEANINGS[numRes.bhagyank];
                  return (
                    <div className="grid gap-8 lg:grid-cols-[260px_1fr] items-start">
                      <div>
                        <p className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)] mb-3 text-center">
                          Lo Shu Birth Grid
                        </p>
                        <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto">
                          {LO_SHU_LAYOUT.map((digit) => {
                            const count = numRes.counts[digit];
                            const repeated = count > 0;
                            return (
                              <div
                                key={digit}
                                className={`flex aspect-square flex-col items-center justify-center rounded-lg border font-mono-tabular transition-colors ${
                                  repeated
                                    ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-ink)]'
                                    : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[#5C5347]'
                                }`}
                              >
                                <span className="text-lg font-semibold">
                                  {repeated ? String(digit).repeat(Math.min(count, 4)) : digit}
                                </span>
                                <span className="text-[9px] mt-0.5 text-[var(--c-muted)]">
                                  {repeated ? `${count}×` : 'Missing'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-3 text-center text-[11px] text-[var(--c-muted)]">
                          Friendly numbers: <strong className="text-[var(--c-gold)]">{numRes.friendlyNumbers.join(', ')}</strong>
                          {numRes.cautionNumbers.length > 0 && <> · Caution: {numRes.cautionNumbers.join(', ')}</>}
                        </p>
                      </div>

                      <div className="space-y-5">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[var(--c-gold)] font-medium">Mulank (Birth Number)</span>
                              <span className="font-mono-tabular text-3xl font-semibold text-[var(--c-ink)]">{numRes.mulank}</span>
                            </div>
                            <p className="mt-1 font-display text-xl text-[#F5D78A]">{mInfo.archetype} · {PN[mInfo.planet]}</p>
                            <p className="mt-1.5 text-xs leading-relaxed text-[var(--c-body)]">{mInfo.core} {mInfo.gift}</p>
                            <p className="mt-2 text-[11px] text-[var(--c-muted)]"><strong className="text-[var(--c-body)]">Career:</strong> {mInfo.career}</p>
                          </div>

                          <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[var(--c-gold)] font-medium">Bhagyank (Life Path)</span>
                              <span className="font-mono-tabular text-3xl font-semibold text-[var(--c-ink)]">{numRes.bhagyank}</span>
                            </div>
                            <p className="mt-1 font-display text-xl text-[#F5D78A]">{bInfo.archetype} · {PN[bInfo.planet]}</p>
                            <p className="mt-1.5 text-xs leading-relaxed text-[var(--c-body)]">{bInfo.core} {bInfo.love}</p>
                            <p className="mt-2 text-[11px] text-[var(--c-muted)]">Kua direction number: <strong className="font-mono-tabular text-[var(--c-gold)]">{numRes.kua}</strong></p>
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {numRes.planes.map((pl) => (
                            <div
                              key={pl.name}
                              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                                pl.complete
                                  ? 'border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] text-[var(--c-body)]'
                                  : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)]'
                              }`}
                            >
                              <div className="font-semibold text-[var(--c-ink)]">
                                {pl.name}{' '}
                                <span className={pl.complete ? 'text-[var(--c-emerald)]' : 'text-[var(--c-muted)]'}>
                                  · {pl.complete ? 'Active' : 'Incomplete'}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11px]">{pl.meaning}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
