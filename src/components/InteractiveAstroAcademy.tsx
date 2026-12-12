import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, CheckCircle2, HelpCircle, Lightbulb, RotateCcw, Share2, ShieldCheck, XCircle } from 'lucide-react';
import { PC, PN, PN_HI, PlanetKey } from '../engine/astroData';
import { ShareCardModal } from './ShareCardModal';

interface QuizQ {
  q: string;
  options: string[];
  correct: number;
  why: string;
}

const QUIZ_QUESTIONS: QuizQ[] = [
  {
    q: 'Why does Vedic astrology prioritize your Moon sign (Rashi) over your Sun sign?',
    options: [
      'The Moon is brighter in the night sky',
      'Moon changes sign every ~2.25 days and governs mind, emotion & Dasha timing',
      'The Sun is ignored in Vedic charts',
      'Moon signs never change across time zones',
    ],
    correct: 1,
    why: 'Your Moon sign sets your Janma Nakshatra—which determines the entire 120-year Vimshottari Dasha timeline and reflects how your mind experiences life events.',
  },
  {
    q: 'Roughly how wide is the Lahiri Ayanamsa gap between Vedic (sidereal) and Western (tropical) zodiacs today?',
    options: ['Around 5°', 'Around 12°', 'Around 24°', 'Around 45°'],
    correct: 2,
    why: 'Because Earth’s axis slowly wobbles (precession), the two zodiacs have drifted ~24°15′ apart—which is why your Vedic sign often shifts back one sign!',
  },
  {
    q: 'Which planet in Vedic astrology rules structure, discipline, karmic patience, and Sade Sati?',
    options: ['Mars (Mangal)', 'Saturn (Shani)', 'Rahu', 'Mercury (Budh)'],
    correct: 1,
    why: 'Saturn spends ~2.5 years per sign (~7.5 years over Moon’s neighboring signs for Sade Sati), rewarding honest effort, consistency, and maturity.',
  },
  {
    q: 'What does a Retrograde (Vakri) planet actually signify in classical Jyotish?',
    options: [
      'It is guaranteed to bring bad luck',
      'It is physically moving backward in space',
      'It appears backward from Earth and carries extra inward focus & cheshta bala (strength)',
      'It cancels all positive yogas in the chart',
    ],
    correct: 2,
    why: 'Retrograde is an optical perspective from Earth. Classically, retrograde planets gain strong motivational drive (cheshta bala) and invite revision or mastery.',
  },
  {
    q: 'What is the 9th Divisional Chart (D9 Navamsha) famously used to examine?',
    options: [
      'Only your childhood school grades',
      'Marriage, dharma, inner strength, and how planets mature in the second half of life',
      'Only short daily travel',
      'Only your lucky clothing color',
    ],
    correct: 1,
    why: 'D9 Navamsha is considered the fruit of the birth chart—showing planetary integrity, relationship harmony, and long-term resilience.',
  },
  {
    q: 'When two true planets (Ma, Me, Ju, Ve, Sa) sit within 1° of each other, what rare event occurs?',
    options: ['Gandanta', 'Sade Sati', 'Graha Yuddha (Planetary War)', 'Vargottama'],
    correct: 2,
    why: 'Graha Yuddha happens when two star-planets come within 1° longitude. The brighter planet takes lead, and themes of the other planet require extra clarity.',
  },
  {
    q: 'What does "Vargottama" mean for a planet in a birth chart?',
    options: [
      'It occupies the same zodiac sign in both D1 (birth) and D9 (Navamsha) charts',
      'It sits in the 1st house only',
      'It is combust near the Sun',
      'It belongs to an earth element sign',
    ],
    correct: 0,
    why: 'Vargottama planets act like they are in their own strong ground—creating authentic alignment between outer actions and inner purpose.',
  },
  {
    q: 'Which houses are called the "Dusthana" (challenging/transformative) houses?',
    options: ['1, 4, 7, 10', '2, 5, 9, 11', '6, 8, 12', '3, 6, 10, 11'],
    correct: 2,
    why: 'Houses 6 (debts/service/health), 8 (deep transformation/hidden knowledge), and 12 (rest/foreign lands/letting go) drive growth through adaptation.',
  },
  {
    q: 'Which planet rules the longest Mahadasha in the 120-year Vimshottari cycle?',
    options: ['Saturn (19 yrs)', 'Jupiter (16 yrs)', 'Venus (20 yrs)', 'Rahu (18 yrs)'],
    correct: 2,
    why: 'Venus Mahadasha lasts a full 20 years—followed closely by Saturn (19), Rahu (18), Mercury (17), and Jupiter (16).',
  },
  {
    q: 'How should Mangal Dosha (Mars placement in H1/2/4/7/8/12) be evaluated responsibly?',
    options: [
      'Always panic and reject every match immediately',
      'Ignore Mars entirely',
      'Judge calmly with cancellations, Jupiter aspects, age maturity, and both charts together',
      'Assume it only affects Mondays',
    ],
    correct: 2,
    why: 'Classical texts list dozens of natural cancellations for Mangal Dosha (such as matching intensity, sign dignity, or Jupiter’s aspect). Fear sells remedies; real Jyotish brings clarity.',
  },
];

