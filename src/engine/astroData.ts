export type PlanetKey = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke';
export type SevenPlanetKey = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa';

export const G9: PlanetKey[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'];
export const G7: SevenPlanetKey[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];

export const SG = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const;

export const SS = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena',
] as const;

export const SIGN_ELEMENTS = ['Fire', 'Earth', 'Air', 'Water'] as const;
export const SIGN_MODALITIES = ['Cardinal', 'Fixed', 'Dual'] as const;
export const SGL: SevenPlanetKey[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'];

export const PN: Record<PlanetKey, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter',
  Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu',
};

export const PN_SHORT: Record<PlanetKey, string> = {
  Su: 'Su', Mo: 'Mo', Ma: 'Ma', Me: 'Me', Ju: 'Ju',
  Ve: 'Ve', Sa: 'Sa', Ra: 'Ra', Ke: 'Ke',
};

export const PN_HI: Record<PlanetKey, string> = {
  Su: 'सूर्य', Mo: 'चंद्र', Ma: 'मंगल', Me: 'बुध', Ju: 'गुरु',
  Ve: 'शुक्र', Sa: 'शनि', Ra: 'राहु', Ke: 'केतु',
};

export const PC: Record<PlanetKey, string> = {
  Su: '#F4B13E', Mo: '#DCE3F0', Ma: '#D2452F', Me: '#4FB286', Ju: '#E6C04D',
  Ve: '#F1D2E6', Sa: '#9DB2F5', Ra: '#B39DD6', Ke: '#A98262',
};

export const NK = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
] as const;

export const NT = [
  'Quick, pioneering, with a natural healing instinct',
  'Intense, responsible, capable of carrying heavy duties',
  'Sharp, truthful, purifying like disciplined fire',
  'Charming, creative, drawn to beauty and comfort',
  'Curious seeker, perceptive, always exploring',
  'Deep emotional currents, transformative, incisive mind',
  'Resilient, returns stronger after setbacks, optimistic',
  'Nurturing, principled, naturally trusted by others',
  'Perceptive, strategic, quietly protective of boundaries',
  'Regal, proud of lineage, seeks dignity and honour',
  'Warm, artistic, finds joy in connection and craft',
  'Reliable, generous, steadfast in keeping promises',
  'Skilled hands, quick wit, resourceful under pressure',
  'Creative, striking presence, eye for precision',
  'Independent, adaptable, natural flair for exchange',
  'Goal-driven, resolute, powerfully ambitious',
  'Loyal, devoted, thrives in purposeful alliances',
  'Protective, senior aura, carries authority naturally',
  'Investigative, seeks root truth, rebuilds from scratch',
  'Confident, persuasive, hard to divert from purpose',
  'Principled, patient, built for lasting achievement',
  'Attentive listener and learner with natural counsel',
  'Rhythmic, ambitious, oriented toward tangible wealth',
  'Private, analytical healer, unconventional thinker',
  'Intense, idealistic, catalytic in transformation',
  'Deep, calm, wise, drawn toward lasting meaning',
  'Gentle, protective, helps others navigate transitions',
] as const;

export const LT = [
  'Bold and direct, a self-starter. You act first and refine as you go; measured patience multiplies your results.',
  'Steady, grounded, and security-minded. You build carefully over time and hold firmly to what matters.',
  'Curious, swift, and articulate. Many interests energize you; single-pointed focus turns raw talent into mastery.',
  'Sensitive, protective, and deeply intuitive. Emotional safety shapes your choices and fuels quiet strength.',
  'Warm, dignified, and naturally visible. You thrive when given clear responsibility and genuine respect.',
  'Analytical, practical, and observant. You spot flaws others miss and refine systems into quiet excellence.',
  'Diplomatic, aesthetic, and partnership-oriented. Harmony matters deeply; decisive boundaries bring you peace.',
  'Intense, private, and relentlessly persistent. You read beneath the surface and transform through crisis.',
  'Optimistic, principled, and freedom-seeking. Higher learning, travel, and clear philosophy sustain your spirit.',
  'Disciplined, ambitious, and quietly resilient. Your strongest results compound with patience and structure.',
  'Independent, original, and future-facing. You instinctively look beyond convention toward wider impact.',
  'Imaginative, compassionate, and spiritually attuned. Clear personal boundaries preserve your creative gift.',
] as const;

