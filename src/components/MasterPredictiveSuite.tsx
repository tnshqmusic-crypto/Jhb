import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  Layers,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  DT,
  G7,
  HT,
  PC,
  PlanetKey,
  PN,
  SG,
  SGL,
  SS,
} from '../engine/astroData';
import {
  calcChart,
  ChartCalculation,
  DashaPeriod,
  formatDateShort,
  formatDeg,
  formatTimeLocal,
  getVargaSign,
  planetState,
  rv,
} from '../engine/astrology';
import {
  computeAshtakavarga,
  computeBhavaChalit,
  computeCharaDasha,
  computeJaiminiAndDignities,
  computeKpTable,
  computeMajorReturns,
  computeShadbala,
  computeVarshaphal,
  computeYoginiDasha,
  EVENT_GOALS,
  LifeGoalId,
  scanEventTimingWindows,
} from '../engine/predictiveEngine';
import { ChartToken, KundliChartSvg } from './KundliChartSvg';

type SuiteTab = 'timing' | 'rectify' | 'strength' | 'varsha' | 'kp';

interface MasterPredictiveSuiteProps {
  chart: ChartCalculation;
  birthUtcMs: number;
  lat: number;
  lon: number;
  tz: string;
  isDayBirth: boolean;
  mahadashas: DashaPeriod[];
  antardashas: DashaPeriod[];
  chartStyle: 'north' | 'south';
  onAskAstrologer?: (summary: string) => void;
}

function buildD1Tokens(c: ChartCalculation): ChartToken[][] {
  const base = Math.floor(rv(c.sid.As) / 30);
  const houses: ChartToken[][] = Array.from({ length: 12 }, () => []);
  houses[0].push({ k: 'As' });
  (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as PlanetKey[]).forEach((k) => {
    const h = (Math.floor(rv(c.sid[k]) / 30) - base + 12) % 12;
    houses[h].push({ k, r: Boolean(c.retro[k]) });
  });
  return houses;
}