interface HouseInfo {
  num: number;
  sanskrit: string;
  title: string;
  pillar: 'Dharma' | 'Artha' | 'Kama' | 'Moksha';
  nature: string;
  karaka: string;
  body: string;
  secret: string;
  strongPlanet: string;
}

const HOUSES_12: HouseInfo[] = [
  { num: 1, sanskrit: 'Tanu Bhava', title: 'Self & Vitality', pillar: 'Dharma', nature: 'Kendra + Trikona', karaka: 'Sun', body: 'Head & brain', secret: 'Your Lagna sets the entire house order of your chart—even a 4-minute birth time shift can change it.', strongPlanet: 'Radiant presence, strong instincts, clear physical recovery, and self-directed choices.' },
  { num: 2, sanskrit: 'Dhana Bhava', title: 'Wealth & Speech', pillar: 'Artha', nature: 'Maraka / Sustainer', karaka: 'Jupiter', body: 'Face, voice & right eye', secret: 'Not just money earned—it reveals what you accumulate, keep, and how honestly your voice carries weight.', strongPlanet: 'Steady savings, persuasive voice, grounded family roots, and disciplined habits.' },
  { num: 3, sanskrit: 'Sahaja Bhava', title: 'Courage & Skills', pillar: 'Kama', nature: 'Upachaya (grows with age)', karaka: 'Mars', body: 'Hands, shoulders & ears', secret: 'The true house of self-made effort, writing, digital media, short journeys, and siblings.', strongPlanet: 'Fearless initiative, creative communication, sharp hands-on craft, and entrepreneurial grit.' },
  { num: 4, sanskrit: 'Sukha Bhava', title: 'Home & Peace', pillar: 'Moksha', nature: 'Kendra (pillar)', karaka: 'Moon', body: 'Chest, heart & lungs', secret: 'Even high fame feels empty if the 4th house lacks quiet emotional safety and inner calm.', strongPlanet: 'Emotional warmth, supportive property/home stability, and a restful sanctuary mind.' },
  { num: 5, sanskrit: 'Putra Bhava', title: 'Intellect & Joy', pillar: 'Dharma', nature: 'Trikona (fortune)', karaka: 'Jupiter', body: 'Upper stomach & heart-mind', secret: 'Stores Purva Punya—merit and natural creative intelligence carried forward effortlessly.', strongPlanet: 'Original thinking, joyful romance, creative flair, wise decisions, and blessed learning.' },
  { num: 6, sanskrit: 'Ripu Bhava', title: 'Work & Resilience', pillar: 'Artha', nature: 'Upachaya + Dusthana', karaka: 'Mars / Saturn', body: 'Digestive tract & immunity', secret: 'A quiet superpower house: strong 6th placements excel at solving problems, competition, and healing.', strongPlanet: 'Ability to defeat obstacles, disciplined daily routines, strong service ethics, and endurance.' },
  { num: 7, sanskrit: 'Yuvati Bhava', title: 'Partnerships & Trade', pillar: 'Kama', nature: 'Kendra (mirror)', karaka: 'Venus', body: 'Lower back & kidneys', secret: 'Shows the traits you seek in a spouse AND business partners—plus how the outer public perceives you.', strongPlanet: 'Balanced marriage, magnetic rapport, fair negotiations, and thriving client relationships.' },
  { num: 8, sanskrit: 'Randhra Bhava', title: 'Transformation & Depth', pillar: 'Moksha', nature: 'Dusthana (hidden)', karaka: 'Saturn', body: 'Pelvis & longevity', secret: 'Rules astrology, psychology, research, inheritance, and sudden rebirths after intense chapters.', strongPlanet: 'Uncanny intuition, fearless investigative depth, resilience in crisis, and lasting legacy.' },
  { num: 9, sanskrit: 'Dharma Bhava', title: 'Fortune & Mentors', pillar: 'Dharma', nature: 'Trikona (grace)', karaka: 'Jupiter / Sun', body: 'Thighs & hips', secret: 'The highest grace house—higher wisdom, ethical luck, pilgrimages, father/mentors, and purpose.', strongPlanet: 'Natural timing, trustworthy mentors, broad worldview, and principled expansion.' },
  { num: 10, sanskrit: 'Karma Bhava', title: 'Career & Legacy', pillar: 'Artha', nature: 'Kendra + Upachaya', karaka: 'Mercury / Saturn / Sun / Jupiter', body: 'Knees & joints', secret: 'The midday sky peak—what society remembers you for doing repeatedly and reliably.', strongPlanet: 'Visible leadership, respected reputation, steady career elevation, and public trust.' },
  { num: 11, sanskrit: 'Labha Bhava', title: 'Gains & Networks', pillar: 'Kama', nature: 'Upachaya (compounding)', karaka: 'Jupiter', body: 'Calves & ankles', secret: 'Turns effort into measurable rewards, big friendships, communities, and fulfilled ambitions.', strongPlanet: 'Consistent income flow, influential allies, compounding returns, and big-picture wins.' },
  { num: 12, sanskrit: 'Vyaya Bhava', title: 'Rest & Liberation', pillar: 'Moksha', nature: 'Dusthana (release)', karaka: 'Saturn / Ketu', body: 'Feet & left eye', secret: 'Governs sleep quality, foreign lands, meditation, charity, and knowing when to let go gracefully.', strongPlanet: 'Restorative sleep, international connections, peaceful detachment, and deep inner freedom.' },
];

