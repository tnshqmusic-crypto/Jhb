export interface ServiceTier {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  delivery: string;
  desc: string;
  highlights: string[];
  tag?: string;
  extra?: {
    label: string;
    placeholder: string;
  };
}

export interface ReviewItem {
  text: string;
  date: string;
  topic: 'Accuracy' | 'Remedies' | 'Clarity' | 'Guidance';
  label: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export const CFG = {
  brand: 'Vedastro',
  email: 'astroved009@gmail.com',
  upi: '8109620398m@pnb',
  upiName: 'Vedastro',
  upiQrImage: '/assets/vedastro-upi-qr.png',
  insta: 'vedastro_1',
  chartPrice: 100,
  yearPrice: 199,
  bundlePrice: 249, // Full Kundli + Year Ahead bundle (saves ₹50)
  tiers: [
    {
      id: 'q1',
      name: 'Quick Question',
      price: 149,
      delivery: 'Email reply within 24 hrs',
      desc: 'One clear, specific question answered directly from your chart and running Dasha.',
      highlights: ['1 focused question', 'Exact Dasha timing window', 'Clear email response'],
    },
    {
      id: 'prashna',
      name: 'Prashna (Horary)',
      price: 299,
      delivery: 'Same day response',
      desc: 'No birth time needed. One urgent question answered from the exact moment you ask it.',
      highlights: ['Works without birth time', 'Real-time horary Lagna analysis', 'Clear Yes / Delayed / No guidance'],
    },
    {
      id: 'remedy',
      name: 'Personal Remedy Plan',
      price: 349,
      delivery: 'Within 24 hrs',
      desc: 'A grounded mantra, daily habit, charity, and gemstone checklist tailored to your current Dasha.',
      highlights: ['No expensive fear rituals', 'Mantra & weekday practice plan', 'Gemstone safety check'],
    },
    {
      id: 'pack',
      name: 'Monthly Guidance Pass',
      price: 399,
      originalPrice: 599,
      delivery: '30 days active email support',
      desc: 'A full month of email check-ins aligned to your personal Dasha and daily Moon transits.',
      highlights: ['4 weekly transit updates', 'Best dates for key actions', 'Direct follow-up questions'],
    },
    {
      id: 'area',
      name: 'One Life Area in Depth',
      price: 499,
      delivery: 'Within 48 hrs',
      desc: 'Deep-dive analysis of career, marriage, wealth, or health with divisional chart verification and timing.',
      highlights: ['D1 + relevant varga (D9/D10)', '12-month milestone timeline', 'Practical action remedies'],
    },
    {
      id: 'milan',
      name: 'Kundli Milan',
      price: 999,
      delivery: 'Within 48 hrs',
      desc: 'Marriage compatibility of both birth charts beyond just Gunas — D9, Mangal Dosha, longevity and mindset.',
      highlights: ['Ashta-Koota + D9 Navamsha cross-check', 'Mangal & Nadi cancellation review', 'Practical relationship advice'],
      extra: {
        label: "Partner's birth details",
        placeholder: 'Date, exact time, and city of birth',
      },
    },
    {
      id: 'call',
      name: '1-on-1 Live Call (30 min)',
      price: 1299,
      delivery: 'Scheduled slot (IST)',
      desc: 'Speak directly on call. Ask anything across career, marriage, money, family, or spiritual path.',
      highlights: ['30 minutes live discussion', 'Full chart walkthrough', 'Written remedy summary emailed'],
      extra: {
        label: 'Preferred call day & time (IST)',
        placeholder: 'e.g. Sunday 7:00 PM IST',
      },
    },
    {
      id: 'full',
      name: 'Complete Kundli Report + Remedies',
      price: 1499,
      originalPrice: 2499,
      delivery: 'Within 3 days',
      desc: 'Our most comprehensive personal reading: every house, planet, Dasha, transit, life area, and custom remedy blueprint.',
      highlights: ['Full D1, D9, D10 & key Vargas', '5-year Dasha & transit roadmap', 'Personalized Vedic & Tantrik remedies', 'Includes follow-up Q&A by email'],
      tag: 'Most Chosen',
    },
  ] as ServiceTier[],
  reviews: [
    {
      text: 'You really helped me a lot and have great insights about astrology. Your simple remedies and way of explaining things are really easy to understand. I loved what you said about planets, that none are weak or bad because they are all part of God.',
      date: 'May 2025',
      topic: 'Remedies',
      label: 'Personal Consultation',
    },
    {
      text: 'It really was a good consultation. Most of the predictions were accurate and remedies were logical and mostly on practical approaches. Overall it was a perfect conversation.',
      date: 'May 2025',
      topic: 'Accuracy',
      label: 'Career & Life Reading',
    },
    {
      text: 'Your way of explaining with many pictures and examples is very helpful to get a good understanding for newbies in astrology like me. Thank you for the session and your time.',
      date: 'May 2025',
      topic: 'Clarity',
      label: 'Full Chart Walkthrough',
    },
    {
      text: 'I am satisfied sir, it was fully worth it and I am so glad I consulted you. You were on point and cleared a lot of things I had been anxious about for months.',
      date: 'Apr 2025',
      topic: 'Accuracy',
      label: 'Deep-Dive Reading',
    },
    {
      text: 'Bahut achha laga. Aapne sab baatein bilkul sahi btai aur mere doubts achhe se sune. Kuchh bhi jhuth ya ghuma kar nahi btaya, sab clear aur practical. Aapne mujhe jhuti hopes nahi di.',
      date: 'Apr 2025',
      topic: 'Clarity',
      label: 'Honest Assessment',
    },
    {
      text: 'Aapne ek ek baarik cheej deeply analyze ki, phir wo path dikhaya jo jaruri hai. Koi jhute sapne nahi, bas wo sach jisko jarurat hai, aur wo remedies jo practical and logical hain. This felt like a gratitude note.',
      date: 'Apr 2025',
      topic: 'Remedies',
      label: 'Complete Kundli Report',
    },
    {
      text: 'Sir I think you have great knowledge. It was all worth it. I will definitely tell my friends to reach you when they need honest clarity.',
      date: 'Apr 2025',
      topic: 'Guidance',
      label: '1-on-1 Session',
    },
    {
      text: 'It was a lovely and great session with you! I got my answers. You were completely on point about the timeline.',
      date: 'May 2025',
      topic: 'Accuracy',
      label: 'Quick Question & Timing',
    },
  ] as ReviewItem[],
  faqs: [
    {
      q: 'What do I need to generate a chart or book a reading?',
      a: 'Your date of birth, exact time of birth, and place of birth. A hospital record or birth certificate time gives the sharpest Lagna and Navamsha accuracy.',
    },
    {
      q: 'What if I do not know my exact birth time?',
      a: 'You can still use the Prashna (Horary) reading, Vedic Numerology, and Moon-sign transit tools. Email astroved009@gmail.com before paying and I will tell you honestly what can and cannot be read.',
    },
    {
      q: 'How does payment and email confirmation work?',
      a: `Scan our official PNB UPI QR code (or pay directly to ${'8109620398m@pnb'} via GPay, PhonePe, Paytm, or BHIM). Enter the 12-digit UTR number to unlock digital reports instantly, or send your booking summary to astroved009@gmail.com with the UTR / payment screenshot.`,
    },
    {
      q: 'Is my birth data stored or shared anywhere?',
      a: 'No. Every calculation—Kundli, divisional charts, Kundli Milan, Panchang, Japa Mala, and Numerology—runs entirely inside your own browser. Nothing is uploaded to a database.',
    },
    {
      q: 'How accurate are the astronomical calculations?',
      a: 'Positions use orbital elements with Chitra Paksha Lahiri ayanamsa and true UTC sunrise/sunset for Gulika, Mandi, Rahu Kaal, and Choghadiya. Positions are typically within a degree; if your Lagna or Nakshatra sits right on a boundary, a personal consultation checks it carefully.',
    },
    {
      q: 'Why do you avoid fear-based dosha remedies?',
      a: 'Because a chart shows tendencies, timing, and lessons—never a death sentence. You receive grounded habits, mantras, and charity guidance you can actually follow, with zero pressure to buy expensive rituals.',
    },
    {
      q: 'Will you guarantee a specific outcome?',
      a: 'No honest astrologer guarantees outcomes. You receive an unfiltered reading of your chart, clear timing windows, and practical steps so you can make calmer, sharper decisions.',
    },
  ] as FaqItem[],
};

export const formatINR = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

export const buildMailtoLink = (subject: string, body: string) =>
  `mailto:${CFG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export const buildGmailComposeLink = (subject: string, body: string) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CFG.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export const buildUpiUri = (amount: number, note: string) =>
  `upi://pay?pa=${encodeURIComponent(CFG.upi)}&pn=${encodeURIComponent(CFG.upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
