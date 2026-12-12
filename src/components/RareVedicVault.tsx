import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Compass, KeyRound, Search, Sparkles } from 'lucide-react';
import { useBirthProfile } from '../context/BirthProfileContext';
import {
  G9,
  NK,
  PN,
  PlanetKey,
  SG,
  SS,
} from '../engine/astroData';
import {
  calcChart,
  getNakshatraInfo,
  getVargaSign,
  localToUtcMs,
  resolvePlace,
  rv,
  siderealAt,
} from '../engine/astrology';

interface NakshatraLore {
  name: string;
  lord: PlanetKey;
  deity: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  yoni: string;
  symbol: string;
  shakti: string;
  gift: string;
  shadow: string;
}

const NAKSHATRA_CODEX: NakshatraLore[] = [
  { name: 'Ashwini', lord: 'Ke', deity: 'Ashwini Kumaras', gana: 'Deva', yoni: 'Horse', symbol: 'Horse head', shakti: 'Shidhra Vyapani — swift healing', gift: 'Instant recovery & pioneering courage', shadow: 'Impatience & unfinished starts' },
  { name: 'Bharani', lord: 'Ve', deity: 'Yama', gana: 'Manushya', yoni: 'Elephant', symbol: 'Yoni / vessel', shakti: 'Apabharani — carrying things away', gift: 'Unmatched endurance & moral spine', shadow: 'Possessiveness & silent resentment' },
  { name: 'Krittika', lord: 'Su', deity: 'Agni', gana: 'Rakshasa', yoni: 'Sheep', symbol: 'Razor / flame', shakti: 'Dahana — purifying fire', gift: 'Cutting through illusion with clarity', shadow: 'Harsh criticism when frustrated' },
  { name: 'Rohini', lord: 'Mo', deity: 'Brahma / Prajapati', gana: 'Manushya', yoni: 'Serpent', symbol: 'Ox cart', shakti: 'Rohana — rapid growth', gift: 'Magnetism, beauty & abundance', shadow: 'Attachment to comfort & envy' },
  { name: 'Mrigashira', lord: 'Ma', deity: 'Soma', gana: 'Deva', yoni: 'Serpent', symbol: 'Deer head', shakti: 'Prinana — giving fulfillment', gift: 'Relentless curiosity & sharp taste', shadow: 'Restless searching without landing' },
  { name: 'Ardra', lord: 'Ra', deity: 'Rudra', gana: 'Manushya', yoni: 'Dog', symbol: 'Teardrop / diamond', shakti: 'Yatna — breakthrough through effort', gift: 'Brilliant depth after emotional storms', shadow: 'Over-intensity & sharp words' },
  { name: 'Punarvasu', lord: 'Ju', deity: 'Aditi', gana: 'Deva', yoni: 'Cat', symbol: 'Quiver of arrows', shakti: 'Vasutva Prapana — gaining wealth/safety', gift: 'Graceful bounce-back & generosity', shadow: 'Idealizing the past or drifting' },
  { name: 'Pushya', lord: 'Sa', deity: 'Brihaspati', gana: 'Deva', yoni: 'Sheep', symbol: 'Lotus / udder', shakti: 'Brahmavarchasa — spiritual radiance', gift: 'Deeply trusted counsel & discipline', shadow: 'Over-functioning for ungrateful people' },
  { name: 'Ashlesha', lord: 'Me', deity: 'Nagas', gana: 'Rakshasa', yoni: 'Cat', symbol: 'Coiled serpent', shakti: 'Vishashleshana — inflicting/binding venom', gift: 'Laser psychological intuition', shadow: 'Guardedness & controlling instincts' },
  { name: 'Magha', lord: 'Ke', deity: 'Pitris (Ancestors)', gana: 'Rakshasa', yoni: 'Rat', symbol: 'Royal throne', shakti: 'Tyage Kshepani — leaving the body behind', gift: 'Natural stature & ancestral duty', shadow: 'Stubborn pride & living by status' },
  { name: 'Purva Phalguni', lord: 'Ve', deity: 'Bhaga', gana: 'Manushya', yoni: 'Rat', symbol: 'Hammock / front legs', shakti: 'Prajanana — creative procreation', gift: 'Warm charm, artistry & joy', shadow: 'Delaying hard work for comfort' },
  { name: 'Uttara Phalguni', lord: 'Su', deity: 'Aryaman', gana: 'Manushya', yoni: 'Cow', symbol: 'Bedstead back legs', shakti: 'Chayani — steady prosperity via union', gift: 'Dependable vows & civic honor', shadow: 'Rigid expectations in partnership' },
  { name: 'Hasta', lord: 'Mo', deity: 'Savitar', gana: 'Deva', yoni: 'Buffalo', symbol: 'Open palm', shakti: 'Hasta Sthapaniya — holding what you seek', gift: 'Masterful craft, wit & dexterity', shadow: 'Overthinking & subtle trickery' },
  { name: 'Chitra', lord: 'Ma', deity: 'Tvashtar', gana: 'Rakshasa', yoni: 'Tiger', symbol: 'Bright jewel', shakti: 'Punya Chayani — accumulating merit', gift: 'Architectural eye & striking aura', shadow: 'Perfectionism & vanity' },
  { name: 'Swati', lord: 'Ra', deity: 'Vayu', gana: 'Deva', yoni: 'Buffalo', symbol: 'Young shoot in wind', shakti: 'Pradhvamsa — scattering like wind', gift: 'Independent tact & trade mastery', shadow: 'Indecision & avoidance of roots' },
  { name: 'Vishakha', lord: 'Ju', deity: 'Indra-Agni', gana: 'Rakshasa', yoni: 'Tiger', symbol: 'Triumphal arch', shakti: 'Vyapani — achieving diverse fruits', gift: 'Single-minded, unstoppable ambition', shadow: 'Rivalry & restlessness after winning' },
  { name: 'Anuradha', lord: 'Sa', deity: 'Mitra', gana: 'Deva', yoni: 'Deer', symbol: 'Lotus in mud', shakti: 'Radhana — worship & devotion', gift: 'Magnetic loyalty & occult insight', shadow: 'Quiet jealousy or emotional withdrawal' },
  { name: 'Jyeshtha', lord: 'Me', deity: 'Indra', gana: 'Rakshasa', yoni: 'Deer', symbol: 'Earring / umbrella', shakti: 'Arohana — rising & conquering', gift: 'Senior protective command under crisis', shadow: 'Isolation & fear of being outshone' },
  { name: 'Mula', lord: 'Ke', deity: 'Nirriti', gana: 'Rakshasa', yoni: 'Dog', symbol: 'Tied roots', shakti: 'Barhana — uprooting to destroy/rebuild', gift: 'Fearless truth-seeking to root cause', shadow: 'Burning bridges too swiftly' },
  { name: 'Purva Ashadha', lord: 'Ve', deity: 'Apas (Water)', gana: 'Manushya', yoni: 'Monkey', symbol: 'Elephant tusk / fan', shakti: 'Varchograhana — invigoration', gift: 'Persuasive confidence & renewal', shadow: 'Unwillingness to accept correction' },
  { name: 'Uttara Ashadha', lord: 'Su', deity: 'Vishvadevas', gana: 'Manushya', yoni: 'Mongoose', symbol: 'Plank / tusk', shakti: 'Apradhrisya — unchallengeable victory', gift: 'Late-blooming, permanent authority', shadow: 'Carrying burdens completely alone' },
  { name: 'Shravana', lord: 'Mo', deity: 'Vishnu', gana: 'Deva', yoni: 'Monkey', symbol: 'Ear / three footprints', shakti: 'Samhanana — connecting people & truth', gift: 'Deep listening, memory & wisdom', shadow: 'Sensitivity to gossip or rumors' },
  { name: 'Dhanishta', lord: 'Ma', deity: 'Eight Vasus', gana: 'Rakshasa', yoni: 'Lion', symbol: 'Flute / drum', shakti: 'Khyapayitri — abundance & fame', gift: 'Timing, rhythm & wealth instinct', shadow: 'Emotional detachment in close ties' },
  { name: 'Shatabhisha', lord: 'Ra', deity: 'Varuna', gana: 'Rakshasa', yoni: 'Horse', symbol: 'Empty circle (100 healers)', shakti: 'Bheshaja — healing through truth', gift: 'Systems thinker & rare healer mind', shadow: 'Secrecy, skepticism & loneliness' },
  { name: 'Purva Bhadrapada', lord: 'Ju', deity: 'Aja Ekapada', gana: 'Manushya', yoni: 'Lion', symbol: 'Two-faced man / sword', shakti: 'Yajamana Udyamana — spiritual fire', gift: 'Catalytic intensity & higher ideals', shadow: 'Extremes of optimism & cynicism' },
  { name: 'Uttara Bhadrapada', lord: 'Sa', deity: 'Ahir Budhnya', gana: 'Manushya', yoni: 'Cow', symbol: 'Twin back legs', shakti: 'Varshodyamana — bringing rain/stability', gift: 'Oceanic calm, depth & compassion', shadow: 'Over-passivity or retreating too far' },
  { name: 'Revati', lord: 'Me', deity: 'Pushan', gana: 'Deva', yoni: 'Elephant', symbol: 'Pair of fish / drum', shakti: 'Kshiradyapani — nourishing journeys', gift: 'Protective guide through transitions', shadow: 'Absorbing others’ emotions easily' },
];

