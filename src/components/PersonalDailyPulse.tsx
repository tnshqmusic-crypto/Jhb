import { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Compass, Moon, ShieldCheck, Sparkles, Sun, Timer } from 'lucide-react';
import { useBirthProfile } from '../context/BirthProfileContext';
import { useLanguage } from '../context/LanguageContext';
import { DL, DY, PN, SG, SS } from '../engine/astroData';
import {
  buildAntardashas,
  computeLivePanchang,
  formatTimeLocal,
  getNakshatraInfo,
  localToUtcMs,
  siderealAt,
} from '../engine/astrology';

const TARA_INFO: Array<{ name: string; hi: string; score: number; tone: 'good' | 'steady' | 'care'; note: string }> = [
  { name: 'Janma', hi: 'जन्म', score: 62, tone: 'steady', note: 'Heightened sensitivity; focus on rest, intuition & routine.' },
  { name: 'Sampat', hi: 'सम्पत्', score: 92, tone: 'good', note: 'Wealth & ease; strong day for proposals, purchases & progress.' },
  { name: 'Vipat', hi: 'विपत्', score: 38, tone: 'care', note: 'Friction risk; double-check travel, promises & sharp words.' },
  { name: 'Kshema', hi: 'क्षेम', score: 86, tone: 'good', note: 'Wellbeing & protection; ideal for health, family & healing.' },
  { name: 'Pratyak', hi: 'प्रत्यक्', score: 42, tone: 'care', note: 'Slow lanes; avoid forcing outcomes — clear pending tasks.' },
  { name: 'Sadhana', hi: 'साधना', score: 88, tone: 'good', note: 'Achievement window; push your highest-leverage work forward.' },
  { name: 'Naidhana', hi: 'नैधन', score: 34, tone: 'care', note: 'Low-margin day; postpone irreversible decisions if possible.' },
  { name: 'Mitra', hi: 'मित्र', score: 84, tone: 'good', note: 'Warm allies; great for collaboration, outreach & honest talks.' },
  { name: 'Param Mitra', hi: 'परम मित्र', score: 95, tone: 'good', note: 'Peak grace; rare supportive flow for key launches & commitments.' },
];

const CHANDRA_HOUSE_THEMES: Record<number, string> = {
  1: 'Self, energy & fresh starts',
  2: 'Wealth, voice & family values',
  3: 'Courage, outreach & short trips',
  4: 'Home, peace & emotional roots',
  5: 'Creativity, love & sharp intellect',
  6: 'Routine, health & clearing obstacles',
  7: 'Partnerships, clients & harmony',
  8: 'Deep focus, research & transformation',
  9: 'Fortune, learning & mentors',
  10: 'Career visibility & leadership',
  11: 'Gains, friends & milestones',
  12: 'Solitude, rest & closure',
};

interface PersonalDailyPulseProps {
  onOpenKundli: () => void;
  onOpenToday: () => void;
  onAskAboutSky: (summary: string) => void;
}