// Simple click positions in 400x400 North Indian diamond
const HOUSE_BTN_POS: Record<number, { x: number; y: number }> = {
  1: { x: 200, y: 102 },
  2: { x: 100, y: 46 },
  3: { x: 46, y: 100 },
  4: { x: 102, y: 200 },
  5: { x: 46, y: 300 },
  6: { x: 100, y: 354 },
  7: { x: 200, y: 298 },
  8: { x: 300, y: 354 },
  9: { x: 354, y: 300 },
  10: { x: 298, y: 200 },
  11: { x: 354, y: 100 },
  12: { x: 300, y: 46 },
};

const MYTHS = [
  { myth: 'Mangal Dosha ruins marriage.', truth: 'Over 40% of charts show Mars in a sensitive house. Classical texts list dozens of cancellations—judge both charts together calmly.' },
  { myth: 'Sade Sati only brings disaster.', truth: 'Saturn simply removes what isn’t built on truth. Many people marry, buy property, or reach peak career discipline during Sade Sati.' },
  { myth: 'Retrograde planets are weak or cursed.', truth: 'Retrograde planets gain strong inward drive (cheshta bala). They often create deep specialists, thinkers, and late-blooming mastery.' },
  { myth: 'Debilitated planets can never succeed.', truth: 'Neecha Bhanga Raja Yoga turns initial struggle into extraordinary late strength—especially when supported by kendra placement or D9.' },
  { myth: 'Every problem needs an expensive gemstone.', truth: 'Gemstones amplify a planet—good or bad. Practical habits, timing, charity, and mantra alignment work safely for almost everyone.' },
  { myth: 'Kaal Sarp Yoga traps your entire life.', truth: 'It does not appear in core Parashari classics. Many globally respected leaders and scientists have all planets between Rahu and Ketu.' },
  { myth: 'Your Sun sign predicts your whole year.', truth: 'Daily predictions ignore your rising Lagna, exact Moon Nakshatra, and running Mahadasha—three layers that actually move events.' },
  { myth: 'Astrology removes your free will.', truth: 'Jyotish literally means “light.” It illuminates weather and timing so you choose wisely—it never dictates helplessness.' },
];