interface SecretConcept {
  id: string;
  title: string;
  sanskrit: string;
  rarity: string;
  summary: string;
  howToSpot: string;
  meaning: string;
}

const RARE_CONCEPTS: SecretConcept[] = [
  {
    id: 'gandanta',
    title: 'Gandanta (Karmic Knot)',
    sanskrit: 'गण्डान्त',
    rarity: 'High Impact · Rarely Explained',
    summary: 'The three razor-thin junctions where Water signs dissolve into Fire signs: Pisces–Aries, Cancer–Leo, and Scorpio–Sagittarius (±3°20′).',
    howToSpot: 'Moon, Lagna, or any planet sitting within 3°20′ on either side of 0°, 120°, or 240° sidereal.',
    meaning: 'Represents unfinished karmic transitions between lifetimes. Creates intense early chapters, deep intuition, and sudden spiritual awakenings when transited.',
  },
  {
    id: 'pushkara',
    title: 'Pushkara Navamsha & Bhaga',
    sanskrit: 'पुष्कर नवांश',
    rarity: 'Classical Secret · Healing Degree',
    summary: 'Specific degrees inside every zodiac sign that act like cosmic nourishment oases—even a debilitated planet here rebounds powerfully.',
    howToSpot: 'Certain Navamsha padas ruled exclusively by natural benefics (Jupiter, Venus, Mercury, Moon) in exact degree windows.',
    meaning: 'Planets in Pushkara degrees protect health, restore fortune after crises, and grant unusual resilience during difficult Dashas.',
  },
  {
    id: 'mrityu',
    title: 'Mrityu Bhaga (Fate Degrees)',
    sanskrit: 'मृत्यु भाग',
    rarity: 'Precision Degree Technique',
    summary: 'One exact degree per sign for each planet (e.g., Sun at 20° Aries, Moon at 26° Taurus) marked sensitive in Phaladeepika & Brihat Parashara.',
    howToSpot: 'Check if a planet’s degree in its sign sits within ±1° of its classical Mrityu Bhaga table degree.',
    meaning: 'Never read with fear: it simply marks a hyper-sensitive life area requiring patience, clean routines, and conscious decisions during its Dasha.',
  },
  {
    id: 'graha-yuddha',
    title: 'Graha Yuddha (Planetary War)',
    sanskrit: 'ग्रह युद्ध',
    rarity: 'Astronomical Rare Event',
    summary: 'Occurs whenever two true star-planets (Mars, Mercury, Jupiter, Venus, Saturn) sit within 1° longitude of each other.',
    howToSpot: 'Look for separation < 1° between any pair of Ma, Me, Ju, Ve, Sa (Sun, Moon, Rahu, Ketu do not enter war).',
    meaning: 'The brighter planet (or northern latitude) takes victory; the defeated planet delivers mixed results until its Dasha matures and clarifies priority.',
  },
  {
    id: 'vipareeta',
    title: 'Vipareeta Raja Yoga',
    sanskrit: 'विपरीत राजयोग',
    rarity: 'Hidden Rise-From-Ashes Yoga',
    summary: 'When lords of the difficult dusthana houses (6th, 8th, 12th) occupy each other’s dusthana houses without benefic dilution.',
    howToSpot: 'Harsha (6th lord in 6/8/12), Sarala (8th lord in 6/8/12), or Vimala (12th lord in 6/8/12).',
    meaning: 'Turns competition, crises, or isolation into unexpected breakthroughs—often producing quiet self-made leaders who thrive when others fold.',
  },
  {
    id: 'vargottama',
    title: 'Vargottama Strength',
    sanskrit: 'वर्गोत्तम',
    rarity: 'D1–D9 Inner Alignment',
    summary: 'When a planet (or Lagna) lands in the exact same zodiac sign in both the birth chart (D1) and the soul/marriage chart (D9 Navamsha).',
    howToSpot: 'Compare each planet’s D1 sign against its D9 Navamsha sign—an exact match confers Vargottama status.',
    meaning: 'Signals authentic alignment between outer actions and inner soul intent. Results become unusually steady and trustworthy across time.',
  },
  {
    id: 'kharesh',
    title: '22nd Drekkana & 64th Navamsha',
    sanskrit: 'खरेष · ६४ नवांश',
    rarity: 'Deep Predictive Key',
    summary: 'Two advanced sensitive points counted directly from Lagna and Moon (the 8th house in D3 Drekkana and D9 Navamsha).',
    howToSpot: 'Computed as the 22nd D3 segment from Lagna and the 64th D9 segment from natal Moon or Lagna.',
    meaning: 'Experienced astrologers watch Saturn, Rahu, or Mars transits over these two hidden signs to identify health caution or transformative turning points.',
  },
  {
    id: 'kemadruma',
    title: 'Kemadruma & Bhanga',
    sanskrit: 'केमद्रुम भङ्ग',
    rarity: 'Misunderstood Classic',
    summary: 'Formed when no planet (except Sun/Rahu/Ketu) occupies the 2nd or 12th sign from Moon—often wrongly feared online.',
    howToSpot: 'Check Moon’s flanking signs; then check cancellation (Bhanga): any planet in a kendra from Lagna or Moon largely cancels it!',
    meaning: 'Even when active, modern practice reads it as emotional self-reliance—a thinker who must intentionally build steady community roots.',
  },
];

