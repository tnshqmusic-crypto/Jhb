import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GRAHA_DETAILS, LT, PN, REMEDIES, SG, SGL, SIGN_ELEMENTS, SIGN_MODALITIES, SS } from '../engine/astroData';
import { formatDeg, getNakshatraInfo, siderealAt } from '../engine/astrology';
import { PlanetIconSvg, ZodiacIcon } from './ZodiacIcons';

export function CosmicLibrary() {
  const [mode, setMode] = useState<'grahas' | 'rashis'>('grahas');
  const [selectedGraha, setSelectedGraha] = useState(0);
  const [selectedRashi, setSelectedRashi] = useState(0);

  const liveTransits = useMemo(() => {
    const now = Date.now();
    return GRAHA_DETAILS.map((g) => {
      const lon = siderealAt(g.key, now);
      return {
        key: g.key,
        sign: Math.floor(lon / 30),
        deg: formatDeg(lon),
        nk: getNakshatraInfo(lon),
      };
    });
  }, []);

  const activeGraha = GRAHA_DETAILS[selectedGraha];
  const activeTransit = liveTransits[selectedGraha];
  const activeRemedy = REMEDIES[activeGraha.key];

  return (
    <section id="library-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Foundations of Jyotish</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              The Nine Grahas &amp; Twelve Rashis
            </h2>
            <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-[var(--c-muted)]">
              Select any planet or zodiac sign to explore its deeper nature, strengths, shadows, and live current sky placement.
            </p>
          </div>

          <div className="flex rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-1 text-xs self-start md:self-auto">
            <button
              type="button"
              onClick={() => setMode('grahas')}
              className={`rounded-md px-4 py-2 font-medium transition-colors ${
                mode === 'grahas' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
              }`}
            >
              9 Grahas
            </button>
            <button
              type="button"
              onClick={() => setMode('rashis')}
              className={`rounded-md px-4 py-2 font-medium transition-colors ${
                mode === 'rashis' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
              }`}
            >
              12 Rashis
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {mode === 'grahas' ? (
            <motion.div
              key="lib-grahas"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] items-start"
            >
              <div className="grid grid-cols-3 gap-3">
                {GRAHA_DETAILS.map((g, idx) => {
                  const active = idx === selectedGraha;
                  const tr = liveTransits[idx];
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setSelectedGraha(idx)}
                      className={`rounded-xl border p-4 text-left transition-all duration-150 ${
                        active
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <PlanetIconSvg planet={g.key} size={30} />
                        <span className="font-mono-tabular text-[10px] text-[var(--c-muted)]">
                          {SG[tr.sign].slice(0, 3)}
                        </span>
                      </div>
                      <div className="mt-3 font-display text-xl text-[var(--c-ink)]">{g.hi}</div>
                      <div className="text-xs font-medium text-[var(--c-gold)]">{g.en}</div>
                      <div className="mt-1 text-[11px] text-[var(--c-muted)] line-clamp-1">{g.short}</div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--c-line)] pb-4">
                  <div className="flex items-center gap-3.5">
                    <PlanetIconSvg planet={activeGraha.key} size={46} />
                    <div>
                      <p className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">
                        Currently in {SG[activeTransit.sign]} · {activeTransit.deg}
                      </p>
                      <h3 className="font-display text-3xl font-medium text-[var(--c-ink)]">
                        {activeGraha.en} <span className="text-[var(--c-gold)]">({activeGraha.hi})</span>
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--c-muted)]">
                  Deity: <strong className="text-[var(--c-ink)]">{activeGraha.deity}</strong>
                  <span className="mx-2">·</span>
                  Element: <strong className="text-[var(--c-ink)]">{activeGraha.element}</strong>
                  <span className="mx-2">·</span>
                  Day: <strong className="text-[var(--c-ink)]">{activeGraha.bestDay}</strong>
                </p>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                    <div className="font-semibold text-[var(--c-emerald)]">When Strong</div>
                    <p className="mt-1 text-[var(--c-body)]">{activeGraha.strengths}</p>
                  </div>
                  <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                    <div className="font-semibold text-[var(--c-amber)]">Shadow Tendency</div>
                    <p className="mt-1 text-[var(--c-body)]">{activeGraha.shadows}</p>
                  </div>
                </div>

                <div className="border-t border-[var(--c-line)] pt-3 text-xs space-y-1.5 text-[var(--c-body)]">
                  <div><strong className="text-[var(--c-ink)]">Transiting Nakshatra:</strong> {activeTransit.nk.name} (Pada {activeTransit.nk.pada})</div>
                  <div><strong className="text-[var(--c-ink)]">Ruled Sign(s):</strong> {activeGraha.rules}</div>
                  <div><strong className="text-[var(--c-ink)]">Body Correspondence:</strong> {activeGraha.body}</div>
                  <div><strong className="text-[var(--c-ink)]">Simple Remedy:</strong> {activeRemedy.habit}</div>
                  <div><strong className="text-[var(--c-ink)]">Beej Mantra:</strong> <span className="text-[var(--c-gold)]">{activeRemedy.mantra}</span></div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="lib-rashis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mt-8 space-y-6"
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {SG.map((name, i) => {
                  const active = selectedRashi === i;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedRashi(i)}
                      className={`rounded-xl border p-4 text-center transition-all duration-150 ${
                        active
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                      }`}
                    >
                      <div className="font-mono-tabular text-[10px] text-[var(--c-muted)]">
                        {String(i + 1).padStart(2, '0')}
                      </div>
                      <div className="mx-auto mt-2 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--c-line)] text-[var(--c-gold)]">
                        <ZodiacIcon index={i} size={22} />
                      </div>
                      <div className="mt-2.5 font-display text-xl text-[var(--c-ink)]">{name}</div>
                      <div className="text-[11px] text-[var(--c-gold)]">{SS[i]}</div>
                      <div className="mt-1 text-[10px] text-[var(--c-muted)]">
                        {SIGN_ELEMENTS[i % 4]} · {PN[SGL[i]]}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[var(--c-line)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]">
                  <ZodiacIcon index={selectedRashi} size={32} />
                </div>
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">
                    {SIGN_ELEMENTS[selectedRashi % 4]} Sign · {SIGN_MODALITIES[selectedRashi % 3]} · Ruled by {PN[SGL[selectedRashi]]}
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-medium text-[var(--c-ink)]">
                    {SG[selectedRashi]} ({SS[selectedRashi]})
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--c-body)] max-w-[70ch]">
                    {LT[selectedRashi]}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