export const DT: Record<PlanetKey, string> = {
  Su: 'authority, career visibility, vitality, father, and self-command',
  Mo: 'mind, emotional rhythm, home, mother, and public rapport',
  Ma: 'energy, courage, property, decisive action, and conflict',
  Me: 'learning, business, communication, analytics, and skill',
  Ju: 'growth, wisdom, children, mentorship, and grace',
  Ve: 'relationships, harmony, comfort, finance, and creativity',
  Sa: 'discipline, duty, structure, longevity, and earned reward',
  Ra: 'ambition, sudden pivots, foreign links, and unconventional rise',
  Ke: 'detachment, spiritual depth, research, and clean endings',
};

export const HT = [
  'self, vitality & outer identity',
  'wealth, speech & family foundation',
  'courage, siblings & daily initiative',
  'home, mother, assets & inner peace',
  'intellect, children & creative legacy',
  'work, health, debts & daily service',
  'marriage, partnerships & public trade',
  'transformation, depth & longevity',
  'fortune, dharma, mentors & long travel',
  'career, status & public authority',
  'gains, alliances & long-term wishes',
  'rest, expenses, foreign lands & liberation',
] as const;

export const GV: Record<PlanetKey, string> = {
  Su: 'authority and visibility',
  Mo: 'emotional clarity and public pull',
  Ma: 'drive, courage, and execution',
  Me: 'intellect, trade, and articulation',
  Ju: 'expansion, wisdom, and grace',
  Ve: 'harmony, luxury, and partnership',
  Sa: 'discipline and durable rewards',
  Ra: 'ambition and unconventional openings',
  Ke: 'insight, release, and deep focus',
};

export const DL: PlanetKey[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'];
export const DY: Record<PlanetKey, number> = {
  Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17,
};

export const EX: Record<SevenPlanetKey, number> = { Su: 0, Mo: 1, Ma: 9, Me: 5, Ju: 3, Ve: 11, Sa: 6 };
export const OW: Record<SevenPlanetKey, number[]> = {
  Su: [4], Mo: [3], Ma: [0, 7], Me: [2, 5], Ju: [8, 11], Ve: [1, 6], Sa: [9, 10],
};
export const CB: Partial<Record<SevenPlanetKey, number>> = {
  Mo: 12, Ma: 17, Me: 14, Ju: 11, Ve: 10, Sa: 15,
};

export const GF: Record<PlanetKey, number[]> = {
  Su: [3, 6, 10, 11],
  Mo: [1, 3, 6, 7, 10, 11],
  Ma: [3, 6, 11],
  Me: [2, 4, 6, 8, 10, 11],
  Ju: [2, 5, 7, 9, 11],
  Ve: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Sa: [3, 6, 11],
  Ra: [3, 6, 11],
  Ke: [3, 6, 11],
};

export const TN = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
] as const;

export const YN = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda',
  'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva',
  'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla',
  'Brahma', 'Indra', 'Vaidhriti',
] as const;

export const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const DR: PlanetKey[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];

export const VG: Array<[number | 'm', string, string]> = [
  [1, 'D1 Rashi', 'Main birth chart (Lagna chart): overall life pattern and physical reality.'],
  ['m', 'Chandra', 'Chart read from the Moon sign: emotional life, mindset, and public perception.'],
  [9, 'D9 Navamsha', 'Marriage, dharma, and the true mature strength of every planet.'],
  [10, 'D10 Dashamsha', 'Career, public standing, leadership, and professional rise.'],
  [7, 'D7 Saptamsha', 'Children, creative legacy, and continuity of purpose.'],
  [2, 'D2 Hora', 'Accumulated wealth, family resources, and earning temperament.'],
  [3, 'D3 Drekkana', 'Courage, siblings, effort, and short initiatives.'],
  [4, 'D4 Chaturthamsha', 'Home, property, vehicles, and fixed comfort.'],
  [12, 'D12 Dwadashamsha', 'Parents, ancestry, and inherited tendencies.'],
  [16, 'D16 Shodashamsha', 'Vehicles, luxuries, comfort, and inner contentment.'],
  [20, 'D20 Vimshamsha', 'Spiritual devotion, intuition, and inner discipline.'],
  [24, 'D24 Chaturvimshamsha', 'Education, academic depth, and technical mastery.'],
  [27, 'D27 Saptavimshamsha', 'Innate physical and mental strengths and vulnerabilities.'],
  [40, 'D40 Khavedamsha', 'Maternal-line blessings and subtle auspiciousness.'],
  [45, 'D45 Akshavedamsha', 'Paternal-line integrity, character, and discipline.'],
  [60, 'D60 Shashtiamsha', 'Fine-grain karmic signature (most sensitive to exact birth minute).'],
];

