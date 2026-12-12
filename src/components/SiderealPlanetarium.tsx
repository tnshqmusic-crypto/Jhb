import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Compass, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useBirthProfile } from '../context/BirthProfileContext';
import {
  G7,
  G9,
  NK,
  PC,
  PN,
  PN_HI,
  PlanetKey,
  SG,
  SS,
} from '../engine/astroData';
import {
  calcChart,
  formatDeg,
  getNakshatraInfo,
  planetState,
  rv,
} from '../engine/astrology';
import { ZODIAC_PATHS } from './ZodiacIcons';

const PLANET_RADII: Record<PlanetKey, number> = {
  Mo: 82,
  Me: 100,
  Ve: 118,
  Su: 136,
  Ma: 154,
  Ju: 172,
  Sa: 190,
  Ra: 206,
  Ke: 206,
};

const PLANET_SIZES: Record<PlanetKey, number> = {
  Mo: 5.5,
  Me: 4.5,
  Ve: 6,
  Su: 8.5,
  Ma: 5.6,
  Ju: 8.2,
  Sa: 7,
  Ra: 5.2,
  Ke: 5.2,
};

const NAK_LORDS: PlanetKey[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'];

// Vedic special aspects (houses counted from occupied sign, inclusive)
function getVedicAspectSigns(k: PlanetKey, signIdx: number): number[] {
  const offsets: number[] = [6]; // 7th aspect for all
  if (k === 'Ma') offsets.push(3, 7); // 4th & 8th
  if (k === 'Ju' || k === 'Ra' || k === 'Ke') offsets.push(4, 8); // 5th & 9th
  if (k === 'Sa') offsets.push(2, 9); // 3rd & 10th
  return Array.from(new Set(offsets.map((o) => (signIdx + o) % 12)));
}

// Gandanta: within 3°20' of Water->Fire sign junctions (0°, 120°, 240°)
function isGandanta(lon: number): boolean {
  const l = rv(lon);
  return [0, 120, 240].some((j) => {
    const d = Math.min(Math.abs(l - j), 360 - Math.abs(l - j));
    return d <= 3.3334;
  });
}

function angularDiff(a: number, b: number): number {
  const d = Math.abs(rv(a) - rv(b));
  return Math.min(d, 360 - d);
}

const SPEED_OPTIONS = [
  { label: '1d/s', daysPerSec: 1 },
  { label: '15d/s', daysPerSec: 15 },
  { label: '1mo/s', daysPerSec: 30.44 },
  { label: '6mo/s', daysPerSec: 182.6 },
];

export function SiderealPlanetarium() {
  const { profile } = useBirthProfile();
  const [dayOffset, setDayOffset] = useState(0); // days from today
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(2); // 1mo/s default
  const [selected, setSelected] = useState<PlanetKey>('Ju');
  const [showAspects, setShowAspects] = useState(true);
  const [showGandanta, setShowGandanta] = useState(true);
  const [natalDob, setNatalDob] = useState(() => profile.dob || '');

  useEffect(() => {
    if (profile.dob && profile.dob !== natalDob) {
      setNatalDob(profile.dob);
    }
  }, [profile.dob]);

  const baseNow = useMemo(() => {
    const d = new Date();
    d.setUTCHours(6, 30, 0, 0);
    return d.getTime();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setDayOffset((prev) => {
        const next = prev + dt * SPEED_OPTIONS[speedIdx].daysPerSec;
        if (next > 9125) return -9125;
        if (next < -9125) return 9125;
        return next;
      });
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [playing, speedIdx]);

  const targetMs = baseNow + dayOffset * 864e5;
  const targetDateLabel = useMemo(
    () =>
      new Date(targetMs).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    [targetMs]
  );

  const sky = useMemo(() => calcChart(targetMs, 26.91, 75.79), [targetMs]);

  const natalSky = useMemo(() => {
    if (!natalDob) return null;
    const [y, m, d] = natalDob.split('-').map(Number);
    if (!y || !m || !d) return null;
    return calcChart(Date.UTC(y, m - 1, d, 6, 30), 26.91, 75.79);
  }, [natalDob]);

  const selectedLon = sky.sid[selected];
  const selectedSign = Math.floor(selectedLon / 30);
  const selectedNk = getNakshatraInfo(selectedLon);
  const selectedStates = planetState(selected, sky.sid, sky.retro);
  const selectedInGandanta = isGandanta(selectedLon);
  const aspectSigns = useMemo(() => getVedicAspectSigns(selected, selectedSign), [selected, selectedSign]);

  // Closest neighbor & Graha Yuddha (true planets Ma, Me, Ju, Ve, Sa within 1°)
  const { grahaYuddhas, closestPair } = useMemo(() => {
    const wars: Array<{ a: PlanetKey; b: PlanetKey; sep: number }> = [];
    const warPlanets: PlanetKey[] = ['Ma', 'Me', 'Ju', 'Ve', 'Sa'];
    for (let i = 0; i < warPlanets.length; i++) {
      for (let j = i + 1; j < warPlanets.length; j++) {
        const a = warPlanets[i];
        const b = warPlanets[j];
        const sep = angularDiff(sky.sid[a], sky.sid[b]);
        if (sep <= 1.0) wars.push({ a, b, sep });
      }
    }

    let best: { other: PlanetKey; sep: number } | null = null;
    for (const k of G9) {
      if (k === selected) continue;
      const sep = angularDiff(sky.sid[selected], sky.sid[k]);
      if (!best || sep < best.sep) best = { other: k, sep };
    }
    return { grahaYuddhas: wars, closestPair: best };
  }, [sky, selected]);

  const jumpToYear = (year: number) => {
    setPlaying(false);
    const ms = Date.UTC(year, 0, 15, 6, 30);
    setDayOffset(Math.max(-9125, Math.min(9125, Math.round((ms - baseNow) / 864e5))));
  };

  return (
    <section id="planetarium-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24 overflow-hidden">
      {/* Subtle deep-space spotlight behind planetarium */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(78,52,132,0.16)_0%,rgba(227,188,102,0.06)_38%,transparent_72%)]"
      />

      <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.22em] text-[var(--c-gold)]">
              <Compass className="h-3.5 w-3.5" />
              Interactive Sidereal Observatory
            </p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.8vw,3.3rem)] font-medium leading-[1.08] text-[var(--c-ink)]">
              Walk through 50 years of Vedic skies
            </h2>
            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--c-muted)]">
              Scrub time forward or backward, toggle glowing Vedic Drishti aspect rays, spot rare Planetary Wars
              (Graha Yuddha) and Gandanta knots, or overlay your own birth date onto the live sky.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowAspects((v) => !v)}
              className={`rounded-lg border px-3.5 py-2 font-medium transition-colors whitespace-nowrap ${
                showAspects
                  ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                  : 'border-[var(--c-line)] bg-[var(--c-surface)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
              }`}
            >
              Drishti Rays: {showAspects ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowGandanta((v) => !v)}
              className={`rounded-lg border px-3.5 py-2 font-medium transition-colors whitespace-nowrap ${
                showGandanta
                  ? 'border-[var(--c-amber)]/35 bg-[var(--c-amber-soft)] text-[var(--c-amber)]'
                  : 'border-[var(--c-line)] bg-[var(--c-surface)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
              }`}
            >
              Gandanta Knots
            </button>
          </div>
        </div>

        {/* Time-Travel Control Deck */}
        <div className="mt-8 rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] backdrop-blur-md p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2 text-xs font-semibold text-[#1E1404] hover:brightness-105 whitespace-nowrap"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Pause Sky' : 'Time-Lapse'}
              </button>

              <div className="flex rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-0.5 text-[11px]">
                {SPEED_OPTIONS.map((sp, i) => (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => setSpeedIdx(i)}
                    className={`rounded-md px-2.5 py-1.5 font-mono-tabular transition-colors ${
                      speedIdx === i ? 'bg-[var(--c-gold-soft)] text-[var(--c-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setDayOffset(0);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--c-line)] px-3 py-2 text-xs text-[var(--c-body)] hover:border-[var(--c-gold)] hover:text-[var(--c-gold)]"
              >
                <RotateCcw className="h-3 w-3" />
                Today
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono-tabular text-sm font-semibold text-[var(--c-ink)] mr-1">
                {targetDateLabel}
              </span>
              {[
                { label: '2000', fn: () => jumpToYear(2000) },
                { label: '+1 Yr', fn: () => { setPlaying(false); setDayOffset((d) => Math.min(9125, d + 365)); } },
                { label: '2030', fn: () => jumpToYear(2030) },
                { label: '2040', fn: () => jumpToYear(2040) },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={b.fn}
                  className="rounded-md border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-2.5 py-1.5 font-mono-tabular text-[11px] text-[var(--c-body)] hover:border-[var(--c-gold)] hover:text-[var(--c-gold)]"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="font-mono-tabular text-[10px] text-[var(--c-muted)] shrink-0">−25 yrs</span>
            <input
              type="range"
              aria-label="Scrub planetary date across 50 years"
              min={-9125}
              max={9125}
              step={1}
              value={Math.round(dayOffset)}
              onChange={(e) => {
                setPlaying(false);
                setDayOffset(Number(e.target.value));
              }}
              className="w-full accent-[#E3BC66] cursor-pointer"
            />
            <span className="font-mono-tabular text-[10px] text-[var(--c-muted)] shrink-0">+25 yrs</span>
          </div>
        </div>

        {/* Main Observatory Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.12fr_0.88fr] items-center">
          {/* Interactive SVG Planetarium Wheel */}
          <div className="sky-portal relative mx-auto w-full max-w-[560px] rounded-[32px] border border-[#E6C26E]/35 p-4 sm:p-6">
            <svg
              viewBox="-48 -48 496 496"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Interactive live sidereal planetary observatory"
            >
              <defs>
                <radialGradient id="planetariumCore" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#1D2C5C" stopOpacity="0.82" />
                  <stop offset="52%" stopColor="#0D1530" stopOpacity="0.88" />
                  <stop offset="86%" stopColor="#2C2358" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#0A1024" stopOpacity="0" />
                </radialGradient>
                <filter id="starGlow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="3.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Cosmic Dome Background */}
              <circle cx={200} cy={200} r={236} fill="url(#planetariumCore)" />
              <circle cx={200} cy={200} r={236} fill="none" stroke="#E3BC66" strokeOpacity={0.28} strokeWidth={1} />
              <circle cx={200} cy={200} r={212} fill="none" stroke="#E3BC66" strokeOpacity={0.18} strokeWidth={0.8} />

              {/* 27 Nakshatra Sector Ticks */}
              {Array.from({ length: 27 }, (_, i) => {
                const a1 = (i * (360 / 27) * Math.PI) / 180;
                const isMoonNk = i === getNakshatraInfo(sky.sid.Mo).index;
                return (
                  <g key={`nk-${i}`}>
                    <line
                      x1={200 + 212 * Math.sin(a1)}
                      y1={200 - 212 * Math.cos(a1)}
                      x2={200 + 220 * Math.sin(a1)}
                      y2={200 - 220 * Math.cos(a1)}
                      stroke={isMoonNk ? '#DCE3F0' : '#E3BC66'}
                      strokeOpacity={isMoonNk ? 0.95 : 0.28}
                      strokeWidth={isMoonNk ? 1.8 : 0.7}
                    />
                  </g>
                );
              })}

              {/* 12 Rashi Sector Dividers & Highlighted Aspect Sectors */}
              {Array.from({ length: 12 }, (_, i) => {
                const a1 = (i * 30 * Math.PI) / 180;
                const aMid = ((i * 30 + 15) * Math.PI) / 180;
                const a2 = ((i + 1) * 30 * Math.PI) / 180;
                const isAspected = showAspects && aspectSigns.includes(i);
                const isSelectedSign = i === selectedSign;
                const arcR = 224;
                const x1 = 200 + arcR * Math.sin(a1);
                const y1 = 200 - arcR * Math.cos(a1);
                const x2 = 200 + arcR * Math.sin(a2);
                const y2 = 200 - arcR * Math.cos(a2);
                return (
                  <g key={`sign-${i}`}>
                    {(isAspected || isSelectedSign) && (
                      <path
                        d={`M 200 200 L ${200 + 212 * Math.sin(a1)} ${200 - 212 * Math.cos(a1)} A 212 212 0 0 1 ${200 + 212 * Math.sin(a2)} ${200 - 212 * Math.cos(a2)} Z`}
                        fill={isSelectedSign ? PC[selected] : '#E3BC66'}
                        fillOpacity={isSelectedSign ? 0.08 : 0.045}
                      />
                    )}
                    <line
                      x1={200 + 70 * Math.sin(a1)}
                      y1={200 - 70 * Math.cos(a1)}
                      x2={200 + 236 * Math.sin(a1)}
                      y2={200 - 236 * Math.cos(a1)}
                      stroke="#E3BC66"
                      strokeOpacity={0.14}
                      strokeWidth={0.75}
                    />
                    <g
                      transform={`translate(${200 + 224 * Math.sin(aMid)} ${200 - 224 * Math.cos(aMid)}) scale(0.62) translate(-12 -12)`}
                      fill="none"
                      stroke={isSelectedSign ? '#FFF1C2' : '#E3BC66'}
                      strokeOpacity={isSelectedSign ? 1 : 0.72}
                      strokeWidth={1.85}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      dangerouslySetInnerHTML={{ __html: ZODIAC_PATHS[i] }}
                    />
                    {isAspected && (
                      <path
                        d={`M ${x1} ${y1} A ${arcR} ${arcR} 0 0 1 ${x2} ${y2}`}
                        fill="none"
                        stroke={PC[selected]}
                        strokeOpacity={0.55}
                        strokeWidth={2}
                      />
                    )}
                  </g>
                );
              })}

              {/* Gandanta Water-Fire Karmic Knots */}
              {showGandanta &&
                [0, 120, 240].map((deg) => {
                  const sRad = ((deg - 3.33) * Math.PI) / 180;
                  const eRad = ((deg + 3.33) * Math.PI) / 180;
                  return (
                    <path
                      key={`gand-${deg}`}
                      d={`M ${200 + 212 * Math.sin(sRad)} ${200 - 212 * Math.cos(sRad)} A 212 212 0 0 1 ${200 + 212 * Math.sin(eRad)} ${200 - 212 * Math.cos(eRad)}`}
                      fill="none"
                      stroke="#F5B971"
                      strokeWidth={5}
                      strokeOpacity={0.62}
                      strokeLinecap="round"
                    />
                  );
                })}

              {/* Rahu - Ketu Nodal Axis */}
              {(() => {
                const rAng = (sky.sid.Ra * Math.PI) / 180;
                const kAng = (sky.sid.Ke * Math.PI) / 180;
                return (
                  <line
                    x1={200 + 206 * Math.sin(rAng)}
                    y1={200 - 206 * Math.cos(rAng)}
                    x2={200 + 206 * Math.sin(kAng)}
                    y2={200 - 206 * Math.cos(kAng)}
                    stroke="#B39DD6"
                    strokeOpacity={0.35}
                    strokeWidth={1.1}
                    strokeDasharray="4 6"
                  />
                );
              })()}

              {/* Glowing Vedic Aspect Rays from Selected Planet */}
              {showAspects && (() => {
                const selAng = (selectedLon * Math.PI) / 180;
                const sx = 200 + PLANET_RADII[selected] * Math.sin(selAng);
                const sy = 200 - PLANET_RADII[selected] * Math.cos(selAng);
                return aspectSigns.map((signIdx) => {
                  const midAng = ((signIdx * 30 + 15) * Math.PI) / 180;
                  const ex = 200 + 210 * Math.sin(midAng);
                  const ey = 200 - 210 * Math.cos(midAng);
                  return (
                    <line
                      key={`ray-${signIdx}`}
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke={PC[selected]}
                      strokeOpacity={0.5}
                      strokeWidth={1.2}
                      strokeDasharray="3 5"
                    />
                  );
                });
              })()}

              {/* Concentric Orbits */}
              {G7.map((k) => (
                <circle
                  key={`orb-${k}`}
                  cx={200}
                  cy={200}
                  r={PLANET_RADII[k]}
                  fill="none"
                  stroke={selected === k ? PC[k] : '#E3BC66'}
                  strokeOpacity={selected === k ? 0.5 : 0.14}
                  strokeWidth={selected === k ? 1.2 : 0.7}
                  strokeDasharray={selected === k ? 'none' : '2 6'}
                />
              ))}

              {/* Optional Natal Sky Overlay Markers (Cyan Diamonds!) */}
              {natalSky &&
                G9.map((k) => {
                  const ang = (natalSky.sid[k] * Math.PI) / 180;
                  const r = Math.min(206, PLANET_RADII[k]);
                  const nx = 200 + r * Math.sin(ang);
                  const ny = 200 - r * Math.cos(ang);
                  return (
                    <g key={`nat-${k}`} transform={`translate(${nx} ${ny}) rotate(45)`}>
                      <rect
                        x={-4}
                        y={-4}
                        width={8}
                        height={8}
                        fill="#0A1720"
                        stroke="#72D5FF"
                        strokeWidth={1.3}
                      />
                    </g>
                  );
                })}

              {/* All 9 Live Sidereal Planets */}
              {G9.map((k) => {
                const lon = sky.sid[k];
                const ang = (lon * Math.PI) / 180;
                const r = PLANET_RADII[k];
                const px = 200 + r * Math.sin(ang);
                const py = 200 - r * Math.cos(ang);
                const isActive = selected === k;
                const isG = isGandanta(lon);
                return (
                  <g
                    key={`p-${k}`}
                    transform={`translate(${px} ${py})`}
                    onClick={() => setSelected(k)}
                    className="cursor-pointer"
                  >
                    {(isActive || isG) && (
                      <circle
                        r={PLANET_SIZES[k] + (isActive ? 7 : 4.5)}
                        fill={isG ? '#F5B971' : PC[k]}
                        fillOpacity={isActive ? 0.22 : 0.16}
                        stroke={isG ? '#F5B971' : PC[k]}
                        strokeWidth={0.9}
                      />
                    )}
                    <circle
                      r={PLANET_SIZES[k] + (isActive ? 1.8 : 0)}
                      fill={PC[k]}
                      filter={isActive ? 'url(#starGlow)' : undefined}
                    />
                    <text
                      y={-PLANET_SIZES[k] - 6}
                      textAnchor="middle"
                      fill={isActive ? '#FFF8EA' : '#D5CBB8'}
                      fontSize={isActive ? 10.5 : 8.5}
                      fontWeight={isActive ? 700 : 500}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {k}{sky.retro[k] && k !== 'Ra' && k !== 'Ke' ? '®' : ''}
                    </text>
                    <circle r={16} fill="transparent" />
                  </g>
                );
              })}

              {/* Earth Center Medallion */}
              <circle cx={200} cy={200} r={54} fill="#0B132C" stroke="#E3BC66" strokeOpacity={0.38} strokeWidth={1} />
              <text
                x={200}
                y={188}
                textAnchor="middle"
                fill="#E3BC66"
                fontSize={9}
                letterSpacing="1.8"
                fontFamily="JetBrains Mono, monospace"
              >
                LAHIRI
              </text>
              <text
                x={200}
                y={204}
                textAnchor="middle"
                fill="#FFF8EA"
                fontSize={12}
                fontFamily="JetBrains Mono, monospace"
              >
                {sky.ay.toFixed(2)}°
              </text>
              <text
                x={200}
                y={220}
                textAnchor="middle"
                fill="#DCE3F0"
                fontSize={8.2}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                ☾ {NK[getNakshatraInfo(sky.sid.Mo).index]}
              </text>
            </svg>
          </div>

          {/* Right Live Telemetry & Rare Sky Alerts */}
          <div className="space-y-4">
            {/* Planet Selector Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-2">
              {G9.map((k) => {
                const active = selected === k;
                const sign = Math.floor(sky.sid[k] / 30);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelected(k)}
                    className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-all ${
                      active
                        ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                        : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[var(--c-ink)]">{PN[k]}</span>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: PC[k] }}
                      />
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-[var(--c-muted)]">
                      {SG[sign].slice(0, 3)} {formatDeg(sky.sid[k]).split('°')[0]}°
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Planet Deep Readout */}
            <motion.div
              key={`${selected}-${Math.floor(dayOffset)}`}
              initial={{ opacity: 0.75 }}
              animate={{ opacity: 1 }}
              className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 space-y-3.5"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--c-line)] pb-3">
                <div>
                  <div className="text-[11px] font-medium tracking-[0.16em] text-[var(--c-gold)]">
                    {targetDateLabel} · Sidereal Telemetry
                  </div>
                  <h3 className="mt-0.5 font-display text-3xl text-[var(--c-ink)]">
                    {PN[selected]} <span className="text-[var(--c-gold)]">({PN_HI[selected]})</span>
                  </h3>
                </div>
                <div className="font-mono-tabular text-lg font-semibold text-[var(--c-ink)]">
                  {formatDeg(selectedLon)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[var(--c-muted)]">Rashi (Sign)</span>
                  <div className="mt-0.5 font-semibold text-[var(--c-ink)]">
                    {SG[selectedSign]} ({SS[selectedSign]})
                  </div>
                </div>
                <div>
                  <span className="text-[var(--c-muted)]">Nakshatra &amp; Pada</span>
                  <div className="mt-0.5 font-semibold text-[var(--c-ink)]">
                    {selectedNk.name} · P{selectedNk.pada}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--c-muted)]">Nakshatra Lord</span>
                  <div className="mt-0.5 text-[var(--c-body)]">
                    {PN[NAK_LORDS[selectedNk.index % 9]]}
                  </div>
                </div>
                <div>
                  <span className="text-[var(--c-muted)]">Dignity &amp; Motion</span>
                  <div className="mt-0.5 text-[var(--c-gold)] font-medium">
                    {selectedStates.length
                      ? selectedStates.map((s) => ({ Ex: 'Exalted', Db: 'Debilitated', Own: 'Own Sign', R: 'Retrograde', Cb: 'Combust' }[s])).join(' · ')
                      : 'Direct · Neutral'}
                  </div>
                </div>
              </div>

              <div className="border-t border-[var(--c-line)] pt-3 text-xs space-y-1.5 text-[var(--c-body)]">
                <div>
                  <strong className="text-[var(--c-ink)]">Drishti (Aspects):</strong>{' '}
                  {aspectSigns.map((s) => SG[s]).join(', ')}
                </div>
                {closestPair && (
                  <div>
                    <strong className="text-[var(--c-ink)]">Closest Conjunction:</strong>{' '}
                    {PN[closestPair.other]} ({closestPair.sep.toFixed(2)}° apart)
                  </div>
                )}
                {selectedInGandanta && (
                  <div className="text-[var(--c-amber)] font-medium">
                    ⚠ Crossing Gandanta (water-to-fire karmic knot) — heightened spiritual intensity &amp; careful pivots.
                  </div>
                )}
              </div>
            </motion.div>

            {/* Rare Planetary War Alert (if active on selected date) */}
            {grahaYuddhas.length > 0 && (
              <div className="rounded-xl border border-[var(--c-amber)]/35 bg-[var(--c-amber-soft)] p-4 text-xs">
                <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-amber)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Rare Graha Yuddha (Planetary War) Detected
                </div>
                <p className="mt-1 text-[var(--c-body)]">
                  {grahaYuddhas.map((w) => `${PN[w.a]} & ${PN[w.b]} (${w.sep.toFixed(2)}°)`).join(' · ')} are locked within 1° of each other on {targetDateLabel}.
                </p>
              </div>
            )}

            {/* Personal Natal Overlay Input */}
            <div className="rounded-xl border border-[#1E6E9E]/28 bg-[var(--c-surface)] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#1A6594]">Compare With Your Birth Sky</span>
                {natalDob && (
                  <button
                    type="button"
                    onClick={() => setNatalDob('')}
                    className="text-[11px] text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <input
                  type="date"
                  value={natalDob}
                  onChange={(e) => setNatalDob(e.target.value)}
                  className="flex-1 rounded-lg border border-[#1E6E9E]/35 bg-[var(--c-surface-soft)] px-3 py-2 text-xs font-mono-tabular text-[var(--c-ink)] focus:border-[#72D5FF] focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--c-muted)]">
                Cyan diamonds mark your natal planets on the wheel so you can watch transits align as you scrub time.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