const DASHA_GUIDE: Record<PlanetKey, { years: number; season: string; gift: string; trap: string; habit: string }> = {
  Su: { years: 6, season: 'Visibility, authority & self-command', gift: 'Stepping into clear leadership and honor', trap: 'Ego friction with elders or bosses', habit: 'Consistent sunrise wake-up and calm accountability' },
  Mo: { years: 10, season: 'Emotional rhythm, home & public rapport', gift: 'Deep intuition, warmth, and popularity', trap: 'Mood swings & over-absorbing others’ stress', habit: 'Protect 7–8 hours of sleep & hydrate cleanly' },
  Ma: { years: 7, season: 'Action, courage, property & drive', gift: 'High energy to execute bold moves swiftly', trap: 'Impulsive arguments or rushed decisions', habit: 'Channel intensity into daily strength exercise' },
  Ra: { years: 18, season: 'Ambition, pivots & foreign horizons', gift: 'Unconventional breakthroughs & rapid scale', trap: 'Chasing shortcuts or restless dissatisfaction', habit: 'Verify contracts twice & keep routines grounded' },
  Ju: { years: 16, season: 'Wisdom, expansion, children & mentors', gift: 'Lasting growth, grace, and trusted counsel', trap: 'Over-optimism or neglecting practical detail', habit: 'Teach, study deeply & stay humbly curious' },
  Sa: { years: 19, season: 'Duty, structure & compounding mastery', gift: 'Permanent achievements built on real grit', trap: 'Fatigue, cynicism, or resisting patience', habit: 'Keep strict daily order & respect elders/workers' },
  Me: { years: 17, season: 'Intellect, business, craft & networks', gift: 'Agile earning, writing, trade & skill mastery', trap: 'Scattered focus or over-analyzing simple choices', habit: 'Write down priorities daily; finish one task first' },
  Ke: { years: 7, season: 'Clarity, detachment & inner truth', gift: 'Spiritual breakthroughs, research & clean endings', trap: 'Disconnection or sudden apathy toward duties', habit: 'Quiet daily stillness + finish open commitments' },
  Ve: { years: 20, season: 'Love, comfort, artistry & prosperity', gift: 'Refined taste, harmony & financial ease', trap: 'Indulgence, avoidance, or comfort-zone drift', habit: 'Honor beauty with modest discipline & gratitude' },
};