export const REMEDIES: Record<PlanetKey, {
  habit: string;
  mantra: string;
  day: string;
  charity: string;
  gemstone: string;
  caution: string;
  color: string;
  direction: string;
  number: number;
}> = {
  Su: {
    habit: 'Offer clean water to the rising Sun and honour every small promise you make.',
    mantra: 'Om Hram Hrim Hraum Sah Suryaya Namah',
    day: 'Sunday',
    charity: 'Wheat, jaggery, or copper to someone in need',
    gemstone: 'Ruby (Manikya)',
    caution: 'Wear only after checking whether Sun is functional benefic for your Lagna.',
    color: 'Warm Gold & Saffron',
    direction: 'East',
    number: 1,
  },
  Mo: {
    habit: 'Hydrate calmly, stay near natural light, and keep a steady sleep window before midnight.',
    mantra: 'Om Shram Shrim Shraum Sah Chandraya Namah',
    day: 'Monday',
    charity: 'Milk, rice, or white cloth quietly on Mondays',
    gemstone: 'Natural Pearl (Moti)',
    caution: 'Avoid if Moon rules dusthana houses (6/8/12) without chart review.',
    color: 'Pearl White & Silver',
    direction: 'North-West',
    number: 2,
  },
  Ma: {
    habit: 'Channel physical intensity into morning exercise and pause 10 seconds before heated replies.',
    mantra: 'Om Kram Krim Kraum Sah Bhaumaya Namah',
    day: 'Tuesday',
    charity: 'Red lentils (masoor dal) or food to manual workers',
    gemstone: 'Red Coral (Moonga)',
    caution: 'Never wear blindly for Mangal Dosha—verify lordship first.',
    color: 'Vermilion & Terracotta',
    direction: 'South',
    number: 9,
  },
  Me: {
    habit: 'Keep written records clean, speak plainly, and practise calm listening over rushing replies.',
    mantra: 'Om Bram Brim Braum Sah Budhaya Namah',
    day: 'Wednesday',
    charity: 'Green vegetables or stationery for students',
    gemstone: 'Emerald (Panna)',
    caution: 'Check Mercury combustion and Lagna friendship before adopting.',
    color: 'Forest Green',
    direction: 'North',
    number: 5,
  },
  Ju: {
    habit: 'Study one worthwhile subject deeply, respect teachers, and act generously without boast.',
    mantra: 'Om Gram Grim Graum Sah Gurave Namah',
    day: 'Thursday',
    charity: 'Yellow chickpeas (chana dal), books, or turmeric',
    gemstone: 'Yellow Sapphire (Pukhraj)',
    caution: 'Confirm Jupiter dignity so expansion stays balanced, not excessive.',
    color: 'Turmeric Yellow',
    direction: 'North-East',
    number: 3,
  },
  Ve: {
    habit: 'Keep your living space uncluttered, speak kindly to loved ones, and value quality over impulse.',
    mantra: 'Om Dram Drim Draum Sah Shukraya Namah',
    day: 'Friday',
    charity: 'Sweets, curd, or clean white garments',
    gemstone: 'Diamond or White Sapphire',
    caution: 'Avoid pairing randomly with Sun/Moon stones without expert review.',
    color: 'Ivory & Rose Quartz',
    direction: 'South-East',
    number: 6,
  },
  Sa: {
    habit: 'Complete neglected duties steadily, treat elders and service staff with respect, and honour routines.',
    mantra: 'Om Pram Prim Praum Sah Shanaischaraya Namah',
    day: 'Saturday',
    charity: 'Black sesame, mustard oil, or warm meals to labourers',
    gemstone: 'Blue Sapphire (Neelam)',
    caution: 'Strictly trial-test and verify chart lordship—never wear Blue Sapphire casually.',
    color: 'Indigo & Charcoal',
    direction: 'West',
    number: 8,
  },
  Ra: {
    habit: 'Cut digital noise, avoid shortcuts that trade integrity for speed, and verify facts twice.',
    mantra: 'Om Bhram Bhrim Bhraum Sah Rahave Namah',
    day: 'Saturday evening',
    charity: 'Food to strays or modest support for sanitation workers',
    gemstone: 'Hessonite (Gomed)',
    caution: 'Use only under specific Dasha guidance; grounding habits are usually safer.',
    color: 'Smoky Slate',
    direction: 'South-West',
    number: 4,
  },
  Ke: {
    habit: 'Sit in five minutes of quiet breathwork daily, simplify excess clutter, and release old grudges.',
    mantra: 'Om Sram Srim Sraum Sah Ketave Namah',
    day: 'Tuesday evening',
    charity: 'Blankets, sesame, or feeding dogs quietly',
    gemstone: "Cat's Eye (Lehsuniya)",
    caution: 'Never wear without full chart inspection; silence and service work universally.',
    color: 'Earth Ochre',
    direction: 'North-West',
    number: 7,
  },
};