export function PersonalDailyPulse({ onOpenKundli, onOpenToday, onAskAboutSky }: PersonalDailyPulseProps) {
  const { profile, hasProfile } = useBirthProfile();
  const { lang } = useLanguage();

  const live = useMemo(() => {
    const now = Date.now();
    const p = computeLivePanchang(now, 28.61, 77.21, 'Asia/Kolkata');
    const currentChog = p.dayChoghadiya.find((s) => s.isCurrent) || p.nightChoghadiya.find((s) => s.isCurrent);
    return { now, panchang: p, currentChog };
  }, []);

  const personal = useMemo(() => {
    if (!hasProfile || !profile.dob) return null;
    const birthMs = localToUtcMs(profile.dob, profile.tob || '12:00', 'Asia/Kolkata');
    if (Number.isNaN(birthMs)) return null;

    const natalMoonLon = siderealAt('Mo', birthMs);
    const natalMoonSign = Math.floor(natalMoonLon / 30);
    const natalNk = getNakshatraInfo(natalMoonLon);

    // Tara Bala (1..9 cycle from natal Nakshatra to today's Moon Nakshatra)
    const diffNk = (live.panchang.nakshatra.index - natalNk.index + 27) % 27;
    const taraIdx = diffNk % 9;
    const tara = TARA_INFO[taraIdx];

    // Chandra Bala (house count from natal Moon sign)
    const chandraHouse = ((live.panchang.moonSign - natalMoonSign + 12) % 12) + 1;

    // Sade Sati check (Saturn in 12th, 1st, or 2nd from natal Moon)
    const satDist = (live.panchang.saturnSign - natalMoonSign + 12) % 12;
    const sadeSati =
      satDist === 11 ? 'Rising Phase' : satDist === 0 ? 'Peak Phase' : satDist === 1 ? 'Setting Phase' : 'Not Active';

    // Vimshottari Mahadasha & Antardasha live progress
    const nkSpan = 40 / 3;
    const startLordIdx = natalNk.index % 9;
    const firstLord = DL[startLordIdx];
    const usedFrac = (natalMoonLon - natalNk.index * nkSpan) / nkSpan;
    const msYear = 365.25 * 864e5;
    let cursor = birthMs - usedFrac * DY[firstLord] * msYear;

    let activeMaha: [typeof firstLord, number, number] = [firstLord, cursor, cursor + DY[firstLord] * msYear];
    for (let i = 0; i < 9; i++) {
      const lord = DL[(startLordIdx + i) % 9];
      const dur = DY[lord] * msYear;
      const end = cursor + dur;
      if (live.now >= cursor && live.now < end) {
        activeMaha = [lord, cursor, end];
        break;
      }
      cursor = end;
    }
    const antars = buildAntardashas(activeMaha[0], activeMaha[1]);
    const activeAntar = antars.find((a) => live.now >= a[1] && live.now < a[2]) || antars[0];
    const antarPct = Math.max(2, Math.min(98, Math.round(((live.now - activeAntar[1]) / (activeAntar[2] - activeAntar[1])) * 100)));
    const daysLeft = Math.max(0, Math.ceil((activeAntar[2] - live.now) / 864e5));

    return {
      natalMoonSign,
      natalNk,
      tara,
      chandraHouse,
      chandraTheme: CHANDRA_HOUSE_THEMES[chandraHouse],
      sadeSati,
      activeMaha,
      activeAntar,
      antarPct,
      daysLeft,
    };
  }, [hasProfile, profile.dob, profile.tob, live]);

  return (
    <section aria-label="Daily Cosmic Briefing" className="no-print relative py-6">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="sky-portal overflow-hidden rounded-[26px] border border-[#E3BC66]/35 p-5 sm:p-7 text-[#F7F3EA]"
        >
          {/* Header Row */}
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#E6C26E] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                {personal
                  ? lang === 'hi'
                    ? `${profile.name || 'आपकी'} आज की ग्रह दशा`
                    : `${profile.name ? `${profile.name}'s` : 'Your'} Personal Sky Today`
                  : lang === 'hi'
                    ? 'आज का लाइव आकाश संक्षेप'
                    : "Today's Live Sky Briefing"}
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-white">
                {live.panchang.weekday} · {live.panchang.tithi} · {live.panchang.nakshatra.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={onOpenToday}
                className="rounded-lg border border-white/18 bg-white/6 px-3.5 py-2 font-medium text-[#E8EEF9] transition-colors hover:border-[#E6C26E] hover:text-[#F4D98D]"
              >
                Full Panchang
              </button>
              <button
                type="button"
                onClick={
                  personal
                    ? () =>
                        onAskAboutSky(
                          `Today's Tara Bala: ${personal.tara.name} (${personal.tara.score}%), Moon in House ${personal.chandraHouse} from natal ${SG[personal.natalMoonSign]} Moon, Running ${PN[personal.activeMaha[0]]}–${PN[personal.activeAntar[0]]} Dasha (${personal.daysLeft}d left).`
                        )
                    : onOpenKundli
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2 font-semibold text-[#1E1404] transition-transform hover:-translate-y-0.5"
              >
                {personal ? 'Ask About Today' : 'Personalize With My Birth Date'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {personal ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Tara Bala */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="flex items-center justify-between text-[11px] text-[#B8C6E6]">
                  <span className="inline-flex items-center gap-1.5">
                    <Compass className="h-3.5 w-3.5 text-[#E6C26E]" />
                    Tara Bala
                  </span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      personal.tara.tone === 'good'
                        ? 'text-[#5DD3A0]'
                        : personal.tara.tone === 'care'
                          ? 'text-[#F5B971]'
                          : 'text-[#E6C26E]'
                    }`}
                  >
                    {personal.tara.score}%
                  </span>
                </div>
                <div className="mt-2 font-display text-2xl text-white">
                  {personal.tara.name}{' '}
                  <span className="text-base text-[#E6C26E]/80">({personal.tara.hi})</span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#CBD5F0]">{personal.tara.note}</p>
              </div>

              {/* Chandra Bala */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="flex items-center justify-between text-[11px] text-[#B8C6E6]">
                  <span className="inline-flex items-center gap-1.5">
                    <Moon className="h-3.5 w-3.5 text-[#E6C26E]" />
                    Moon Transit
                  </span>
                  <span className="font-mono-tabular text-[#E6C26E]">H{personal.chandraHouse}</span>
                </div>
                <div className="mt-2 font-display text-2xl text-white">
                  {SG[live.panchang.moonSign]}{' '}
                  <span className="text-sm font-sans text-[#B8C6E6]">({SS[live.panchang.moonSign]})</span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#CBD5F0]">{personal.chandraTheme}</p>
              </div>

              {/* Running Dasha Progress */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="flex items-center justify-between text-[11px] text-[#B8C6E6]">
                  <span className="inline-flex items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5 text-[#E6C26E]" />
                    Active Dasha
                  </span>
                  <span className="font-mono-tabular text-[#CBD5F0]">{personal.daysLeft}d left</span>
                </div>
                <div className="mt-2 font-display text-2xl text-white">
                  {PN[personal.activeMaha[0]]}–{PN[personal.activeAntar[0]]}
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C89A3E] to-[#F5DA92]"
                    style={{ width: `${personal.antarPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#B8C6E6]">
                  {personal.antarPct}% through current Antardasha
                </p>
              </div>

              {/* Saturn / Power Window */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="flex items-center justify-between text-[11px] text-[#B8C6E6]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#E6C26E]" />
                    Sade Sati Status
                  </span>
                  <span className="text-[#5DD3A0] font-semibold">
                    {personal.sadeSati === 'Not Active' ? 'Clear' : 'Active'}
                  </span>
                </div>
                <div className="mt-2 font-display text-2xl text-white">{personal.sadeSati}</div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#CBD5F0]">
                  {live.currentChog
                    ? `Current Choghadiya: ${live.currentChog.name} (${live.currentChog.quality}) till ${formatTimeLocal(live.currentChog.end, 'Asia/Kolkata')}.`
                    : `Saturn transiting ${SG[live.panchang.saturnSign]} right now.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="inline-flex items-center gap-1.5 text-[#B8C6E6]">
                  <Sun className="h-3.5 w-3.5 text-[#E6C26E]" />
                  Sidereal Sun
                </div>
                <div className="mt-1.5 font-display text-2xl text-white">{SG[live.panchang.sunSign]}</div>
                <div className="text-[#B8C6E6]">{SS[live.panchang.sunSign]} · {live.panchang.paksha}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="inline-flex items-center gap-1.5 text-[#B8C6E6]">
                  <Moon className="h-3.5 w-3.5 text-[#E6C26E]" />
                  Sidereal Moon
                </div>
                <div className="mt-1.5 font-display text-2xl text-white">{SG[live.panchang.moonSign]}</div>
                <div className="text-[#B8C6E6]">{live.panchang.nakshatra.name} · Pada {live.panchang.nakshatra.pada}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <div className="text-[#B8C6E6]">Current Choghadiya</div>
                <div className="mt-1.5 font-display text-2xl text-[#F4D98D]">
                  {live.currentChog ? live.currentChog.name : live.panchang.yoga}
                </div>
                <div className="text-[#B8C6E6]">
                  {live.currentChog ? `${live.currentChog.quality} · ${formatTimeLocal(live.currentChog.end, 'Asia/Kolkata')}` : live.panchang.karana}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E6C26E]/30 bg-[#E6C26E]/10 p-4">
                <div className="text-[#F4D98D] font-semibold">Unlock Personal Tara Bala</div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#E3E9F7]">
                  Enter your birth date once above to see your daily luck score, Sade Sati check, and live Dasha meter right here.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