// Classical Mrityu Bhaga (approx Moon degree per sign from Phaladeepika, Aries..Pisces)
const MOON_MRITYU_DEG = [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12];

export function RareVedicVault() {
  const { profile } = useBirthProfile();
  const [tab, setTab] = useState<'codex' | 'hidden' | 'concepts'>('codex');
  const [search, setSearch] = useState('');
  const [ganaFilter, setGanaFilter] = useState<'All' | 'Deva' | 'Manushya' | 'Rakshasa'>('All');
  const [selectedConcept, setSelectedConcept] = useState<string>(RARE_CONCEPTS[0].id);

  // Hidden Chart Points calculator state
  const [calcDob, setCalcDob] = useState(() => profile.dob || '1996-11-14');
  const [calcTob, setCalcTob] = useState(() => profile.tob || '08:35');
  const [calcPob, setCalcPob] = useState(() => profile.pob || 'Jaipur, Rajasthan');

  useEffect(() => {
    if (profile.dob) setCalcDob(profile.dob);
    if (profile.tob) setCalcTob(profile.tob);
    if (profile.pob) setCalcPob(profile.pob);
  }, [profile.dob, profile.tob, profile.pob]);
  const [calcResult, setCalcResult] = useState<{
    lagnaSign: number;
    moonSign: number;
    d22Sign: number;
    d22Lord: PlanetKey;
    n64FromMoon: number;
    n64FromLagna: number;
    gandantaPlanets: string[];
    vargottamaPlanets: string[];
    moonMrityuClose: boolean;
    moonDeg: number;
    mrityuTarget: number;
  } | null>(null);
  const [calcBusy, setCalcBusy] = useState(false);

  const liveMoonNkIdx = useMemo(() => getNakshatraInfo(siderealAt('Mo', Date.now())).index, []);

  const filteredCodex = useMemo(
    () =>
      NAKSHATRA_CODEX.filter((n) => {
        if (ganaFilter !== 'All' && n.gana !== ganaFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          n.name.toLowerCase().includes(q) ||
          n.deity.toLowerCase().includes(q) ||
          n.yoni.toLowerCase().includes(q) ||
          n.shakti.toLowerCase().includes(q)
        );
      }),
    [search, ganaFilter]
  );

  const runHiddenCalc = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!calcDob || !calcTob) return;
    setCalcBusy(true);
    const place = (await resolvePlace(calcPob.trim())) || {
      lat: 26.91,
      lon: 75.79,
      tz: 'Asia/Kolkata',
      label: calcPob.trim() || 'Jaipur, Rajasthan',
    };
    const utc = localToUtcMs(calcDob, calcTob, place.tz);
    const ch = calcChart(utc, place.lat, place.lon);
    const s = ch.sid;
    const lagnaSign = Math.floor(s.As / 30);
    const moonSign = Math.floor(s.Mo / 30);
    const d3Lagna = getVargaSign(3, s.As);
    const d22Sign = (d3Lagna + 7) % 12; // 8th sign from D3 Lagna = 22nd Drekkana!
    const lordMap: PlanetKey[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'];
    const n64FromMoon = (getVargaSign(9, s.Mo) + 3) % 12; // 4th sign in D9 = 64th Navamsha!
    const n64FromLagna = (getVargaSign(9, s.As) + 3) % 12;

    const gandantaPlanets = (['As', ...G9] as Array<PlanetKey | 'As'>)
      .filter((k) => {
        const l = rv(s[k]);
        return [0, 120, 240].some((j) => Math.min(Math.abs(l - j), 360 - Math.abs(l - j)) <= 3.3334);
      })
      .map((k) => (k === 'As' ? 'Lagna' : PN[k]));

    const vargottamaPlanets = (['As', ...G9] as Array<PlanetKey | 'As'>)
      .filter((k) => Math.floor(s[k] / 30) === getVargaSign(9, s[k]))
      .map((k) => (k === 'As' ? 'Lagna' : PN[k]));

    const moonDeg = s.Mo % 30;
    const mrityuTarget = MOON_MRITYU_DEG[moonSign];
    const moonMrityuClose = Math.abs(moonDeg - mrityuTarget) <= 1.2;

    setCalcResult({
      lagnaSign,
      moonSign,
      d22Sign,
      d22Lord: lordMap[d22Sign],
      n64FromMoon,
      n64FromLagna,
      gandantaPlanets,
      vargottamaPlanets,
      moonMrityuClose,
      moonDeg,
      mrityuTarget,
    });
    setCalcBusy(false);
  };

  const activeConcept = RARE_CONCEPTS.find((c) => c.id === selectedConcept) || RARE_CONCEPTS[0];

  return (
    <section id="rare-vault-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">
              <BookOpen className="h-3.5 w-3.5" />
              Advanced Classical Archives
            </p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Rare Vedic wisdom most sites omit
            </h2>
            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--c-muted)]">
              Explore the hidden Shakti of all 27 Nakshatras, compute your rare 22nd Drekkana &amp; 64th Navamsha,
              or decode Gandanta, Pushkara, Mrityu Bhaga, and Graha Yuddha.
            </p>
          </div>

          <div className="flex flex-wrap rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] p-1 text-xs self-start md:self-auto">
            {[
              { id: 'codex' as const, label: '27 Nakshatra Codex' },
              { id: 'hidden' as const, label: 'Hidden Chart Points' },
              { id: 'concepts' as const, label: 'Rare Yogas & Knots' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-md px-3.5 py-2 font-medium transition-colors whitespace-nowrap ${
                  tab === t.id ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* TAB 1: 27 NAKSHATRA SECRET CODEX */}
          {tab === 'codex' && (
            <motion.div
              key="vault-codex"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mt-8 space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative max-w-[340px] w-full">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--c-muted)]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search deity, animal totem, shakti..."
                    className="w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] py-2 pl-9 pr-3 text-xs text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  {(['All', 'Deva', 'Manushya', 'Rakshasa'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGanaFilter(g)}
                      className={`rounded-md border px-3 py-1.5 transition-colors ${
                        ganaFilter === g
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)] font-medium'
                          : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCodex.map((nk) => {
                  const idx = NK.indexOf(nk.name as (typeof NK)[number]);
                  const isLiveMoon = idx === liveMoonNkIdx;
                  return (
                    <div
                      key={nk.name}
                      className={`rounded-xl border p-4.5 transition-colors ${
                        isLiveMoon
                          ? 'border-[var(--c-gold)] bg-gradient-to-b from-[#1E1710] to-[#0D0A0E]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-tabular text-[10px] text-[var(--c-muted)]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {isLiveMoon && (
                              <span className="text-[10px] font-semibold tracking-wider text-[var(--c-gold)]">
                                MOON TODAY
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 font-display text-2xl text-[var(--c-ink)]">{nk.name}</h3>
                        </div>
                        <span className="text-[10.5px] font-medium text-[var(--c-muted)]">
                          {PN[nk.lord]} · {nk.gana}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 border-y border-[var(--c-line)] py-2.5 text-[11px]">
                        <div>
                          <span className="text-[var(--c-muted)]">Deity</span>
                          <div className="text-[var(--c-body)]">{nk.deity}</div>
                        </div>
                        <div>
                          <span className="text-[var(--c-muted)]">Yoni Totem</span>
                          <div className="text-[var(--c-body)]">{nk.yoni}</div>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs">
                        <div>
                          <span className="text-[var(--c-gold)] font-medium">Shakti: </span>
                          <span className="text-[var(--c-body)]">{nk.shakti}</span>
                        </div>
                        <div>
                          <span className="text-[var(--c-emerald)] font-medium">Gift: </span>
                          <span className="text-[var(--c-muted)]">{nk.gift}</span>
                        </div>
                        <div>
                          <span className="text-[var(--c-amber)] font-medium">Shadow: </span>
                          <span className="text-[var(--c-muted)]">{nk.shadow}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* TAB 2: RARE HIDDEN CHART POINTS CALCULATOR */}
          {tab === 'hidden' && (
            <motion.div
              key="vault-hidden"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr] items-start"
            >
              <form
                onSubmit={runHiddenCalc}
                className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 space-y-4"
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--c-gold)]">
                  <KeyRound className="h-3.5 w-3.5" />
                  Kharesh &amp; 64th Navamsha Finder
                </div>
                <p className="text-xs text-[var(--c-muted)] leading-relaxed">
                  Instantly reveal classical fate points rarely calculated by free websites: 22nd Drekkana, 64th Navamsha,
                  Gandanta knots, Vargottama alignments, and Moon Mrityu Bhaga.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rv-dob" className="block text-[11px] text-[var(--c-muted)]">Date of birth</label>
                    <input
                      id="rv-dob"
                      type="date"
                      value={calcDob}
                      onChange={(e) => setCalcDob(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-2.5 py-2 text-xs font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="rv-tob" className="block text-[11px] text-[var(--c-muted)]">Birth time</label>
                    <input
                      id="rv-tob"
                      type="time"
                      value={calcTob}
                      onChange={(e) => setCalcTob(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-2.5 py-2 text-xs font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="rv-pob" className="block text-[11px] text-[var(--c-muted)]">Birth city</label>
                  <input
                    id="rv-pob"
                    type="text"
                    value={calcPob}
                    onChange={(e) => setCalcPob(e.target.value)}
                    placeholder="Jaipur, Rajasthan"
                    className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2 text-xs text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={calcBusy}
                  className="w-full rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] py-2.5 text-xs font-semibold text-[var(--c-on-gold)] hover:brightness-105"
                >
                  {calcBusy ? 'Computing…' : 'Reveal Hidden Chart Points'}
                </button>
              </form>

              <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 min-h-[280px]">
                {!calcResult ? (
                  <div className="flex h-full min-h-[230px] flex-col items-center justify-center text-center">
                    <Compass className="h-9 w-9 text-[var(--c-gold)]/60" />
                    <p className="mt-3 font-display text-2xl text-[var(--c-ink)]">
                      Your hidden karmic coordinates await
                    </p>
                    <p className="mt-1 text-xs text-[var(--c-muted)] max-w-[40ch]">
                      Tap &ldquo;Reveal Hidden Chart Points&rdquo; to scan your D3 Drekkana, D9 Navamsha, Gandanta junctions, and Vargottama alignment.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                        <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--c-gold)]">
                          22ND DREKKANA (KHARESH)
                        </div>
                        <div className="mt-1 font-display text-2xl text-[var(--c-ink)]">
                          {SG[calcResult.d22Sign]} ({SS[calcResult.d22Sign]})
                        </div>
                        <p className="mt-1 text-xs text-[var(--c-muted)]">
                          Ruled by <strong className="text-[var(--c-ink)]">{PN[calcResult.d22Lord]}</strong>. Watch major Saturn/Rahu transits across this sign for transformative resets.
                        </p>
                      </div>

                      <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-4">
                        <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--c-gold)]">
                          64TH NAVAMSHA (CHANDRA)
                        </div>
                        <div className="mt-1 font-display text-2xl text-[var(--c-ink)]">
                          {SG[calcResult.n64FromMoon]} ({SS[calcResult.n64FromMoon]})
                        </div>
                        <p className="mt-1 text-xs text-[var(--c-muted)]">
                          From Lagna: <strong className="text-[var(--c-ink)]">{SG[calcResult.n64FromLagna]}</strong>. Key timing marker for inner shifts and relationship maturity.
                        </p>
                      </div>

                      <div className="rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] p-4">
                        <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--c-emerald)]">
                          VARGOTTAMA ALIGNMENT (D1 = D9)
                        </div>
                        <div className="mt-1 font-display text-xl text-[var(--c-ink)]">
                          {calcResult.vargottamaPlanets.length
                            ? calcResult.vargottamaPlanets.join(', ')
                            : 'None exact'}
                        </div>
                        <p className="mt-1 text-xs text-[var(--c-muted)]">
                          {calcResult.vargottamaPlanets.length
                            ? 'Same sign in birth & Navamsha chart—unusually steady, authentic planetary strength.'
                            : 'No exact D1–D9 sign repetition; results shift dynamically as D9 matures after age 30.'}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[var(--c-amber)]/35 bg-[var(--c-amber-soft)] p-4">
                        <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--c-amber)]">
                          GANDANTA &amp; MRITYU SCAN
                        </div>
                        <div className="mt-1 font-display text-xl text-[var(--c-ink)]">
                          {calcResult.gandantaPlanets.length
                            ? calcResult.gandantaPlanets.join(', ')
                            : 'Clear of Gandanta'}
                        </div>
                        <p className="mt-1 text-xs text-[var(--c-muted)]">
                          Moon degree: <span className="font-mono-tabular text-[var(--c-ink)]">{calcResult.moonDeg.toFixed(1)}° {SG[calcResult.moonSign]}</span>{' '}
                          (Mrityu ref {calcResult.mrityuTarget}°) —{' '}
                          {calcResult.moonMrityuClose ? 'close, stay mindful during Moon transits.' : 'comfortably clear.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 3: RARE YOGAS & TANTRIK CONCEPTS */}
          {tab === 'concepts' && (
            <motion.div
              key="vault-concepts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] items-start"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {RARE_CONCEPTS.map((c) => {
                  const active = c.id === selectedConcept;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedConcept(c.id)}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                          : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                      }`}
                    >
                      <div className="text-[10.5px] text-[var(--c-gold)]">{c.sanskrit}</div>
                      <div className="mt-1 font-display text-xl text-[var(--c-ink)] leading-tight">{c.title}</div>
                      <div className="mt-1 text-[10.5px] text-[var(--c-muted)]">{c.rarity}</div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[var(--c-line)] bg-gradient-to-b from-[var(--c-surface)] to-[var(--c-surface-soft)] p-6 space-y-4">
                <div className="border-b border-[var(--c-line)] pb-4">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-[var(--c-gold)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {activeConcept.rarity}
                  </div>
                  <h3 className="mt-1.5 font-display text-3xl text-[var(--c-ink)]">
                    {activeConcept.title}{' '}
                    <span className="text-[var(--c-gold)] font-normal text-2xl">({activeConcept.sanskrit})</span>
                  </h3>
                </div>

                <p className="text-sm leading-relaxed text-[var(--c-body)]">{activeConcept.summary}</p>

                <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 text-xs space-y-1">
                  <div className="font-semibold text-[var(--c-gold)]">How Classical Astrologers Spot It</div>
                  <p className="text-[var(--c-body)] leading-relaxed">{activeConcept.howToSpot}</p>
                </div>

                <div className="rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] p-4 text-xs space-y-1">
                  <div className="font-semibold text-[var(--c-emerald)]">Practical Meaning in Your Life</div>
                  <p className="text-[var(--c-body)] leading-relaxed">{activeConcept.meaning}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