export interface GrahaMeta {
  key: PlanetKey;
  hi: string;
  en: string;
  short: string;
  color: string;
  deity: string;
  element: string;
  body: string;
  rules: string;
  strengths: string;
  shadows: string;
  bestDay: string;
}

export const GRAHA_DETAILS: GrahaMeta[] = [
  { key: 'Su', hi: 'सूर्य', en: 'Sun', short: 'Soul, authority, vitality', color: '#F4B13E', deity: 'Surya Dev', element: 'Fire', body: 'Heart, eyes, spine', rules: 'Leo', strengths: 'Command, integrity, vitality, leadership', shadows: 'Ego, stubbornness, impatience with hierarchy', bestDay: 'Sunday' },
  { key: 'Mo', hi: 'चंद्र', en: 'Moon', short: 'Mind, emotion, comfort', color: '#DCE3F0', deity: 'Soma / Parvati', element: 'Water', body: 'Mind, fluids, chest', rules: 'Cancer', strengths: 'Intuition, empathy, memory, public warmth', shadows: 'Mood swings, over-attachment, restlessness', bestDay: 'Monday' },
  { key: 'Ma', hi: 'मंगल', en: 'Mars', short: 'Energy, courage, drive', color: '#D2452F', deity: 'Kartikeya / Hanuman', element: 'Fire', body: 'Blood, muscles, marrow', rules: 'Aries, Scorpio', strengths: 'Bravery, focus, technical skill, decisiveness', shadows: 'Anger, haste, impulsive confrontation', bestDay: 'Tuesday' },
  { key: 'Me', hi: 'बुध', en: 'Mercury', short: 'Speech, intellect, trade', color: '#4FB286', deity: 'Vishnu', element: 'Earth', body: 'Nerves, skin, voice', rules: 'Gemini, Virgo', strengths: 'Logic, commerce, humour, adaptability', shadows: 'Overthinking, nervousness, scattered focus', bestDay: 'Wednesday' },
  { key: 'Ju', hi: 'गुरु', en: 'Jupiter', short: 'Wisdom, fortune, growth', color: '#E6C04D', deity: 'Brihaspati / Dakshinamurti', element: 'Ether', body: 'Liver, vitality, fat', rules: 'Sagittarius, Pisces', strengths: 'Ethics, wisdom, prosperity, mentorship', shadows: 'Over-optimism, complacency, preaching', bestDay: 'Thursday' },
  { key: 'Ve', hi: 'शुक्र', en: 'Venus', short: 'Love, art, harmony', color: '#F1D2E6', deity: 'Lakshmi / Shukracharya', element: 'Water', body: 'Repro, kidneys, throat', rules: 'Taurus, Libra', strengths: 'Grace, diplomacy, artistry, wealth flow', shadows: 'Indulgence, comparison, avoidance of tension', bestDay: 'Friday' },
  { key: 'Sa', hi: 'शनि', en: 'Saturn', short: 'Discipline, karma, depth', color: '#9DB2F5', deity: 'Shani Dev / Shiva', element: 'Air', body: 'Bones, joints, teeth', rules: 'Capricorn, Aquarius', strengths: 'Endurance, realism, mastery through time', shadows: 'Delay, heaviness, fear of scarcity', bestDay: 'Saturday' },
  { key: 'Ra', hi: 'राहु', en: 'Rahu', short: 'Ambition, foreign, pivot', color: '#B39DD6', deity: 'Durga / Bhairava', element: 'Air', body: 'Subtle mind, nerves', rules: 'Co-rules Aquarius', strengths: 'Innovation, breakthrough drive, global reach', shadows: 'Obsession, illusion, restless shortcuts', bestDay: 'Saturday' },
  { key: 'Ke', hi: 'केतु', en: 'Ketu', short: 'Detachment, insight, moksha', color: '#A98262', deity: 'Ganesha / Matsya', element: 'Fire', body: 'Lower spine, subtle intuition', rules: 'Co-rules Scorpio', strengths: 'Research depth, spiritual clarity, fearlessness', shadows: 'Disconnection, sudden cuts, apathy', bestDay: 'Tuesday' },
];

