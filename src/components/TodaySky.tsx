import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, MapPin, Sun, Sunset } from 'lucide-react';
import { CFG, formatINR } from '../config/vedastro';
import { CITIES, DAILY_HOROSCOPE_HOUSES, GF, SG, SS } from '../engine/astroData';
import { computeLivePanchang, formatTimeLocal, rv } from '../engine/astrology';
import { ZodiacIcon } from './ZodiacIcons';

const PRESET_CITIES = CITIES.filter((c) =>
  ['New Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Chennai', 'Hyderabad', 'Jaipur', 'Raipur', 'London', 'Dubai', 'New York'].includes(c.n)
);

const QUALITY_STYLE: Record<string, string> = {
  Best: 'border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]',
  Good: 'border-[var(--c-line-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]',
  Neutral: 'border-[var(--c-line)] bg-[var(--c-elevated)] text-[var(--c-body)]',
  Avoid: 'border-[var(--c-danger)]/35 bg-red-500/10 text-[var(--c-danger)]',
};

/**
 * Visually accurate shaded SVG Moon phase disc from Moon-Sun elongation angle.
 */
function MoonPhaseDisc({ elongationDeg }: { elongationDeg: number }) {
  const angle = rv(elongationDeg);
  const rad = (angle * Math.PI) / 180;
  const illumination = Math.round(((1 - Math.cos(rad)) / 2) * 100);
  const waxing = angle < 180;
  const rx = Math.abs(Math.cos(rad)) * 22;
  const sweepTerminator = angle < 90 || (angle >= 180 && angle < 270) ? (waxing ? 0 : 1) : waxing ? 1 : 0;

  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 52 52" width={46} height={46} aria-label={`Moon illumination ${illumination}%`} className="shrink-0">
        <defs>
          <radialGradient id="moon-lit" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FFFDF4" />
            <stop offset="68%" stopColor="#E6DBC2" />
            <stop offset="100%" stopColor="#C8BA98" />
          </radialGradient>
        </defs>
        <circle cx={26} cy={26} r={22} fill="#181410" stroke="#E3BC66" strokeOpacity={0.35} strokeWidth={1} />
        {illumination > 1 && (
          <path
            d={`M 26 4 A 22 22 0 0 ${waxing ? 1 : 0} 26 48 A ${rx} 22 0 0 ${sweepTerminator} 26 4 Z`}
            fill="url(#moon-lit)"
          />
        )}
      </svg>
      <div>
        <div className="font-mono-tabular text-sm font-semibold text-[var(--c-ink)]">{illumination}% Lit</div>
        <div className="text-[11px] text-[var(--c-gold)]">{waxing ? 'Waxing · Shukla' : 'Waning · Krishna'}</div>
      </div>
    </div>
  );
}

