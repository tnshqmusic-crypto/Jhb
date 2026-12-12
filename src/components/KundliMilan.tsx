import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Share2, Sparkles } from 'lucide-react';
import { useBirthProfile } from '../context/BirthProfileContext';
import { CITIES, FALLBACK_COUNTRIES, SG, SS } from '../engine/astroData';
import { calcChart, computeKundliMilan, localToUtcMs, MilanResult, resolvePlace } from '../engine/astrology';
import { ShareCardModal } from './ShareCardModal';
import { ZodiacIcon } from './ZodiacIcons';

interface PartnerForm {
  name: string;
  dob: string;
  tob: string;
  pob: string;
}

interface KundliMilanProps {
  onSendToBooking: (payload: { name: string; dob: string; tob: string; pob: string; partnerDetails: string; tierId: string; summary: string }) => void;
}

export function KundliMilan({ onSendToBooking }: KundliMilanProps) {
  const { profile } = useBirthProfile();
  const [a, setA] = useState<PartnerForm>(() => ({
    name: profile.name || '',
    dob: profile.dob || '',
    tob: profile.tob || '',
    pob: profile.pob || '',
  }));
  const [b, setB] = useState<PartnerForm>({ name: '', dob: '', tob: '', pob: '' });
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    setA((prev) => ({
      name: prev.name || profile.name || '',
      dob: prev.dob || profile.dob || '',
      tob: prev.tob || profile.tob || '',
      pob: prev.pob || profile.pob || '',
    }));
  }, [profile.name, profile.dob, profile.tob, profile.pob]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MilanResult | null>(null);
  const [quickA, setQuickA] = useState(4); // Leo
  const [quickB, setQuickB] = useState(7); // Scorpio

  const ELEMENTS = ['Fire', 'Earth', 'Air', 'Water'] as const;
  const elA = ELEMENTS[quickA % 4];
  const elB = ELEMENTS[quickB % 4];
  const elDist = Math.abs(quickA - quickB);
  const modDist = Math.min(elDist, 12 - elDist);
  const quickScore =
    modDist === 0 ? 84 :
    modDist === 4 ? 93 :
    modDist === 2 ? 86 :
    modDist === 6 ? 79 :
    modDist === 3 ? 68 :
    62;
  const quickDynamic =
    modDist === 4 ? 'Natural Trine — Effortless Flow & Devotion' :
    modDist === 2 ? 'Harmonious Sextile — Strong Friendship & Ease' :
    modDist === 6 ? 'Magnetic Opposition — Intense Attraction, Growth Through Balance' :
    modDist === 0 ? 'Mirror Signs — Deep Understanding & Shared Pride' :
    modDist === 3 ? 'Dynamic Square — Passionate Chemistry, Patience Rewarded' :
    'Quincunx — Intriguing Mystery, Communicate Explicitly';

  const runMatch = async (pa: PartnerForm, pb: PartnerForm) => {
    setLoading(true);
    setError('');
    try {
      const placeA = (await resolvePlace(pa.pob)) || { ...FALLBACK_COUNTRIES.IN, label: pa.pob };
      const placeB = (await resolvePlace(pb.pob)) || { ...FALLBACK_COUNTRIES.IN, label: pb.pob };
      const utcA = localToUtcMs(pa.dob, pa.tob, placeA.tz);
      const utcB = localToUtcMs(pb.dob, pb.tob, placeB.tz);
      if (Number.isNaN(utcA) || Number.isNaN(utcB)) {
        setError('Please enter valid birth dates and times for both partners.');
        setLoading(false);
        return;
      }
      const cA = calcChart(utcA, placeA.lat, placeA.lon);
      const cB = calcChart(utcB, placeB.lat, placeB.lon);
      setResult(computeKundliMilan(cA, cB));
    } catch {
      setError('Could not calculate compatibility. Please check the entered details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!a.dob || !a.tob || !a.pob.trim() || !b.dob || !b.tob || !b.pob.trim()) {
      setError('Enter date, time, and city of birth for both partners.');
      return;
    }
    runMatch(a, b);
  };

  const loadSamplePair = () => {
    const sampleA = { name: 'Rohan', dob: '1995-03-22', tob: '10:15', pob: 'Mumbai, Maharashtra' };
    const sampleB = { name: 'Ananya', dob: '1997-08-19', tob: '16:40', pob: 'Pune, Maharashtra' };
    setA(sampleA);
    setB(sampleB);
    runMatch(sampleA, sampleB);
  };

  const pct = result ? Math.round((result.total / result.max) * 100) : 0;
  const radius = 58;
  const circ = 2 * Math.PI * radius;

  return (
    <section id="match-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Ashta-Koota Compatibility</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Kundli Milan · 36-Guna Match
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--c-muted)]">
              Check real Vedic marriage compatibility across all eight kootas—mental friendship, Gana temperament,
              Bhakoot prosperity, Nadi vitality, and Mangal Dosha balance.
            </p>
          </div>
          <button
            type="button"
            onClick={loadSamplePair}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-[var(--c-line)] px-4 py-2 text-xs font-medium text-[var(--c-gold)] hover:border-[var(--c-gold)] hover:bg-[var(--c-gold-soft)] whitespace-nowrap shrink-0 md:self-auto"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Try Sample Match
          </button>
        </div>

        {/* Instant 1-Tap Rashi Chemistry Spark */}
        <div className="mt-8 rounded-xl border border-[var(--c-line)] bg-gradient-to-r from-[#17110C] via-[#110D0A] to-[#17110C] p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-medium text-[var(--c-gold)]">Quick Sign Chemistry:</span>
              <select
                aria-label="First sign"
                value={quickA}
                onChange={(e) => setQuickA(Number(e.target.value))}
                className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-1.5 text-xs text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
              >
                {SG.map((s, i) => (
                  <option key={s} value={i}>{s} ({SS[i]})</option>
                ))}
              </select>
              <span className="text-[var(--c-gold)]">+</span>
              <select
                aria-label="Second sign"
                value={quickB}
                onChange={(e) => setQuickB(Number(e.target.value))}
                className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-1.5 text-xs text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
              >
                {SG.map((s, i) => (
                  <option key={s} value={i}>{s} ({SS[i]})</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className="font-mono-tabular text-sm font-semibold text-[var(--c-gold)]">{quickScore}% spark</span>
              <span className="text-[var(--c-muted)]">{elA} &amp; {elB}</span>
              <span className="text-[var(--c-body)]">{quickDynamic}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto_1fr] items-start">
            {/* Partner A */}
            <div className="space-y-3.5">
              <p className="text-xs font-semibold tracking-[0.16em] text-[var(--c-gold)]">Partner 1 Details</p>
              <input
                type="text"
                placeholder="Name (optional)"
                value={a.name}
                onChange={(e) => setA({ ...a, name: e.target.value })}
                className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={a.dob}
                  onChange={(e) => setA({ ...a, dob: e.target.value })}
                  required
                  className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                />
                <input
                  type="time"
                  value={a.tob}
                  onChange={(e) => setA({ ...a, tob: e.target.value })}
                  required
                  className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                />
              </div>
              <input
                type="text"
                list="milan-cities"
                placeholder="City of birth"
                value={a.pob}
                onChange={(e) => setA({ ...a, pob: e.target.value })}
                required
                className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
              />
            </div>

            <div className="hidden lg:flex h-full items-center justify-center pt-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--c-line)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]">
                <Heart className="h-4 w-4" />
              </div>
            </div>

            {/* Partner B */}
            <div className="space-y-3.5">
              <p className="text-xs font-semibold tracking-[0.16em] text-[var(--c-gold)]">Partner 2 Details</p>
              <input
                type="text"
                placeholder="Name (optional)"
                value={b.name}
                onChange={(e) => setB({ ...b, name: e.target.value })}
                className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={b.dob}
                  onChange={(e) => setB({ ...b, dob: e.target.value })}
                  required
                  className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                />
                <input
                  type="time"
                  value={b.tob}
                  onChange={(e) => setB({ ...b, tob: e.target.value })}
                  required
                  className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                />
              </div>
              <input
                type="text"
                list="milan-cities"
                placeholder="City of birth"
                value={b.pob}
                onChange={(e) => setB({ ...b, pob: e.target.value })}
                required
                className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
              />
            </div>
          </div>

          <datalist id="milan-cities">
            {CITIES.map((c) => (
              <option key={`${c.n}-${c.s}`} value={`${c.n}, ${c.s}`} />
            ))}
          </datalist>

          {error && <p className="mt-4 text-xs font-medium text-[var(--c-danger)]">{error}</p>}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--c-line)] pt-5">
            <p className="text-xs text-[var(--c-muted)]">
              Instant calculation using sidereal Moon Nakshatras &amp; Lagna Mars placement.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-6 py-2.5 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {loading ? 'Calculating Gunas…' : 'Calculate Compatibility'}
            </button>
          </div>
        </form>

        {/* Results */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mt-6 rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-6 shadow-[var(--c-shadow)]"
          >
            <div className="grid gap-8 lg:grid-cols-[260px_1fr] items-center">
              {/* Animated Radial Guna Ring */}
              <div className="flex flex-col items-center text-center">
                <div className="relative flex h-36 w-36 items-center justify-center">
                  <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
                    <circle cx={70} cy={70} r={radius} fill="none" stroke="rgba(227,188,102,0.14)" strokeWidth={8} />
                    <motion.circle
                      cx={70}
                      cy={70}
                      r={radius}
                      fill="none"
                      stroke={result.total >= 24 ? '#55C494' : result.total >= 18 ? '#E3BC66' : '#E25B47'}
                      strokeWidth={8}
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      initial={{ strokeDashoffset: circ }}
                      animate={{ strokeDashoffset: circ * (1 - pct / 100) }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono-tabular text-3xl font-semibold text-[var(--c-ink)]">{result.total}</span>
                    <span className="text-[11px] text-[var(--c-muted)]">out of 36</span>
                  </div>
                </div>
                <p className="mt-3 font-display text-2xl font-medium text-[var(--c-gold)]">{result.verdict}</p>
                <p className="mt-1.5 text-xs text-[var(--c-body)] leading-relaxed">{result.summary}</p>
              </div>

              {/* 8 Koota Breakdown */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--c-line)] pb-3 text-xs text-[var(--c-body)]">
                  <span className="inline-flex items-center gap-1.5">
                    <ZodiacIcon index={result.signA} size={15} className="text-[var(--c-gold)]" />
                    <strong className="text-[var(--c-ink)]">{a.name || 'Partner 1'}:</strong> {SG[result.signA]} ({SS[result.signA]}) · {result.nkA}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ZodiacIcon index={result.signB} size={15} className="text-[var(--c-gold)]" />
                    <strong className="text-[var(--c-ink)]">{b.name || 'Partner 2'}:</strong> {SG[result.signB]} ({SS[result.signB]}) · {result.nkB}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {result.kootas.map((k) => (
                    <div key={k.name} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] px-3.5 py-3">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--c-ink)]">{k.name}</span>
                        <span className={`font-mono-tabular font-semibold ${k.score === 0 ? 'text-[var(--c-danger)]' : 'text-[var(--c-gold)]'}`}>
                          {k.score} / {k.max}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(k.score / k.max) * 100}%`,
                            backgroundColor: k.score === 0 ? '#E25B47' : k.score / k.max >= 0.7 ? '#55C494' : '#E3BC66',
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--c-muted)]">
                        {k.meaning} · <span className="text-[var(--c-body)]">{k.note}</span>
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--c-line)] pt-4">
                  <p className="max-w-[54ch] text-xs text-[var(--c-body)]">
                    <strong className="text-[var(--c-gold)]">Mangal Dosha Check:</strong> {result.mangalNote}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--c-gold)] hover:border-[var(--c-gold)] whitespace-nowrap"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share Match Card
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSendToBooking({
                          name: a.name || '',
                          dob: a.dob,
                          tob: a.tob,
                          pob: a.pob,
                          partnerDetails: `${b.name || 'Partner'}: ${b.dob} ${b.tob}, ${b.pob}`,
                          tierId: 'milan',
                          summary: `Ashta-Koota Score: ${result.total}/36 (${result.verdict}). ${result.mangalNote}`,
                        })
                      }
                      className="rounded-lg bg-[var(--c-ruby)] border border-[#E3BC66]/45 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:brightness-110 whitespace-nowrap"
                    >
                      Book Full D9 Milan Review · ₹999
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        data={
          result
            ? {
                kind: 'match',
                eyebrow: 'Ashta-Koota Kundli Milan',
                title: `${a.name || 'Partner 1'} × ${b.name || 'Partner 2'}`,
                subtitle: `${SG[result.signA]} (${result.nkA}) & ${SG[result.signB]} (${result.nkB})`,
                highlightLabel: 'Compatibility Score',
                highlightValue: `${result.total} / 36`,
                stats: [
                  { label: 'Verdict', value: result.verdict },
                  { label: 'Nadi Koota', value: `${result.kootas.find((k) => k.name.includes('Nadi'))?.score ?? '-'}/8` },
                  { label: 'Bhakoot', value: `${result.kootas.find((k) => k.name.includes('Bhakoot'))?.score ?? '-'}/7` },
                  { label: 'Gana Match', value: `${result.kootas.find((k) => k.name.includes('Gana'))?.score ?? '-'}/6` },
                ],
                footerNote: 'Calculated with sidereal Lahiri Moon Nakshatras · Vedastro',
              }
            : null
        }
      />
    </section>
  );
}