export const GRAHA_CARDS: Record<PlanetKey, {
  title: string;
  upright: string;
  shadow: string;
  doToday: string;
  avoid: string;
  color: string;
  number: number;
  focus: string;
}> = {
  Su: {
    title: 'Rise & Command',
    upright: 'Today rewards visibility and quiet self-respect. Work done patiently behind the scenes earns attention when presented calmly.',
    shadow: 'Friction arises if pride speaks before listening. Soften your tone with seniors and watch resistance dissolve.',
    doToday: 'Complete your highest-leverage task before midday.',
    avoid: 'Arguing merely to prove a point.',
    color: 'Warm Gold',
    number: 1,
    focus: 'Career & Standing',
  },
  Mo: {
    title: 'Feel & Flow',
    upright: 'Your intuition reads between the lines today. An honest check-in with family or a trusted friend restores balance.',
    shadow: 'Passing moods may exaggerate small signals. Delay major irreversible decisions until morning clarity returns.',
    doToday: 'Hydrate slowly and protect an unhurried evening.',
    avoid: 'Replying in the heat of emotion.',
    color: 'Pearl White',
    number: 2,
    focus: 'Peace & Intuition',
  },
  Ma: {
    title: 'Act with Courage',
    upright: 'Decisive momentum opens today. The postponed conversation, application, or step finally yields when faced directly.',
    shadow: 'Impatience can undo hard work. Channel restless fire into movement before entering sensitive discussions.',
    doToday: 'Train your body and finish one avoided task.',
    avoid: 'Blunt words or rushing deadlines.',
    color: 'Deep Vermilion',
    number: 9,
    focus: 'Action & Momentum',
  },
  Me: {
    title: 'Speak & Trade',
    upright: 'Clear language opens doors today. Negotiations, messages, proposals, and study flow faster than expected.',
    shadow: 'Scattered assumptions cause tiny mix-ups. Double-check dates, numbers, and messages before pressing send.',
    doToday: 'Write down your top three priorities cleanly.',
    avoid: 'Gossip and half-confirmed rumours.',
    color: 'Emerald Green',
    number: 5,
    focus: 'Communication & Wealth',
  },
  Ju: {
    title: 'Grow & Counsel',
    upright: 'A helpful perspective, mentor, or opportunity appears. Ideal for planning ahead, learning, teaching, or seeking wise advice.',
    shadow: 'Over-promising stretches your real bandwidth. Keep commitments modest and let your consistency build respect.',
    doToday: 'Learn one durable idea and thank an elder or guide.',
    avoid: 'Overspending or inflated promises.',
    color: 'Saffron Gold',
    number: 3,
    focus: 'Wisdom & Growth',
  },
  Ve: {
    title: 'Love & Harmony',
    upright: 'Warmth returns to relationships and creative spaces. Favourable for beauty, tasteful purchases, and mending small rifts.',
    shadow: 'Comparison steals enjoyment from what is already thriving. Guard against impulsive spending for temporary comfort.',
    doToday: 'Express genuine appreciation to someone close.',
    avoid: 'Impulse shopping or silent resentment.',
    color: 'Soft Ivory',
    number: 6,
    focus: 'Love & Ease',
  },
  Sa: {
    title: 'Patience & Structure',
    upright: 'Quiet discipline pays compound dividends today. Clearing one overdue duty lightens your entire mental load.',
    shadow: 'Progress feels slower than desired—not blocked, merely ripening. Resist forcing outcomes that need structure.',
    doToday: 'Complete one pending responsibility thoroughly.',
    avoid: 'Shortcuts and cynical venting.',
    color: 'Deep Indigo',
    number: 8,
    focus: 'Discipline & Karma',
  },
  Ra: {
    title: 'Pivot & Ambition',
    upright: 'An unexpected angle or unconventional path catches your eye. Stay open-minded while verifying every practical detail.',
    shadow: 'Flashy promises mask thin foundations today. Step back from distractions and trust proven facts over hype.',
    doToday: 'Verify assumptions twice before committing.',
    avoid: 'Risky shortcuts and endless scrolling.',
    color: 'Smoky Quartz',
    number: 4,
    focus: 'Opportunity & Shift',
  },
  Ke: {
    title: 'Release & Clarity',
    upright: 'Stepping back reveals what forceful effort missed. Letting go of one draining expectation clears room for real insight.',
    shadow: 'Detachment may feel like drift. Spend quiet time grounding yourself without cutting off those who genuinely care.',
    doToday: 'Sit in five minutes of silent breathwork.',
    avoid: 'Clinging to stale regrets.',
    color: 'Earth Ochre',
    number: 7,
    focus: 'Insight & Letting Go',
  },
};