export function InteractiveAstroAcademy() {
  const [mode, setMode] = useState<'quiz' | 'houses' | 'myths' | 'dasha'>('quiz');

  // Quiz state
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  // Houses & Dasha & Myths state
  const [activeHouse, setActiveHouse] = useState<number>(1);
  const [flippedMyths, setFlippedMyths] = useState<Record<number, boolean>>({});
  const [dashaPlanet, setDashaPlanet] = useState<PlanetKey>('Ju');
  const [shareOpen, setShareOpen] = useState(false);

  const currentQ = QUIZ_QUESTIONS[qIdx];
  const houseInfo = HOUSES_12[activeHouse - 1];
  const dashaInfo = DASHA_GUIDE[dashaPlanet];

  const handlePick = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === currentQ.correct) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (qIdx + 1 >= QUIZ_QUESTIONS.length) {
      setFinished(true);
    } else {
      setQIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const restartQuiz = () => {
    setQIdx(0);
    setPicked(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
  };

  const rankLabel =
    score >= 9 ? 'Nakshatra Sage' : score >= 7 ? 'Jyotish Scholar' : score >= 4 ? 'Sky Reader' : 'Cosmic Seeker';

  return (
    <section id="academy-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--c-gold)] uppercase">
              Interactive Learning Lab
            </p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Play, explore &amp; actually learn Jyotish
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--c-body)]">
              No confusing jargon walls. Test your astrology intuition, tap any of the 12 houses to learn what it
              really rules, bust scary myths, or preview every Mahadasha chapter.
            </p>
          </div>

          <div className="flex flex-wrap rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-1 text-xs shadow-[var(--c-shadow)] self-start lg:self-auto">
            {[
              { id: 'quiz' as const, label: 'Astro Quiz' },
              { id: 'houses' as const, label: '12-House Map' },
              { id: 'myths' as const, label: 'Myth vs Truth' },
              { id: 'dasha' as const, label: 'Dasha Guide' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id)}
                className={`rounded-lg px-3.5 py-2 font-semibold transition-colors whitespace-nowrap ${
                  mode === t.id
                    ? 'bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] text-[#1E1404]'
                    : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* 1. INTERACTIVE ASTRO QUIZ */}
          {mode === 'quiz' && (
            <motion.div
              key="acad-quiz"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-8 rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 sm:p-8 shadow-[var(--c-shadow)] max-w-[820px] mx-auto"
            >
              {finished ? (
                <div className="text-center py-6 space-y-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--c-gold-soft)] text-[var(--c-gold)]">
                    <Award className="h-8 w-8" />
                  </div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-[var(--c-gold)] uppercase">
                    Your Astrology Rank
                  </p>
                  <h3 className="font-display text-4xl font-medium text-[var(--c-ink)]">{rankLabel}</h3>
                  <p className="font-mono-tabular text-lg font-semibold text-[var(--c-gold)]">
                    {score} / {QUIZ_QUESTIONS.length} Correct
                  </p>
                  <p className="mx-auto max-w-[46ch] text-sm text-[var(--c-body)]">
                    Ready to see how these exact rules apply to your own birth chart? Generate your free Janma Kundli
                    right above and inspect your Dasha, Lagna, and houses live.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-5 py-2.5 text-xs font-semibold text-[var(--c-gold)] hover:border-[var(--c-gold)]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share Rank Card
                    </button>
                    <button
                      type="button"
                      onClick={restartQuiz}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line-gold)] px-5 py-2.5 text-xs font-semibold text-[var(--c-ink)] hover:border-[var(--c-gold)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Play Again
                    </button>
                    <a
                      href="#kundli-section"
                      className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-2.5 text-xs font-semibold text-[#1E1404]"
                    >
                      Try My Own Kundli →
                    </a>
                  </div>
                  <ShareCardModal
                    open={shareOpen}
                    onClose={() => setShareOpen(false)}
                    data={{
                      kind: 'quiz',
                      eyebrow: 'Vedastro Jyotish Quiz',
                      title: rankLabel,
                      subtitle: 'Interactive Vedic Astrology Challenge',
                      highlightLabel: 'Final Score',
                      highlightValue: `${score} / ${QUIZ_QUESTIONS.length}`,
                      stats: [
                        { label: 'Accuracy', value: `${Math.round((score / QUIZ_QUESTIONS.length) * 100)}%` },
                        { label: 'Best Streak', value: `${streak}` },
                        { label: 'Level', value: rankLabel },
                        { label: 'Tradition', value: 'Sidereal Vedic' },
                      ],
                      footerNote: 'Test your own sky knowledge · Vedastro',
                    }}
                  />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular font-semibold text-[var(--c-gold)]">
                      Question {qIdx + 1} of {QUIZ_QUESTIONS.length}
                    </span>
                    <span className="text-[var(--c-muted)] font-mono-tabular">
                      Score: <strong className="text-[var(--c-ink)]">{score}</strong>
                      <span className="mx-2 opacity-40">·</span>
                      Streak: <strong className="text-[var(--c-emerald)]">{streak}</strong>
                    </span>
                  </div>

                  {/* Clean progress track */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--c-elevated)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#C89A3E] to-[#E6C26E] transition-all duration-300"
                      style={{ width: `${((qIdx + (picked !== null ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100}%` }}
                    />
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-medium leading-snug text-[var(--c-ink)]">
                    {currentQ.q}
                  </h3>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {currentQ.options.map((opt, idx) => {
                      const isPicked = picked === idx;
                      const isRight = idx === currentQ.correct;
                      let cls = 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-ink)] hover:border-[var(--c-gold)]';
                      if (picked !== null) {
                        if (isRight) cls = 'border-[var(--c-emerald)] bg-[var(--c-emerald-soft)] text-[var(--c-ink)]';
                        else if (isPicked) cls = 'border-[var(--c-danger)] bg-red-500/10 text-[var(--c-ink)]';
                        else cls = 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)] opacity-70';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handlePick(idx)}
                          disabled={picked !== null}
                          className={`flex items-start justify-between gap-2.5 rounded-xl border p-4 text-left text-sm font-medium transition-all ${cls}`}
                        >
                          <span>{opt}</span>
                          {picked !== null && isRight && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--c-emerald)] mt-0.5" />
                          )}
                          {picked !== null && isPicked && !isRight && (
                            <XCircle className="h-4 w-4 shrink-0 text-[var(--c-danger)] mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {picked !== null && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-gold-soft)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="text-sm text-[var(--c-ink)] leading-relaxed flex items-start gap-2.5">
                        <Lightbulb className="h-4 w-4 shrink-0 text-[var(--c-gold)] mt-1" />
                        <span>{currentQ.why}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-2.5 text-xs font-semibold text-[#1E1404] whitespace-nowrap shrink-0"
                      >
                        {qIdx + 1 >= QUIZ_QUESTIONS.length ? 'See My Rank' : 'Next Question →'}
                      </button>
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* 2. INTERACTIVE 12-HOUSE LIFE MAP */}
          {mode === 'houses' && (
            <motion.div
              key="acad-houses"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-8 grid gap-8 lg:grid-cols-[420px_1fr] items-center"
            >
              {/* Deep-Sapphire Clickable 12-House Diamond */}
              <div className="sky-portal rounded-2xl border border-[#E3BC66]/35 p-5 mx-auto w-full max-w-[420px]">
                <p className="text-center text-[11px] font-medium tracking-[0.16em] text-[#F4D98D] uppercase mb-3">
                  Tap Any House (1 – 12)
                </p>
                <svg viewBox="0 0 400 400" className="w-full h-auto block select-none">
                  <rect x={8} y={8} width={384} height={384} rx={8} fill="#0E1733" fillOpacity={0.75} stroke="#E6C26E" strokeWidth={1.6} />
                  <path d="M8 8L392 392M392 8L8 392" stroke="#E6C26E" strokeOpacity={0.45} strokeWidth={1.1} />
                  <path d="M200 8L392 200L200 392L8 200Z" fill="#E6C26E" fillOpacity={0.05} stroke="#E6C26E" strokeOpacity={0.75} strokeWidth={1.4} />

                  {HOUSES_12.map((h) => {
                    const pos = HOUSE_BTN_POS[h.num];
                    const selected = activeHouse === h.num;
                    return (
                      <g
                        key={h.num}
                        transform={`translate(${pos.x} ${pos.y})`}
                        onClick={() => setActiveHouse(h.num)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={selected ? 25 : 20}
                          fill={selected ? '#E6C26E' : '#16244F'}
                          stroke={selected ? '#FFF8EA' : '#E6C26E'}
                          strokeOpacity={selected ? 1 : 0.65}
                          strokeWidth={selected ? 2 : 1.1}
                        />
                        <text
                          y={5}
                          textAnchor="middle"
                          fill={selected ? '#191306' : '#F6F2E9'}
                          fontSize={selected ? 15 : 13}
                          fontWeight={700}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {h.num}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Clean House Deep-Read Panel */}
              <div className="rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 sm:p-8 shadow-[var(--c-shadow)] space-y-5">
                <div className="border-b border-[var(--c-line)] pb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-[var(--c-gold)] uppercase">
                      House {houseInfo.num} · {houseInfo.sanskrit}
                    </p>
                    <h3 className="mt-1 font-display text-4xl font-medium text-[var(--c-ink)]">
                      {houseInfo.title}
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-[var(--c-muted)]">
                    {houseInfo.pillar} Pillar
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                    <div className="text-[var(--c-muted)]">House Type</div>
                    <div className="mt-1 font-semibold text-[var(--c-ink)]">{houseInfo.nature}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                    <div className="text-[var(--c-muted)]">Natural Karaka</div>
                    <div className="mt-1 font-semibold text-[var(--c-ink)]">{houseInfo.karaka}</div>
                  </div>
                  <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5">
                    <div className="text-[var(--c-muted)]">Body Area</div>
                    <div className="mt-1 font-semibold text-[var(--c-ink)]">{houseInfo.body}</div>
                  </div>
                </div>

                <div className="space-y-3 text-sm leading-relaxed">
                  <p className="text-[var(--c-body)]">
                    <strong className="text-[var(--c-ink)]">Insider Insight: </strong>
                    {houseInfo.secret}
                  </p>
                  <div className="rounded-xl border border-[var(--c-emerald)]/30 bg-[var(--c-emerald-soft)] p-4 text-[var(--c-ink)]">
                    <strong className="text-[var(--c-emerald)]">When well-supported: </strong>
                    {houseInfo.strongPlanet}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 3. MYTH VS CLASSICAL TRUTH FLIP CARDS */}
          {mode === 'myths' && (
            <motion.div
              key="acad-myths"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {MYTHS.map((m, i) => {
                const open = !!flippedMyths[i];
                return (
                  <button
                    key={m.myth}
                    type="button"
                    onClick={() => setFlippedMyths((prev) => ({ ...prev, [i]: !prev[i] }))}
                    className={`flex min-h-[185px] flex-col justify-between rounded-2xl border p-5 text-left transition-all shadow-[var(--c-shadow)] ${
                      open
                        ? 'border-[var(--c-emerald)]/45 bg-[var(--c-emerald-soft)]'
                        : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-gold)]'
                    }`}
                  >
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase">
                        {open ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5 text-[var(--c-emerald)]" />
                            <span className="text-[var(--c-emerald)]">Classical Truth</span>
                          </>
                        ) : (
                          <>
                            <HelpCircle className="h-3.5 w-3.5 text-[var(--c-amber)]" />
                            <span className="text-[var(--c-amber)]">Common Myth</span>
                          </>
                        )}
                      </div>
                      <p className="mt-3 font-display text-xl leading-snug text-[var(--c-ink)] font-medium">
                        {open ? m.truth : `“${m.myth}”`}
                      </p>
                    </div>
                    <span className="mt-4 text-[11px] font-medium text-[var(--c-muted)]">
                      {open ? 'Tap to see myth again' : 'Tap to reveal truth →'}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          )}

          {/* 4. DASHA LIFE-CHAPTER GUIDE */}
          {mode === 'dasha' && (
            <motion.div
              key="acad-dasha"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr] items-start"
            >
              <div className="grid grid-cols-3 gap-2.5">
                {(['Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me', 'Ke', 'Ve'] as PlanetKey[]).map((k) => {
                  const active = dashaPlanet === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDashaPlanet(k)}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-gold)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-xl text-[var(--c-ink)]">{PN[k]}</span>
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PC[k] }} />
                      </div>
                      <div className="mt-1 font-mono-tabular text-xs font-semibold text-[var(--c-gold)]">
                        {DASHA_GUIDE[k].years} yrs
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 sm:p-8 shadow-[var(--c-shadow)] space-y-5">
                <div className="border-b border-[var(--c-line)] pb-4 flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-[var(--c-gold)] uppercase">
                      Vimshottari Life Chapter
                    </p>
                    <h3 className="mt-1 font-display text-4xl text-[var(--c-ink)]">
                      {PN[dashaPlanet]} ({PN_HI[dashaPlanet]}) Mahadasha
                    </h3>
                  </div>
                  <div className="font-mono-tabular text-2xl font-semibold text-[var(--c-gold)]">
                    {dashaInfo.years} Years
                  </div>
                </div>

                <p className="text-base font-medium text-[var(--c-ink)]">{dashaInfo.season}</p>

                <div className="grid gap-3 sm:grid-cols-2 text-sm">
                  <div className="rounded-xl border border-[var(--c-emerald)]/30 bg-[var(--c-emerald-soft)] p-4">
                    <div className="text-xs font-semibold text-[var(--c-emerald)]">Peak Gift</div>
                    <p className="mt-1 text-[var(--c-ink)]">{dashaInfo.gift}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--c-amber)]/30 bg-[var(--c-amber-soft)] p-4">
                    <div className="text-xs font-semibold text-[var(--c-amber)]">Watch Out For</div>
                    <p className="mt-1 text-[var(--c-ink)]">{dashaInfo.trap}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 text-sm text-[var(--c-body)]">
                  <strong className="text-[var(--c-ink)]">Grounded Daily Practice: </strong>
                  {dashaInfo.habit}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