export function MasterPredictiveSuite({
  chart,
  birthUtcMs,
  lat,
  lon,
  tz,
  isDayBirth,
  mahadashas,
  antardashas,
  chartStyle,
  onAskAstrologer,
}: MasterPredictiveSuiteProps) {
  const [subTab, setSubTab] = useState<SuiteTab>('timing');
  const [goalId, setGoalId] = useState<LifeGoalId>('career');
  const [selectedMahaIdx, setSelectedMahaIdx] = useState<number>(() => {
    const now = Date.now();
    const idx = mahadashas.findIndex((m) => now >= m[1] && now < m[2]);
    return idx >= 0 ? idx : 0;
  });
  const [deltaMin, setDeltaMin] = useState<number>(0);
  const currentCalYear = new Date().getUTCFullYear();
  const birthYear = new Date(birthUtcMs).getUTCFullYear();
  const [varshaYear, setVarshaYear] = useState<number>(Math.max(birthYear, currentCalYear));

  // Core classical predictive engines (memoized for instant responsiveness)
  const sav = useMemo(() => computeAshtakavarga(chart.sid), [chart.sid]);
  const shadbala = useMemo(() => computeShadbala(chart, birthUtcMs, isDayBirth), [chart, birthUtcMs, isDayBirth]);
  const bhavaRows = useMemo(() => computeBhavaChalit(chart.sid), [chart.sid]);
  const kpRows = useMemo(() => computeKpTable(chart.sid), [chart.sid]);
  const yogini = useMemo(() => computeYoginiDasha(chart.sid.Mo, birthUtcMs), [chart.sid.Mo, birthUtcMs]);
  const chara = useMemo(() => computeCharaDasha(chart.sid, birthUtcMs), [chart.sid, birthUtcMs]);
  const jaimini = useMemo(() => computeJaiminiAndDignities(chart.sid), [chart.sid]);
  const returns = useMemo(() => computeMajorReturns(birthUtcMs), [birthUtcMs]);

  const timingWindows = useMemo(
    () => scanEventTimingWindows(goalId, chart.sid, mahadashas, antardashas, sav.savByHouse, 60),
    [goalId, chart.sid, mahadashas, antardashas, sav.savByHouse]
  );

  const topWindows = useMemo(
    () =>
      [...timingWindows]
        .sort((a, b) => b.score - a.score)
        .filter((w, idx, arr) => arr.findIndex((x) => Math.abs(x.monthMs - w.monthMs) < 90 * 864e5) === idx)
        .slice(0, 4),
    [timingWindows]
  );

  const varsha = useMemo(
    () => computeVarshaphal(chart, birthUtcMs, lat, lon, varshaYear),
    [chart, birthUtcMs, lat, lon, varshaYear]
  );

  // Live ±30 min birth-time rectification calculation
  const baseAscSign = Math.floor(rv(chart.sid.As) / 30);
  const baseD9Asc = getVargaSign(9, rv(chart.sid.As));
  const baseD10Asc = getVargaSign(10, rv(chart.sid.As));
  const baseD60Asc = getVargaSign(60, rv(chart.sid.As));

  const scrubbed = useMemo(() => {
    const scUtc = birthUtcMs + deltaMin * 60000;
    const scChart = calcChart(scUtc, lat, lon);
    return {
      utc: scUtc,
      chart: scChart,
      d1: Math.floor(rv(scChart.sid.As) / 30),
      d9: getVargaSign(9, rv(scChart.sid.As)),
      d10: getVargaSign(10, rv(scChart.sid.As)),
      d60: getVargaSign(60, rv(scChart.sid.As)),
    };
  }, [birthUtcMs, deltaMin, lat, lon]);

  // Precompute minute boundary strip (-30..+30) showing exact D1 / D9 shift points
  const shiftMarkers = useMemo(() => {
    const d1Flips: number[] = [];
    const d9Flips: number[] = [];
    let prevD1 = Math.floor(rv(calcChart(birthUtcMs - 30 * 60000, lat, lon).sid.As) / 30);
    let prevD9 = getVargaSign(9, rv(calcChart(birthUtcMs - 30 * 60000, lat, lon).sid.As));
    for (let m = -29; m <= 30; m++) {
      const c = calcChart(birthUtcMs + m * 60000, lat, lon);
      const curD1 = Math.floor(rv(c.sid.As) / 30);
      const curD9 = getVargaSign(9, rv(c.sid.As));
      if (curD1 !== prevD1) d1Flips.push(m);
      if (curD9 !== prevD9) d9Flips.push(m);
      prevD1 = curD1;
      prevD9 = curD9;
    }
    return { d1Flips, d9Flips };
  }, [birthUtcMs, lat, lon]);

  const nowMs = Date.now();
  const ageNow = Math.max(0, (nowMs - birthUtcMs) / (365.25 * 864e5));
  const selectedMaha = mahadashas[selectedMahaIdx] || mahadashas[0];
  const shiftedCount = bhavaRows.filter((b) => b.shifted).length;

  const subTabs: Array<{ id: SuiteTab; label: string; icon: typeof Activity }> = [
    { id: 'timing', label: 'Timeline & Timing', icon: Activity },
    { id: 'rectify', label: 'Rectify ±30m', icon: Sliders },
    { id: 'strength', label: 'SAV & Shadbala', icon: Layers },
    { id: 'varsha', label: 'Varshaphal', icon: Sun },
    { id: 'kp', label: 'KP · Dashas · Jaimini', icon: Compass },
  ];

  // Filter mahadashas spanning ages 0..90 for the Life Chapter Ribbon
  const spanEndMs = birthUtcMs + 90 * 365.25 * 864e5;
  const ribbonDashas = mahadashas
    .map((m, idx) => ({ m, idx }))
    .filter(({ m }) => m[1] < spanEndMs && m[2] > birthUtcMs);

  const selectedGoal = EVENT_GOALS.find((g) => g.id === goalId)!;

  return (
    <div className="min-w-0 space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.18em] text-[var(--c-gold)] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Master Predictive Engine · Parashari · KP · Tajika · Jaimini
            </p>
            <p className="mt-1 text-xs text-[var(--c-body)]">
              Live classical cross-verification computed from your exact sidereal degrees (Lahiri ayanamsa).
            </p>
          </div>
          <span className="font-mono-tabular text-[11px] font-semibold text-[var(--c-emerald)]">
            SAV {sav.grandTotal}/337
          </span>
        </div>
      </div>

      {/* Sub-navigation swipe strip */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-[var(--c-gold)] bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]'
                  : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)] hover:border-[var(--c-line-gold)] hover:text-[var(--c-ink)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: LIFE CHAPTER TIMELINE & EVENT TIMING FINDER ================= */}
      {subTab === 'timing' && (
        <div className="min-w-0 space-y-6">
          {/* Ages 0-90 Interactive Mahadasha Ribbon */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
                  Life Chapter Timeline (Ages 0–90)
                </h4>
                <p className="mt-0.5 text-xs text-[var(--c-muted)]">
                  Tap any Mahadasha block to inspect past or future chapters · Current age: {ageNow.toFixed(1)} yrs
                </p>
              </div>
              <span className="font-mono-tabular text-[11px] text-[var(--c-gold)]">
                {birthYear} – {birthYear + 90}
              </span>
            </div>

            {/* Proportional Ribbon */}
            <div className="relative mt-5 overflow-x-auto no-scrollbar pb-2">
              <div className="relative min-w-[540px]">
                <div className="flex h-12 w-full overflow-hidden rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)]">
                  {ribbonDashas.map(({ m, idx }) => {
                    const startAge = Math.max(0, (m[1] - birthUtcMs) / (365.25 * 864e5));
                    const endAge = Math.min(90, (m[2] - birthUtcMs) / (365.25 * 864e5));
                    const widthPct = ((endAge - startAge) / 90) * 100;
                    const active = selectedMahaIdx === idx;
                    const isCurrent = nowMs >= m[1] && nowMs < m[2];
                    return (
                      <button
                        key={`${m[0]}-${idx}`}
                        type="button"
                        onClick={() => setSelectedMahaIdx(idx)}
                        style={{
                          width: `${Math.max(widthPct, 2)}%`,
                          backgroundColor: active ? `${PC[m[0]]}40` : `${PC[m[0]]}1C`,
                          borderRight: '1px solid var(--c-line)',
                        }}
                        className={`relative flex h-full flex-col items-center justify-center text-[10px] font-semibold transition-all ${
                          active ? 'ring-2 ring-inset ring-[var(--c-gold)]' : 'hover:brightness-110'
                        }`}
                        title={`${PN[m[0]]} Mahadasha (Age ${Math.round(startAge)}–${Math.round(endAge)})`}
                      >
                        <span className="text-[var(--c-ink)] font-mono-tabular">{m[0]}</span>
                        <span className="text-[9px] text-[var(--c-muted)] font-mono-tabular">
                          {Math.round(startAge)}–{Math.round(endAge)}
                        </span>
                        {isCurrent && (
                          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[var(--c-gold)]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* NOW marker needle */}
                {ageNow >= 0 && ageNow <= 90 && (
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 flex flex-col items-center"
                    style={{ left: `${(ageNow / 90) * 100}%`, transform: 'translateX(-50%)' }}
                  >
                    <div className="h-12 w-0.5 bg-[var(--c-gold-bright)] shadow-[0_0_8px_rgba(230,194,110,0.9)]" />
                    <span className="mt-1 rounded bg-[var(--c-gold-bright)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--c-on-gold)]">
                      NOW
                    </span>
                  </div>
                )}

                <div className="mt-6 flex justify-between font-mono-tabular text-[10px] text-[var(--c-muted)]">
                  {[0, 15, 30, 45, 60, 75, 90].map((a) => (
                    <span key={a}>Age {a}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected Chapter Inspector */}
            {selectedMaha && (
              <div className="mt-4 rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[var(--c-ink)]">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle"
                      style={{ backgroundColor: PC[selectedMaha[0]] }}
                    />
                    {PN[selectedMaha[0]]} Mahadasha
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[var(--c-gold)]">
                    {formatDateShort(selectedMaha[1], tz)} → {formatDateShort(selectedMaha[2], tz)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--c-body)]">
                  Primary themes: <strong className="text-[var(--c-ink)]">{DT[selectedMaha[0]]}</strong>.{' '}
                  {(() => {
                    const owned = Array.from({ length: 12 }, (_, s) => s)
                      .filter((s) => SGL[s] === selectedMaha[0])
                      .map((s) => ((s - baseAscSign + 12) % 12) + 1);
                    return owned.length > 0
                      ? `In your chart, ${PN[selectedMaha[0]]} rules House${owned.length > 1 ? 's' : ''} ${owned.join(' & ')} (${owned.map((h) => HT[h - 1]).join('; ')}).`
                      : `Nodal axis amplifies the sign lord of its occupied house in your chart.`;
                  })()}
                </p>
              </div>
            )}

            {/* Key Cosmic Returns */}
            <div className="mt-4">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--c-muted)]">
                Major Planetary Returns
              </div>
              <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {returns.map((r) => {
                  const isUpcoming = r.year >= currentCalYear && r.year <= currentCalYear + 5;
                  return (
                    <div
                      key={`${r.label}-${r.age}`}
                      className={`w-[170px] shrink-0 rounded-lg border p-3 text-xs ${
                        isUpcoming
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono-tabular text-[10.5px]">
                        <span className="font-semibold text-[var(--c-gold)]">Age {Math.round(r.age)}</span>
                        <span className="text-[var(--c-muted)]">{r.year}</span>
                      </div>
                      <div className="mt-1 font-semibold text-[var(--c-ink)]">{r.label}</div>
                      <p className="mt-1 text-[10.5px] leading-snug text-[var(--c-muted)]">{r.meaning}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5-Year "When Will It Happen?" Event Timing Finder */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
              &ldquo;When Will It Happen?&rdquo; — 5-Year Timing Finder
            </h4>
            <p className="mt-0.5 text-xs text-[var(--c-muted)]">
              Scans 60 upcoming months using Vimshottari Dasha + Jupiter &amp; Saturn Double Transit + SAV house power.
            </p>

            {/* Goal Pills */}
            <div className="mt-4 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {EVENT_GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoalId(g.id)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    goalId === g.id
                      ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                      : 'border-[var(--c-line)] bg-[var(--c-surface)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[var(--c-body)]">{selectedGoal.summary}</p>

            {/* 60-Month Alignment Bar Strip */}
            <div className="mt-4 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-3">
              <div className="flex h-20 items-end gap-[2px]">
                {timingWindows.map((w) => {
                  const color =
                    w.score >= 76
                      ? 'var(--c-emerald)'
                      : w.score >= 62
                        ? 'var(--c-gold-bright)'
                        : 'var(--c-line)';
                  return (
                    <div
                      key={w.label}
                      title={`${w.label}: ${w.score}% (${PN[w.maha]}-${PN[w.antar]})`}
                      className="flex-1 rounded-t-sm transition-all"
                      style={{ height: `${Math.max(14, w.score)}%`, backgroundColor: color }}
                    />
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between font-mono-tabular text-[10px] text-[var(--c-muted)]">
                <span>{timingWindows[0]?.label}</span>
                <span>{timingWindows[29]?.label}</span>
                <span>{timingWindows[59]?.label}</span>
              </div>
            </div>

            {/* Top 4 Peak Windows */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {topWindows.map((w, idx) => (
                <div key={w.label} className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--c-ink)]">
                      #{idx + 1} · {w.label}
                    </span>
                    <span
                      className={`font-mono-tabular text-xs font-bold ${
                        w.score >= 76 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-gold)]'
                      }`}
                    >
                      {w.score}%
                    </span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-[11px] text-[var(--c-muted)]">
                    {PN[w.maha]}–{PN[w.antar]} · Ju H{w.jupiterHouse} · Sa H{w.saturnHouse}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {w.triggers.map((tr) => (
                      <span
                        key={tr}
                        className="rounded border border-[var(--c-line-gold)] bg-[var(--c-gold-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--c-gold)]"
                      >
                        {tr}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {onAskAstrologer && (
              <button
                type="button"
                onClick={() =>
                  onAskAstrologer(
                    `Please confirm my top ${selectedGoal.label} timing window (${topWindows[0]?.label} · ${topWindows[0]?.score}% alignment in ${PN[topWindows[0].maha]}-${PN[topWindows[0].antar]}).`
                  )
                }
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--c-gold)] underline underline-offset-4"
              >
                Verify {topWindows[0]?.label} window with Astrologer
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: ±30-MIN BIRTH TIME SCRUBBER & BHAVA CHALIT ================= */}
      {subTab === 'rectify' && (
        <div className="min-w-0 space-y-6">
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
                  ±30-Min Birth Time Scrubber
                </h4>
                <p className="mt-0.5 text-xs text-[var(--c-muted)]">
                  Slide minute-by-minute to see instantly if D1 Lagna, D9 Navamsha, or D10 career chart shifts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeltaMin(0)}
                disabled={deltaMin === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] px-3 py-1.5 text-xs text-[var(--c-gold)] disabled:opacity-40"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="mt-5 grid min-w-0 gap-6 lg:grid-cols-[0.95fr_1.05fr] items-center">
              <div className="min-w-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--c-muted)]">Offset</span>
                  <span className="font-mono-tabular text-base font-semibold text-[var(--c-gold)]">
                    {deltaMin > 0 ? `+${deltaMin}` : deltaMin} min · {formatTimeLocal(scrubbed.utc, tz)}
                  </span>
                </div>

                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={deltaMin}
                  onChange={(e) => setDeltaMin(Number(e.target.value))}
                  aria-label="Adjust birth time by up to 30 minutes"
                  className="mt-3 w-full accent-[var(--c-gold-bright)] cursor-pointer"
                />

                {/* Thumb-friendly minute buttons for mobile */}
                <div className="mt-3 flex justify-center gap-2">
                  {[-5, -1, 0, 1, 5].map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() =>
                        step === 0
                          ? setDeltaMin(0)
                          : setDeltaMin((v) => Math.max(-30, Math.min(30, v + step)))
                      }
                      className="rounded-md border border-[var(--c-line)] bg-[var(--c-surface)] px-3 py-1.5 font-mono-tabular text-[11px] font-medium text-[var(--c-ink)] hover:border-[var(--c-gold)]"
                    >
                      {step === 0 ? 'Birth' : step > 0 ? `+${step}m` : `${step}m`}
                    </button>
                  ))}
                </div>

                {/* Live Varga Shift Readouts */}
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {[
                    { code: 'D1 Lagna', val: scrubbed.d1, orig: baseAscSign, deg: formatDeg(scrubbed.chart.sid.As) },
                    { code: 'D9 Navamsha', val: scrubbed.d9, orig: baseD9Asc, deg: 'Marriage' },
                    { code: 'D10 Dashamsha', val: scrubbed.d10, orig: baseD10Asc, deg: 'Career' },
                    { code: 'D60 Karma', val: scrubbed.d60, orig: baseD60Asc, deg: 'Root' },
                  ].map((item) => {
                    const flipped = item.val !== item.orig;
                    return (
                      <div
                        key={item.code}
                        className={`rounded-lg border p-3 ${
                          flipped
                            ? 'border-[var(--c-amber)] bg-[var(--c-amber-soft)]'
                            : 'border-[var(--c-line)] bg-[var(--c-surface)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold uppercase tracking-wider text-[var(--c-muted)]">{item.code}</span>
                          {flipped && (
                            <span className="font-bold text-[var(--c-amber)]">SHIFT</span>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-[var(--c-ink)]">
                          {SG[item.val]}
                        </div>
                        <div className="font-mono-tabular text-[10px] text-[var(--c-muted)]">{item.deg}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Boundary Summary */}
                <div className="mt-4 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-3 text-[11px] leading-relaxed text-[var(--c-body)]">
                  <div>
                    <strong className="text-[var(--c-ink)]">D1 Lagna shift inside ±30m:</strong>{' '}
                    {shiftMarkers.d1Flips.length > 0
                      ? shiftMarkers.d1Flips.map((m) => `${m > 0 ? '+' : ''}${m}m`).join(', ')
                      : 'Stable (no rising sign flip)'}
                  </div>
                  <div className="mt-1">
                    <strong className="text-[var(--c-ink)]">D9 Navamsha shift inside ±30m:</strong>{' '}
                    {shiftMarkers.d9Flips.length > 0
                      ? shiftMarkers.d9Flips.map((m) => `${m > 0 ? '+' : ''}${m}m`).join(', ')
                      : 'Stable across full 60-minute window'}
                  </div>
                </div>
              </div>

              <div className="w-full min-w-0">
                <KundliChartSvg
                  houses={buildD1Tokens(scrubbed.chart)}
                  baseSign={scrubbed.d1}
                  styleMode={chartStyle}
                  label={`Adjusted D1 (${deltaMin > 0 ? `+${deltaMin}` : deltaMin}m)`}
                />
              </div>
            </div>
          </div>

          {/* Bhava Chalit vs Whole-Sign Shift Table */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
                  Bhava Chalit vs. Lagna Chart
                </h4>
                <p className="mt-0.5 text-xs text-[var(--c-muted)]">
                  Equal cusp midpoints (Lagna ±15°) catch planets that deliver results in an adjacent house.
                </p>
              </div>
              <span className={`font-mono-tabular text-xs font-semibold ${shiftedCount > 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-emerald)]'}`}>
                {shiftedCount} planet{shiftedCount === 1 ? '' : 's'} shifted
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="border-b border-[var(--c-line)] text-[10.5px] uppercase tracking-wider text-[var(--c-gold)]">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Planet</th>
                    <th className="py-2 pr-3 font-semibold">Longitude</th>
                    <th className="py-2 pr-3 font-semibold">D1 House</th>
                    <th className="py-2 pr-3 font-semibold">Bhava House</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--c-line)]">
                  {bhavaRows.map((row) => (
                    <tr key={row.key} className={row.shifted ? 'bg-[var(--c-amber-soft)]/50' : ''}>
                      <td className="py-2.5 pr-3 font-semibold text-[var(--c-ink)]">{PN[row.key]}</td>
                      <td className="py-2.5 pr-3 font-mono-tabular text-[var(--c-body)]">
                        {SG[Math.floor(row.lon / 30)].slice(0, 3)} {formatDeg(row.lon)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-tabular text-[var(--c-body)]">H{row.rashiHouse}</td>
                      <td className="py-2.5 pr-3 font-mono-tabular font-semibold text-[var(--c-ink)]">H{row.bhavaHouse}</td>
                      <td className="py-2.5">
                        {row.shifted ? (
                          <span className="font-semibold text-[var(--c-amber)]">
                            Shifts {row.shiftDir === 'next' ? 'forward' : 'back'} ({row.degFromCusp > 0 ? `+${row.degFromCusp}°` : `${row.degFromCusp}°`})
                          </span>
                        ) : (
                          <span className="text-[var(--c-emerald)]">Same house</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: ASHTAKAVARGA (337 BINDUS) & SHADBALA ================= */}
      {subTab === 'strength' && (
        <div className="min-w-0 space-y-6">
          {/* SAV 12-House Bar Chart */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
                  Sarvashtakavarga (SAV) — 337 Bindus
                </h4>
                <p className="mt-0.5 text-xs text-[var(--c-muted)]">
                  28+ points = steady support · 30+ = abundant ease · ≤24 = effort-heavy house requiring patience.
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[var(--c-emerald)]">
                Total: {sav.grandTotal} Bindus
              </span>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
              {sav.savByHouse.map((pts, hIdx) => {
                const sIdx = (baseAscSign + hIdx) % 12;
                const strong = pts >= 30;
                const low = pts <= 24;
                return (
                  <div
                    key={hIdx}
                    className={`flex flex-col items-center rounded-lg border px-1.5 py-2.5 text-center ${
                      strong
                        ? 'border-[var(--c-emerald)]/45 bg-[var(--c-emerald-soft)]'
                        : low
                          ? 'border-[var(--c-amber)]/45 bg-[var(--c-amber-soft)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)]'
                    }`}
                  >
                    <span className="font-mono-tabular text-[10px] text-[var(--c-muted)]">H{hIdx + 1}</span>
                    <span
                      className={`mt-1 font-mono-tabular text-base font-bold ${
                        strong ? 'text-[var(--c-emerald)]' : low ? 'text-[var(--c-amber)]' : 'text-[var(--c-ink)]'
                      }`}
                    >
                      {pts}
                    </span>
                    <span className="mt-0.5 text-[9.5px] text-[var(--c-muted)]">{SG[sIdx].slice(0, 3)}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--c-body)]">
              <span>
                Strongest:{' '}
                <strong className="text-[var(--c-emerald)]">
                  {sav.strongestHouses.length > 0 ? sav.strongestHouses.map((h) => `H${h}`).join(', ') : 'Balanced'}
                </strong>
              </span>
              <span>
                Needs Extra Effort:{' '}
                <strong className="text-[var(--c-amber)]">
                  {sav.cautionHouses.length > 0 ? sav.cautionHouses.map((h) => `H${h}`).join(', ') : 'None ≤24'}
                </strong>
              </span>
            </div>

            {/* Detailed 7-Planet BAV Matrix */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[560px] text-center text-[11px] font-mono-tabular">
                <thead className="border-b border-[var(--c-line)] text-[var(--c-gold)]">
                  <tr>
                    <th className="py-2 pr-2 text-left font-sans font-semibold">Planet</th>
                    {Array.from({ length: 12 }, (_, h) => (
                      <th key={h} className="py-2 px-1 font-semibold">H{h + 1}</th>
                    ))}
                    <th className="py-2 pl-2 font-semibold">Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--c-line)]">
                  {G7.map((k) => (
                    <tr key={k}>
                      <td className="py-2 pr-2 text-left font-sans font-semibold text-[var(--c-ink)]">{PN[k]}</td>
                      {sav.bavByHouse[k].map((val, h) => (
                        <td
                          key={h}
                          className={`py-2 px-1 ${
                            val >= 5 ? 'font-bold text-[var(--c-emerald)]' : val <= 2 ? 'text-[var(--c-amber)]' : 'text-[var(--c-body)]'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                      <td className="py-2 pl-2 font-semibold text-[var(--c-gold)]">{sav.totalsByPlanet[k]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Shadbala 6-Fold Strength */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
              Shadbala — 6-Fold Planetary Power
            </h4>
            <p className="mt-0.5 text-xs text-[var(--c-muted)]">
              Combines Sthana, Dig, Kala, Chesta, Naisargika &amp; Drik Bala in Rupas vs. classical BPHS minimum.
            </p>

            <div className="mt-5 space-y-3.5">
              {shadbala.map((row) => {
                const barWidth = Math.min(100, Math.round((row.ratioPct / 170) * 100));
                const color =
                  row.ratioPct >= 130
                    ? 'var(--c-emerald)'
                    : row.ratioPct >= 100
                      ? 'var(--c-gold-bright)'
                      : 'var(--c-amber)';
                return (
                  <div key={row.key} className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PC[row.key] }} />
                        <span className="font-semibold text-[var(--c-ink)]">{PN[row.key]}</span>
                        <span className="text-[10.5px] text-[var(--c-muted)]">({row.grade})</span>
                      </div>
                      <span className="font-mono-tabular font-semibold text-[var(--c-ink)]">
                        {row.rupas} / {row.requiredRupas} Rupas ·{' '}
                        <span style={{ color }}>{row.ratioPct}%</span>
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                      <div className="h-full rounded-full transition-all" style={{ width: `${barWidth}%`, backgroundColor: color }} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-tabular text-[10px] text-[var(--c-muted)]">
                      <span>Sth:{row.sthana}</span>
                      <span>Dig:{row.dig}</span>
                      <span>Kal:{row.kala}</span>
                      <span>Che:{row.chesta}</span>
                      <span>Nai:{row.naisargika}</span>
                      <span>Drk:{row.drik > 0 ? `+${row.drik}` : row.drik}</span>
                      <span className="text-[var(--c-emerald)]">Ishta:{row.ishta}</span>
                      <span className="text-[var(--c-amber)]">Kashta:{row.kashta}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: TAJIKA VARSHAPHAL (EXACT SOLAR RETURN) ================= */}
      {subTab === 'varsha' && (
        <div className="min-w-0 space-y-5 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
                Varshaphal — Tajika Solar Return
              </h4>
              <p className="mt-0.5 text-xs text-[var(--c-muted)]">
                Exact instant transiting Sun returns to your natal Sun degree ({formatDeg(chart.sid.Su)} {SG[Math.floor(rv(chart.sid.Su) / 30)]}).
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-1">
              <button
                type="button"
                onClick={() => setVarshaYear((y) => Math.max(birthYear, y - 1))}
                className="rounded px-2.5 py-1 text-xs font-semibold text-[var(--c-gold)] hover:bg-[var(--c-gold-soft)]"
              >
                −
              </button>
              <span className="px-2 font-mono-tabular text-xs font-semibold text-[var(--c-ink)]">
                {varsha.year} (Age {varsha.age})
              </span>
              <button
                type="button"
                onClick={() => setVarshaYear((y) => Math.min(birthYear + 90, y + 1))}
                className="rounded px-2.5 py-1 text-xs font-semibold text-[var(--c-gold)] hover:bg-[var(--c-gold-soft)]"
              >
                +
              </button>
            </div>
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-[0.95fr_1.05fr] items-start">
            <div className="w-full min-w-0">
              <KundliChartSvg
                houses={buildD1Tokens(varsha.chart)}
                baseSign={Math.floor(rv(varsha.chart.sid.As) / 30)}
                styleMode={chartStyle}
                label={`Varshaphal ${varsha.year}`}
              />
              <p className="mt-2 text-center font-mono-tabular text-[11px] text-[var(--c-muted)]">
                Exact Return: {formatDateShort(varsha.returnUtcMs, tz)} · {formatTimeLocal(varsha.returnUtcMs, tz)}
              </p>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-3.5">
                  <div className="text-[10.5px] uppercase tracking-wider text-[var(--c-muted)]">Muntha</div>
                  <div className="mt-1 text-base font-semibold text-[var(--c-ink)]">
                    House {varsha.munthaHouse} · {SG[varsha.munthaSign]}
                  </div>
                  <p className="mt-1 text-[10.5px] text-[var(--c-body)]">
                    Focus area: {HT[varsha.munthaHouse - 1]}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-3.5">
                  <div className="text-[10.5px] uppercase tracking-wider text-[var(--c-muted)]">Varshesh (Year Lord)</div>
                  <div className="mt-1 text-base font-semibold text-[var(--c-gold)]">
                    {PN[varsha.varshesh]}
                  </div>
                  <p className="mt-1 text-[10.5px] text-[var(--c-body)]">
                    {(() => {
                      const st = planetState(varsha.varshesh, varsha.chart.sid, varsha.chart.retro);
                      return st.length ? `Dignity: ${st.join(', ')}` : 'Balanced annual ruler';
                    })()}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--c-gold)]">
                  Key Tajika Sahams (Sensitive Points)
                </div>
                <div className="mt-3 space-y-2.5 text-xs">
                  {varsha.sahams.map((s) => (
                    <div key={s.name} className="flex items-start justify-between gap-2 border-b border-[var(--c-line)] pb-2 last:border-b-0 last:pb-0">
                      <div>
                        <div className="font-semibold text-[var(--c-ink)]">{s.name}</div>
                        <div className="text-[11px] text-[var(--c-muted)]">{s.meaning}</div>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-[11px] font-semibold text-[var(--c-gold)]">
                        {s.sign.slice(0, 3)} {formatDeg(s.deg)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 5: KP SUB-LORD, YOGINI/CHARA DASHAS & JAIMINI ================= */}
      {subTab === 'kp' && (
        <div className="min-w-0 space-y-6">
          {/* Jaimini Arudhas & Special Dignities */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
              Jaimini Arudhas, Karakamsa &amp; Sacred Degrees
            </h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-3.5">
                <div className="text-[10.5px] text-[var(--c-muted)]">Atmakaraka (Soul)</div>
                <div className="mt-1 text-sm font-semibold text-[var(--c-gold)]">{PN[jaimini.atmakaraka]}</div>
                <div className="mt-0.5 text-[11px] text-[var(--c-body)]">Karakamsa: {SG[jaimini.karakamsaSign]}</div>
              </div>
              <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-3.5">
                <div className="text-[10.5px] text-[var(--c-muted)]">Arudha Lagna (AL)</div>
                <div className="mt-1 text-sm font-semibold text-[var(--c-ink)]">{SG[jaimini.arudhaLagna]} ({SS[jaimini.arudhaLagna]})</div>
                <div className="mt-0.5 text-[11px] text-[var(--c-muted)]">Public image &amp; status</div>
              </div>
              <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-3.5">
                <div className="text-[10.5px] text-[var(--c-muted)]">Upapada Lagna (UL)</div>
                <div className="mt-1 text-sm font-semibold text-[var(--c-ink)]">{SG[jaimini.upapadaLagna]} ({SS[jaimini.upapadaLagna]})</div>
                <div className="mt-0.5 text-[11px] text-[var(--c-muted)]">Marriage &amp; spouse profile</div>
              </div>
              <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-3.5">
                <div className="text-[10.5px] text-[var(--c-muted)]">Darapada (A7)</div>
                <div className="mt-1 text-sm font-semibold text-[var(--c-ink)]">{SG[jaimini.darapada]} ({SS[jaimini.darapada]})</div>
                <div className="mt-0.5 text-[11px] text-[var(--c-muted)]">Business &amp; social ties</div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-3.5">
                <div className="font-semibold text-[var(--c-gold)]">Vargottama (Same in D1 &amp; D9)</div>
                <p className="mt-1 text-[var(--c-body)]">
                  {jaimini.vargottama.length > 0
                    ? jaimini.vargottama.map((k) => (k === 'As' ? 'Ascendant' : PN[k])).join(', ')
                    : 'No planet is Vargottama in this birth chart.'}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--c-emerald)]/40 bg-[var(--c-emerald-soft)] p-3.5">
                <div className="font-semibold text-[var(--c-emerald)]">Pushkara Navamsha (Protected Degrees)</div>
                <p className="mt-1 text-[var(--c-body)]">
                  {jaimini.pushkara.length > 0
                    ? jaimini.pushkara.map((k) => (k === 'As' ? 'Ascendant' : PN[k])).join(', ')
                    : 'No planet occupies a Pushkara Navamsha degree.'}
                </p>
              </div>
            </div>
          </div>

          {/* Dual Alternate Dashas (Yogini + Chara) */}
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4">
              <h5 className="font-display text-xl font-medium text-[var(--c-ink)]">
                Yogini Dasha (36-Yr Cycle)
              </h5>
              <div className="mt-3 max-h-[260px] overflow-y-auto space-y-1.5 pr-1 text-xs">
                {yogini.slice(0, 12).map((y, idx) => (
                  <div
                    key={`${y.name}-${idx}`}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                      y.isCurrent
                        ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                        : 'border-[var(--c-line)] bg-[var(--c-surface)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--c-ink)]">
                        {y.name} ({PN[y.lord]}) {y.isCurrent && <span className="ml-1 text-[10px] text-[var(--c-gold)]">• NOW</span>}
                      </div>
                      <div className="truncate text-[10.5px] text-[var(--c-muted)]">{y.mood}</div>
                    </div>
                    <span className="shrink-0 font-mono-tabular text-[10.5px] text-[var(--c-muted)]">
                      {new Date(y.start).getUTCFullYear()}–{new Date(y.end).getUTCFullYear()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4">
              <h5 className="font-display text-xl font-medium text-[var(--c-ink)]">
                Jaimini Chara Dasha (Sign-Based)
              </h5>
              <div className="mt-3 max-h-[260px] overflow-y-auto space-y-1.5 pr-1 text-xs">
                {chara.map((c) => (
                  <div
                    key={c.signIdx}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                      c.isCurrent
                        ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                        : 'border-[var(--c-line)] bg-[var(--c-surface)]'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-[var(--c-ink)]">{c.signName}</span>
                      <span className="ml-1.5 text-[10.5px] text-[var(--c-muted)]">({PN[c.lord]}, {c.years}y)</span>
                      {c.isCurrent && <span className="ml-1.5 text-[10px] font-semibold text-[var(--c-gold)]">• NOW</span>}
                    </div>
                    <span className="font-mono-tabular text-[10.5px] text-[var(--c-muted)]">
                      {new Date(c.start).getUTCFullYear()}–{new Date(c.end).getUTCFullYear()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* KP Sub-Lord Table */}
          <div className="min-w-0 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 sm:p-5">
            <h4 className="font-display text-2xl font-medium text-[var(--c-ink)]">
              KP Sign · Star · Sub-Lord Table
            </h4>
            <p className="mt-0.5 text-xs text-[var(--c-muted)]">
              Exact Vimshottari proportional sub-divisions used in Krishnamurti Paddhati event verification.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-[var(--c-line)] text-[10.5px] uppercase tracking-wider text-[var(--c-gold)]">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Point</th>
                    <th className="py-2 pr-3 font-semibold">Degree</th>
                    <th className="py-2 pr-3 font-semibold">Sign Lord</th>
                    <th className="py-2 pr-3 font-semibold">Star Lord</th>
                    <th className="py-2 pr-3 font-semibold">Sub Lord</th>
                    <th className="py-2 font-semibold">Sub-Sub</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--c-line)]">
                  {kpRows.map((r) => (
                    <tr key={r.key}>
                      <td className="py-2 pr-3 font-semibold text-[var(--c-ink)]">{r.key === 'As' ? 'Ascendant' : PN[r.key]}</td>
                      <td className="py-2 pr-3 font-mono-tabular text-[var(--c-body)]">
                        {r.sign.slice(0, 3)} {formatDeg(r.lon)}
                      </td>
                      <td className="py-2 pr-3 font-medium text-[var(--c-body)]">{PN[r.signLord]}</td>
                      <td className="py-2 pr-3 font-medium text-[var(--c-body)]">{PN[r.starLord]}</td>
                      <td className="py-2 pr-3 font-semibold text-[var(--c-gold)]">{PN[r.subLord]}</td>
                      <td className="py-2 font-mono-tabular text-[var(--c-muted)]">{r.subSubLord}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