export const DAILY_HOROSCOPE_HOUSES = [
  { text: 'Your mind turns inward toward identity and fresh starts. Guard your energy, simplify your schedule, and focus on self-care.', career: 78, love: 70, money: 68, health: 82 },
  { text: 'Finances, family conversations, and tangible security draw focus. Measured words soften old misunderstandings.', career: 74, love: 76, money: 84, health: 75 },
  { text: 'Courage and initiative rise noticeably. Strong day for short journeys, pitching ideas, and reconnecting with siblings or peers.', career: 86, love: 74, money: 79, health: 80 },
  { text: 'Home, peace of mind, and emotional foundations take priority. Avoid taking work tension into personal spaces.', career: 66, love: 82, money: 70, health: 72 },
  { text: 'Creative insight, learning, and heartfelt warmth flow naturally. Good day for romance, planning, or guiding younger minds.', career: 82, love: 88, money: 76, health: 79 },
  { text: 'Ideal for clearing backlogs, tightening routines, and addressing health habits. Step cleanly around unnecessary rivalry.', career: 85, love: 68, money: 78, health: 84 },
  { text: 'Partnerships, agreements, and client conversations hold the spotlight. Fair listening earns durable trust.', career: 80, love: 86, money: 77, health: 74 },
  { text: 'Move steadily rather than rushing. Avoid speculative risks, heated debates, and last-minute commitments.', career: 58, love: 60, money: 55, health: 62 },
  { text: 'Grace and perspective support your plans today. Seek wise counsel, think long-term, and align with what feels principled.', career: 84, love: 82, money: 82, health: 80 },
  { text: 'Career visibility peaks and disciplined effort is noticed. Step forward calmly with prepared facts.', career: 92, love: 70, money: 85, health: 76 },
  { text: 'Gains, supportive alliances, and pending income show healthy movement. Nurture your trusted circle.', career: 88, love: 80, money: 90, health: 78 },
  { text: 'Expenses and quiet rest call for attention. Keep the day uncluttered and avoid over-committing your time.', career: 62, love: 72, money: 58, health: 66 },
] as const;

export interface CityInfo {
  n: string;
  s: string;
  lat: number;
  lon: number;
  tz: string;
}