export function TodaySky() {
  const [cityName, setCityName] = useState('New Delhi');
  const [selectedRashi, setSelectedRashi] = useState<number>(0);
  const [chogTab, setChogTab] = useState<'day' | 'night'>('day');

  const city = useMemo(
    () => PRESET_CITIES.find((c) => c.n === cityName) || PRESET_CITIES[0],
    [cityName]
  );

  const panchang = useMemo(() => {
    const now = Date.now();
    return computeLivePanchang(now, city.lat, city.lon, city.tz);
  }, [city]);

  const elongation = rv(panchang.moonDeg - panchang.sunDeg);

  const horoscope = useMemo(() => {
    const houseFromMoon = ((panchang.moonSign - selectedRashi + 12) % 12) + 1;
    const jupHouse = ((panchang.jupiterSign - selectedRashi + 12) % 12) + 1;
    const satHouse = ((panchang.saturnSign - selectedRashi + 12) % 12) + 1;
    const base = DAILY_HOROSCOPE_HOUSES[houseFromMoon - 1];
    const bonus = (GF.Ju.includes(jupHouse) ? 6 : 0) + (GF.Sa.includes(satHouse) ? 4 : 0);
    const overall = Math.min(95, Math.round((base.career + base.love + base.money + base.health) / 4 + bonus));
    return {
      ...base,
      houseFromMoon,
      jupHouse,
      satHouse,
      jupOk: GF.Ju.includes(jupHouse),
      satOk: GF.Sa.includes(satHouse),
      overall,
    };
  }, [panchang, selectedRashi]);

  const slots = chogTab === 'day' ? panchang.dayChoghadiya : panchang.nightChoghadiya;

  return (
    <section id="today-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Live Vedic Almanac</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Today&apos;s Panchang, Muhurta &amp; Horoscope
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--c-muted)]">
              True astronomical sunrise timings for your city, real-time lunar phase, Rahu Kaal, auspicious Abhijit window,
              Choghadiya schedule, and daily Moon-sign guidance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 self-start md:self-auto">
            <MoonPhaseDisc elongationDeg={elongation} />
            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] px-3 py-2 text-xs text-[var(--c-body)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--c-gold)]" />
              <select
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                className="bg-transparent text-xs font-medium text-[var(--c-ink)] focus:outline-none"
              >
                {PRESET_CITIES.map((c) => (
                  <option key={c.n} value={c.n} className="bg-[var(--c-surface)] text-[var(--c-ink)]">
                    {c.n}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Panchang Clean Horizontal Ledger */}
        <div className="mt-8 grid grid-cols-2 gap-4 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Weekday & Ruler', value: `${panchang.weekday}`, sub: `Ruled by ${panchang.ruler}` },
            { label: 'Tithi', value: panchang.tithi, sub: panchang.paksha },
            { label: 'Nakshatra', value: panchang.nakshatra.name, sub: `Pada ${panchang.nakshatra.pada}` },
            { label: 'Yoga & Karana', value: panchang.yoga, sub: panchang.karana },
            { label: 'Moon Sign', value: SG[panchang.moonSign], sub: SS[panchang.moonSign] },
            { label: 'Sun Sign', value: SG[panchang.sunSign], sub: SS[panchang.sunSign] },
          ].map((item) => (
            <div key={item.label} className="min-w-0">
              <div className="text-[11px] text-[var(--c-muted)]">{item.label}</div>
              <div className="mt-1 truncate text-sm font-semibold text-[var(--c-ink)]">{item.value}</div>
              <div className="mt-0.5 text-[11px] text-[var(--c-gold)]/90">{item.sub}</div>
            </div>
          ))}
        </div>

        {/* Muhurta Key Timings + Choghadiya */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
          <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--c-line)] pb-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--c-body)]">
                <Sun className="h-3.5 w-3.5 text-[#F4B13E]" />
                Sunrise <strong className="font-mono-tabular">{formatTimeLocal(panchang.sunrise, city.tz)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--c-body)]">
                <Sunset className="h-3.5 w-3.5 text-[#E25B47]" />
                Sunset <strong className="font-mono-tabular">{formatTimeLocal(panchang.sunset, city.tz)}</strong>
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-[var(--c-emerald)]">Abhijit Muhurta</div>
                  <div className="text-[11px] text-[var(--c-muted)]">Best midday window for new starts</div>
                </div>
                <div className="font-mono-tabular text-[var(--c-ink)]">
                  {formatTimeLocal(panchang.abhijit[0], city.tz)} – {formatTimeLocal(panchang.abhijit[1], city.tz)}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--c-danger)]/30 bg-red-500/8 px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-[var(--c-danger)]">Rahu Kaal (Avoid Starting)</div>
                  <div className="text-[11px] text-[var(--c-muted)]">Skip contracts &amp; launches</div>
                </div>
                <div className="font-mono-tabular text-[var(--c-ink)]">
                  {formatTimeLocal(panchang.rahuKaal[0], city.tz)} – {formatTimeLocal(panchang.rahuKaal[1], city.tz)}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-3.5 py-2.5">
                <div className="font-medium text-[var(--c-body)]">Yamaganda Kaal</div>
                <div className="font-mono-tabular text-[var(--c-body)]">
                  {formatTimeLocal(panchang.yamaganda[0], city.tz)} – {formatTimeLocal(panchang.yamaganda[1], city.tz)}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-3.5 py-2.5">
                <div className="font-medium text-[var(--c-body)]">Gulika Kaal</div>
                <div className="font-mono-tabular text-[var(--c-body)]">
                  {formatTimeLocal(panchang.gulikaKaal[0], city.tz)} – {formatTimeLocal(panchang.gulikaKaal[1], city.tz)}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--c-ink)]">
                <Clock className="h-4 w-4 text-[var(--c-gold)]" />
                Choghadiya Muhurta
              </div>
              <div className="flex rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setChogTab('day')}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    chogTab === 'day' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                  }`}
                >
                  Day
                </button>
                <button
                  type="button"
                  onClick={() => setChogTab('night')}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    chogTab === 'night' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                  }`}
                >
                  Night
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {slots.map((s) => (
                <div
                  key={`${s.name}-${s.start}`}
                  className={`rounded-lg border p-2.5 text-xs transition-all ${QUALITY_STYLE[s.quality]} ${
                    s.isCurrent ? 'ring-2 ring-[#E3BC66] ring-offset-1 ring-offset-[#0F0C09]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-semibold">
                    <span>{s.name}</span>
                    {s.isCurrent && <span className="text-[9px] tracking-wider text-[var(--c-ink)]">NOW</span>}
                  </div>
                  <div className="mt-0.5 text-[10px] opacity-85">{s.quality} · {s.ruler}</div>
                  <div className="mt-1.5 font-mono-tabular text-[10.5px] text-[var(--c-ink)]/90">
                    {formatTimeLocal(s.start, city.tz)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Moon-Sign Horoscope */}
        <div className="mt-8 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-2xl font-medium text-[var(--c-ink)]">Daily Horoscope by Moon Sign (Rashi)</h3>
            <span className="text-xs text-[var(--c-muted)]">Calculated from live sidereal Moon transit</span>
          </div>

          <div className="flex flex-wrap gap-1.5 pb-4 border-b border-[var(--c-line)]">
            {SG.map((sign, i) => {
              const active = selectedRashi === i;
              return (
                <button
                  key={sign}
                  type="button"
                  onClick={() => setSelectedRashi(i)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[var(--c-gold)] bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]'
                      : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)] hover:border-[var(--c-line)] hover:text-[var(--c-ink)]'
                  }`}
                >
                  <ZodiacIcon index={i} size={14} />
                  {sign}
                </button>
              );
            })}
          </div>

          <motion.div
            key={selectedRashi}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-5 grid gap-6 md:grid-cols-[1.25fr_0.75fr] items-center"
          >
            <div>
              <p className="text-xs font-medium tracking-[0.16em] text-[var(--c-gold)]">
                {SG[selectedRashi]} ({SS[selectedRashi]}) · Moon in House {horoscope.houseFromMoon}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--c-body)]">{horoscope.text}</p>
              <p className="mt-2.5 text-xs text-[var(--c-muted)]">
                Jupiter sits in your {horoscope.jupHouse}th house ({horoscope.jupOk ? 'supportive' : 'steady'}). Saturn transits your {horoscope.satHouse}th house ({horoscope.satOk ? 'supportive' : 'asks for discipline'}).
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href="#kundli-section"
                  className="text-xs font-semibold text-[var(--c-gold)] underline underline-offset-4 hover:text-[#F5D78A]"
                >
                  See your full personal Kundli · {formatINR(CFG.chartPrice)}
                </a>
                <a href="#tools-section" className="text-xs text-[var(--c-muted)] hover:text-[var(--c-ink)]">
                  Pull today&apos;s Graha Card →
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Career', score: horoscope.career },
                { label: 'Love', score: horoscope.love },
                { label: 'Finance', score: horoscope.money },
                { label: 'Vitality', score: horoscope.health },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3">
                  <div className="flex justify-between">
                    <span className="text-[var(--c-muted)]">{m.label}</span>
                    <span className="font-mono-tabular font-semibold text-[var(--c-gold)]">{m.score}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#211B15]">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#8A1830] to-[#E3BC66]" style={{ width: `${m.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
