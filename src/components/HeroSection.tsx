import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Compass, Mail, Sparkles } from 'lucide-react';
import { buildMailtoLink, CFG, formatINR } from '../config/vedastro';
import { useBirthProfile } from '../context/BirthProfileContext';
import { useLanguage } from '../context/LanguageContext';
import { G7, NUMEROLOGY_MEANINGS, PC, PN, PN_HI, PlanetKey, SG, SS } from '../engine/astroData';
import { computeNumerology, formatDeg, getNakshatraInfo, siderealAt } from '../engine/astrology';
import { ZODIAC_PATHS } from './ZodiacIcons';

const ORBIT_SPEC: Array<{ key: PlanetKey; radius: number; size: number }> = [
  { key: 'Mo', radius: 88, size: 5.5 },
  { key: 'Me', radius: 108, size: 4.8 },
  { key: 'Ve', radius: 128, size: 6 },
  { key: 'Su', radius: 148, size: 8.5 },
  { key: 'Ma', radius: 166, size: 5.6 },
  { key: 'Ju', radius: 184, size: 8.2 },
  { key: 'Sa', radius: 200, size: 7.2 },
];

interface HeroSectionProps {
  onQuickDobToKundli: (dob: string) => void;
}

export function HeroSection({ onQuickDobToKundli }: HeroSectionProps) {
  const { profile, updateProfile } = useBirthProfile();
  const { t } = useLanguage();
  const [activePlanet, setActivePlanet] = useState<PlanetKey>('Ju');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [quickDob, setQuickDob] = useState(() => profile.dob || '');

  useEffect(() => {
    if (profile.dob && profile.dob !== quickDob) setQuickDob(profile.dob);
  }, [profile.dob]);

  const liveSky = useMemo(() => {
    const now = Date.now();
    return G7.reduce(
      (acc, k) => {
        const lon = siderealAt(k, now);
        const sign = Math.floor(lon / 30);
        const nk = getNakshatraInfo(lon);
        acc[k] = { lon, sign, nk };
        return acc;
      },
      {} as Record<PlanetKey, { lon: number; sign: number; nk: ReturnType<typeof getNakshatraInfo> }>
    );
  }, []);

  const snapshot = useMemo(() => {
    if (!quickDob) return null;
    const num = computeNumerology(quickDob);
    if (!num) return null;
    const [y, m, d] = quickDob.split('-').map(Number);
    const noonUtc = Date.UTC(y, m - 1, d, 6, 30);
    const suLon = siderealAt('Su', noonUtc);
    const moLon = siderealAt('Mo', noonUtc);
    const suSign = Math.floor(suLon / 30);
    const moSign = Math.floor(moLon / 30);
    const moNk = getNakshatraInfo(moLon);
    return { num, suSign, moSign, moNk };
  }, [quickDob]);

  const currentInfo = liveSky[activePlanet] || liveSky.Ju;

  return (
    <section id="hero-section" className="relative pt-10 pb-12 md:pt-14 md:pb-16">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
          {/* Left Clean Editorial Proposition */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="mb-4 text-xs font-semibold tracking-[0.22em] text-[var(--c-gold)] uppercase">
              {t('hero_eyebrow')}
            </p>

            <h1 className="font-display gold-text text-[clamp(2.7rem,5.5vw,4.6rem)] font-medium leading-[1.04] tracking-[-0.015em] max-w-[14ch]">
              {t('hero_title')}
            </h1>

            <p className="mt-5 max-w-[52ch] text-[16px] leading-[1.7] text-[var(--c-body)]">
              {t('hero_subtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#kundli-section"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-6 py-3.5 text-sm font-semibold text-[#1E1404] shadow-[0_12px_30px_-12px_rgba(154,108,24,0.45)] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                {t('hero_cta_kundli')}
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href="#academy-section"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface)] px-5 py-3.5 text-sm font-semibold text-[var(--c-ink)] transition-colors duration-150 hover:border-[var(--c-gold)] hover:text-[var(--c-gold)] whitespace-nowrap shrink-0"
              >
                <Compass className="h-4 w-4 text-[var(--c-gold)]" />
                {t('hero_cta_learn')}
              </a>

              <a
                href={buildMailtoLink(
                  'Consultation Inquiry — Vedastro',
                  'Namaste Vedastro,\n\nI have a quick question before booking a reading:\n\n'
                )}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-sm text-[var(--c-muted)] underline-offset-4 transition-colors hover:text-[var(--c-gold)] hover:underline whitespace-nowrap shrink-0"
              >
                <Mail className="h-4 w-4" />
                {CFG.email}
              </a>
            </div>

            <p className="mt-5 text-xs text-[var(--c-muted)]">
              Instant Kundli Report {formatINR(CFG.chartPrice)}
              <span aria-hidden="true" className="mx-2 opacity-50">·</span>
              Complete Bundle {formatINR(CFG.bundlePrice)}
              <span aria-hidden="true" className="mx-2 opacity-50">·</span>
              100% browser-private
            </p>
          </motion.div>

          {/* Right: Deep-Space Royal Sapphire Observatory Glass Portal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width - 0.5;
              const ny = (e.clientY - rect.top) / rect.height - 0.5;
              setTilt({ x: ny * -7, y: nx * 7 });
            }}
            onMouseLeave={() => setTilt({ x: 0, y: 0 })}
            className="relative perspective-1000"
          >
            <div
              className="sky-portal relative mx-auto max-w-[465px] rounded-[28px] border border-[#E3BC66]/35 p-5 sm:p-6 transition-transform duration-300 ease-out"
              style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
            >
              <div className="flex items-center justify-between text-[11px] font-medium text-[#CBD5F0] mb-2">
                <span className="tracking-[0.14em] uppercase text-[#E6C26E]">Live Observatory</span>
                <span className="font-mono-tabular text-[#CBD5F0]">Sidereal · Lahiri</span>
              </div>

              <svg
                viewBox="-36 -36 472 472"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="Interactive live Navagraha astrolabe"
              >
                <defs>
                  <radialGradient id="astro-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#E6C26E" stopOpacity="0.22" />
                    <stop offset="55%" stopColor="#5C3EA8" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#0E1836" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <circle cx={200} cy={200} r={206} fill="url(#astro-glow)" />

                {/* Fine brass degree tick ring */}
                <g opacity={0.45}>
                  {Array.from({ length: 72 }, (_, i) => {
                    const ang = (i * 5 * Math.PI) / 180;
                    const inner = i % 6 === 0 ? 202 : 207;
                    const outer = 212;
                    return (
                      <line
                        key={i}
                        x1={200 + inner * Math.sin(ang)}
                        y1={200 - inner * Math.cos(ang)}
                        x2={200 + outer * Math.sin(ang)}
                        y2={200 - outer * Math.cos(ang)}
                        stroke="#E6C26E"
                        strokeWidth={i % 6 === 0 ? 1.25 : 0.65}
                      />
                    );
                  })}
                </g>

                {/* Outer slow-rotating zodiac ring */}
                <g className="animate-slow-spin" style={{ transformOrigin: '200px 200px' }}>
                  <circle cx={200} cy={200} r={224} fill="none" stroke="#E6C26E" strokeOpacity={0.34} strokeWidth={1} strokeDasharray="2 6" />
                  {Array.from({ length: 12 }, (_, i) => {
                    const a = (i * 30 * Math.PI) / 180;
                    const x = 200 + 224 * Math.sin(a);
                    const y = 200 - 224 * Math.cos(a);
                    return (
                      <g
                        key={i}
                        transform={`translate(${x} ${y}) scale(0.72) translate(-12 -12)`}
                        fill="none"
                        stroke="#F4D98D"
                        strokeOpacity={0.9}
                        strokeWidth={1.85}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        dangerouslySetInnerHTML={{ __html: ZODIAC_PATHS[i] }}
                      />
                    );
                  })}
                </g>

                {/* Orbits & live planets */}
                {ORBIT_SPEC.map((spec) => {
                  const pos = liveSky[spec.key];
                  const angleRad = (pos.lon * Math.PI) / 180;
                  const px = 200 + spec.radius * Math.sin(angleRad);
                  const py = 200 - spec.radius * Math.cos(angleRad);
                  const isActive = activePlanet === spec.key;
                  return (
                    <g key={spec.key}>
                      <circle
                        cx={200}
                        cy={200}
                        r={spec.radius}
                        fill="none"
                        stroke={isActive ? '#F4D98D' : 'rgba(230,194,110,0.22)'}
                        strokeWidth={isActive ? 1.3 : 0.75}
                        strokeDasharray={isActive ? 'none' : '2 5'}
                      />
                      <g
                        transform={`translate(${px} ${py})`}
                        onMouseEnter={() => setActivePlanet(spec.key)}
                        onClick={() => setActivePlanet(spec.key)}
                        className="cursor-pointer"
                      >
                        {isActive && (
                          <circle r={spec.size + 8} fill={PC[spec.key]} fillOpacity={0.26} stroke={PC[spec.key]} strokeWidth={1} />
                        )}
                        <circle r={spec.size + (isActive ? 2.2 : 0)} fill={PC[spec.key]} />
                        <circle r={17} fill="transparent" />
                      </g>
                    </g>
                  );
                })}

                {/* Center Kundli emblem */}
                <g transform="translate(136 136) scale(0.32)">
                  <rect x={10} y={10} width={380} height={380} fill="#0B132C" fillOpacity={0.92} stroke="#E6C26E" strokeWidth={4} />
                  <path d="M10 10L390 390M390 10L10 390" stroke="#E6C26E" strokeOpacity={0.48} strokeWidth={3} />
                  <path d="M200 10L390 200L200 390L10 200Z" fill="#E6C26E" fillOpacity={0.12} stroke="#E6C26E" strokeWidth={4} />
                  <text x={200} y={236} textAnchor="middle" fill="#F4D98D" fontSize={108} fontFamily="Cormorant Garamond, Georgia, serif">
                    ॐ
                  </text>
                </g>
              </svg>

              {/* Crisp Readout inside the Glass Portal */}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-white/10 bg-[#0A1128]/70 px-3 py-2 text-center text-xs text-[#CBD5F0]">
                <span className="font-semibold text-[#F4D98D]">
                  {PN[activePlanet]} ({PN_HI[activePlanet]})
                </span>
                <span className="opacity-40">·</span>
                <span>{SG[currentInfo.sign]} ({SS[currentInfo.sign]})</span>
                <span className="opacity-40">·</span>
                <span className="font-mono-tabular text-white">{formatDeg(currentInfo.lon)}</span>
                <span className="opacity-40">·</span>
                <span>{currentInfo.nk.name}</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Guided 5-Stop Explorer Strip (Eliminates overwhelm!) */}
        <div
          id="explorer-bar"
          className="mt-10 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
        >
          {[
            { num: '01', label: t('explorer_1'), sub: t('explorer_1_sub'), href: '#planetarium-section' },
            { num: '02', label: t('explorer_2'), sub: t('explorer_2_sub'), href: '#kundli-section' },
            { num: '03', label: t('explorer_3'), sub: t('explorer_3_sub'), href: '#academy-section' },
            { num: '04', label: t('explorer_4'), sub: t('explorer_4_sub'), href: '#match-section' },
            { num: '05', label: t('explorer_5'), sub: t('explorer_5_sub'), href: '#rare-vault-section' },
          ].map((item) => (
            <a
              key={item.num}
              href={item.href}
              className="group flex items-center gap-3 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] px-4 py-3 transition-all hover:border-[var(--c-gold)] hover:-translate-y-0.5"
            >
              <span className="font-mono-tabular text-xs font-semibold text-[var(--c-gold)]">{item.num}</span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--c-ink)] group-hover:text-[var(--c-gold)] truncate">
                  {item.label}
                </div>
                <div className="text-[11px] text-[var(--c-muted)] truncate">{item.sub}</div>
              </div>
            </a>
          ))}
        </div>

        {/* Instant 2-Second Cosmic Snapshot Bar */}
        <div className="mt-5 rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-5 shadow-[var(--c-shadow)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--c-gold)] whitespace-nowrap">
                <Sparkles className="h-4 w-4" />
                {t('snapshot_label')}
              </div>
              <input
                type="date"
                aria-label="Enter birth date for instant snapshot"
                value={quickDob}
                onChange={(e) => {
                  const v = e.target.value;
                  setQuickDob(v);
                  if (v) updateProfile({ dob: v });
                }}
                className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface-soft)] px-3.5 py-2 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
              />
            </div>

            {!snapshot ? (
              <p className="text-xs text-[var(--c-muted)]">{t('snapshot_hint')}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <span>
                  <span className="text-[var(--c-muted)]">Sun: </span>
                  <strong className="text-[var(--c-ink)]">{SG[snapshot.suSign]}</strong>
                </span>
                <span>
                  <span className="text-[var(--c-muted)]">Moon: </span>
                  <strong className="text-[var(--c-ink)]">{SG[snapshot.moSign]} ({snapshot.moNk.name})</strong>
                </span>
                <span>
                  <span className="text-[var(--c-muted)]">Mulank: </span>
                  <strong className="font-mono-tabular text-[var(--c-gold)]">{snapshot.num.mulank}</strong>
                  <span className="text-[var(--c-body)]"> · {NUMEROLOGY_MEANINGS[snapshot.num.mulank].archetype}</span>
                </span>
                <span>
                  <span className="text-[var(--c-muted)]">Life Path: </span>
                  <strong className="font-mono-tabular text-[var(--c-gold)]">{snapshot.num.bhagyank}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onQuickDobToKundli(quickDob)}
                  className="inline-flex items-center gap-1 rounded-md bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-3 py-1.5 text-xs font-semibold text-[#1E1404] hover:brightness-105 whitespace-nowrap"
                >
                  Full Kundli
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