const RAW_CITIES =
  'Raipur,Chhattisgarh,21.25,81.63;Bilaspur,Chhattisgarh,22.08,82.15;Durg,Chhattisgarh,21.19,81.28;Bhilai,Chhattisgarh,21.21,81.38;Korba,Chhattisgarh,22.35,82.68;Raigarh,Chhattisgarh,21.90,83.40;Jagdalpur,Chhattisgarh,19.07,82.03;Rajnandgaon,Chhattisgarh,21.10,81.03;Ambikapur,Chhattisgarh,23.12,83.20;Dhamtari,Chhattisgarh,20.71,81.55;New Delhi,Delhi,28.61,77.21;Delhi,Delhi,28.61,77.21;Noida,Uttar Pradesh,28.54,77.39;Gurugram,Haryana,28.46,77.03;Faridabad,Haryana,28.41,77.31;Ghaziabad,Uttar Pradesh,28.67,77.45;Mumbai,Maharashtra,19.08,72.88;Pune,Maharashtra,18.52,73.86;Nagpur,Maharashtra,21.15,79.09;Nashik,Maharashtra,20.00,73.79;Thane,Maharashtra,19.22,72.98;Aurangabad,Maharashtra,19.88,75.34;Kolkata,West Bengal,22.57,88.36;Siliguri,West Bengal,26.72,88.43;Chennai,Tamil Nadu,13.08,80.27;Coimbatore,Tamil Nadu,11.02,76.96;Madurai,Tamil Nadu,9.93,78.12;Bengaluru,Karnataka,12.97,77.59;Mysuru,Karnataka,12.30,76.64;Mangaluru,Karnataka,12.91,74.86;Hyderabad,Telangana,17.39,78.49;Warangal,Telangana,17.97,79.59;Visakhapatnam,Andhra Pradesh,17.69,83.22;Vijayawada,Andhra Pradesh,16.51,80.65;Tirupati,Andhra Pradesh,13.63,79.42;Kochi,Kerala,9.93,76.27;Thiruvananthapuram,Kerala,8.52,76.94;Kozhikode,Kerala,11.26,75.78;Ahmedabad,Gujarat,23.02,72.57;Surat,Gujarat,21.17,72.83;Vadodara,Gujarat,22.31,73.18;Rajkot,Gujarat,22.30,70.80;Jaipur,Rajasthan,26.91,75.79;Jodhpur,Rajasthan,26.24,73.02;Udaipur,Rajasthan,24.59,73.71;Kota,Rajasthan,25.18,75.84;Ajmer,Rajasthan,26.45,74.64;Bikaner,Rajasthan,28.02,73.31;Lucknow,Uttar Pradesh,26.85,80.95;Kanpur,Uttar Pradesh,26.45,80.33;Varanasi,Uttar Pradesh,25.32,82.99;Agra,Uttar Pradesh,27.18,78.01;Prayagraj,Uttar Pradesh,25.44,81.85;Meerut,Uttar Pradesh,28.98,77.71;Gorakhpur,Uttar Pradesh,26.76,83.37;Bhopal,Madhya Pradesh,23.26,77.41;Indore,Madhya Pradesh,22.72,75.86;Jabalpur,Madhya Pradesh,23.18,79.99;Gwalior,Madhya Pradesh,26.22,78.18;Ujjain,Madhya Pradesh,23.18,75.78;Patna,Bihar,25.59,85.14;Gaya,Bihar,24.80,85.00;Ranchi,Jharkhand,23.34,85.31;Jamshedpur,Jharkhand,22.80,86.18;Dhanbad,Jharkhand,23.80,86.43;Bhubaneswar,Odisha,20.30,85.82;Cuttack,Odisha,20.46,85.88;Guwahati,Assam,26.14,91.74;Chandigarh,Chandigarh,30.73,76.78;Ludhiana,Punjab,30.90,75.86;Amritsar,Punjab,31.63,74.87;Jalandhar,Punjab,31.33,75.58;Dehradun,Uttarakhand,30.32,78.03;Haridwar,Uttarakhand,29.95,78.16;Rishikesh,Uttarakhand,30.09,78.27;Shimla,Himachal Pradesh,31.10,77.17;Srinagar,Jammu and Kashmir,34.08,74.80;Jammu,Jammu and Kashmir,32.73,74.86;Panaji,Goa,15.50,73.83;Kathmandu,Nepal,27.72,85.32,Asia/Kathmandu;Dhaka,Bangladesh,23.81,90.41,Asia/Dhaka;Colombo,Sri Lanka,6.93,79.86,Asia/Colombo;Karachi,Pakistan,24.86,67.01,Asia/Karachi;Dubai,UAE,25.20,55.27,Asia/Dubai;Doha,Qatar,25.29,51.53,Asia/Qatar;Singapore,Singapore,1.35,103.82,Asia/Singapore;Kuala Lumpur,Malaysia,3.14,101.69,Asia/Kuala_Lumpur;London,UK,51.51,-0.13,Europe/London;New York,USA,40.71,-74.01,America/New_York;Chicago,USA,41.88,-87.63,America/Chicago;Los Angeles,USA,34.05,-118.24,America/Los_Angeles;San Francisco,USA,37.77,-122.42,America/Los_Angeles;Toronto,Canada,43.65,-79.38,America/Toronto;Vancouver,Canada,49.28,-123.12,America/Vancouver;Sydney,Australia,-33.87,151.21,Australia/Sydney;Melbourne,Australia,-37.81,144.96,Australia/Melbourne';

export const CITIES: CityInfo[] = RAW_CITIES.split(';').map((row) => {
  const [n, s, lat, lon, tz] = row.split(',');
  return { n, s, lat: +lat, lon: +lon, tz: tz || 'Asia/Kolkata' };
});

export const FALLBACK_COUNTRIES: Record<string, { name: string; lat: number; lon: number; tz: string }> = {
  IN: { name: 'India', lat: 21.15, lon: 79.09, tz: 'Asia/Kolkata' },
  NP: { name: 'Nepal', lat: 27.72, lon: 85.32, tz: 'Asia/Kathmandu' },
  US: { name: 'USA (East)', lat: 40.71, lon: -74.01, tz: 'America/New_York' },
  GB: { name: 'United Kingdom', lat: 51.51, lon: -0.13, tz: 'Europe/London' },
  AE: { name: 'UAE', lat: 25.2, lon: 55.27, tz: 'Asia/Dubai' },
  CA: { name: 'Canada (Toronto)', lat: 43.65, lon: -79.38, tz: 'America/Toronto' },
  AU: { name: 'Australia (Sydney)', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' },
  PK: { name: 'Pakistan', lat: 24.86, lon: 67.01, tz: 'Asia/Karachi' },
  BD: { name: 'Bangladesh', lat: 23.81, lon: 90.41, tz: 'Asia/Dhaka' },
  LK: { name: 'Sri Lanka', lat: 6.93, lon: 79.86, tz: 'Asia/Colombo' },
  SG: { name: 'Singapore', lat: 1.35, lon: 103.82, tz: 'Asia/Singapore' },
};

export const NUMEROLOGY_MEANINGS: Record<number, {
  planet: PlanetKey;
  archetype: string;
  core: string;
  career: string;
  love: string;
  gift: string;
}> = {
  1: { planet: 'Su', archetype: 'The Sovereign Leader', core: 'Independent, pioneering, and built to initiate rather than wait.', career: 'Founding, executive roles, government, independent strategy.', love: 'Warm and loyal when respected; needs space to lead.', gift: 'Turns raw conviction into visible momentum.' },
  2: { planet: 'Mo', archetype: 'The Intuitive Mediator', core: 'Perceptive, cooperative, and attuned to subtle emotional undercurrents.', career: 'Diplomacy, design, psychology, hospitality, advisory roles.', love: 'Deeply caring, thrives in calm emotional honesty.', gift: 'Harmonises tense rooms effortlessly.' },
  3: { planet: 'Ju', archetype: 'The Wise Creator', core: 'Expressive, optimistic, and drawn toward knowledge, storytelling, and mentorship.', career: 'Teaching, media, law, consulting, creative direction.', love: 'Playful and generous; flourishes with intellectual rapport.', gift: 'Inspires others with clear perspective.' },
  4: { planet: 'Ra', archetype: 'The Original Architect', core: 'Practical yet unconventional; questions weak systems and builds durable alternatives.', career: 'Engineering, technology, analytics, research, architecture.', love: 'Steady beneath a guarded exterior; values real reliability.', gift: 'Solves complex structural bottlenecks.' },
  5: { planet: 'Me', archetype: 'The Agile Catalyst', core: 'Quick-witted, versatile, and energized by motion, commerce, and variety.', career: 'Business, marketing, trading, journalism, travel, product.', love: 'Vibrant and curious; needs laughter and honest freedom.', gift: 'Spots openings long before others notice.' },
  6: { planet: 'Ve', archetype: 'The Harmonious Steward', core: 'Aesthetic, responsible, and magnetised toward beauty, luxury, and care.', career: 'Luxury, fashion, interiors, medicine, finance, hospitality.', love: 'Devoted and romantic; seeks mutual grace and stability.', gift: 'Elevates ordinary spaces into sanctuaries.' },
  7: { planet: 'Ke', archetype: 'The Quiet Seeker', core: 'Reflective, investigative, and driven to verify truth beneath surface noise.', career: 'Research, spirituality, occult sciences, data, healing.', love: 'Private and selective; bonds deeply once trust is earned.', gift: 'Pierces straight through illusion.' },
  8: { planet: 'Sa', archetype: 'The Karmic Builder', core: 'Resilient, strategic, and capable of bearing major worldly responsibility.', career: 'Operations, real estate, law, finance, leadership, industry.', love: 'Protective and committed; expresses love through action.', gift: 'Turns sustained pressure into lasting empire.' },
  9: { planet: 'Ma', archetype: 'The Courageous Humanitarian', core: 'Passionate, protective, and propelled by purpose bigger than ego.', career: 'Defence, surgery, sports, activism, leadership, engineering.', love: 'Intense and wholehearted; values courage and honesty.', gift: 'Stands firm when others step back.' },
};
