import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronDown, Copy, Download, Mail, ShieldCheck, Star } from 'lucide-react';
import { buildGmailComposeLink, buildMailtoLink, buildUpiUri, CFG, formatINR, ReviewItem } from '../config/vedastro';
import { useAuth } from '../context/AuthContext';
import { useBirthProfile } from '../context/BirthProfileContext';
import {
  downloadReceiptFile,
  formatReceiptText,
  generateOrderId,
  OrderRecord,
  saveOrder,
} from '../lib/orderStore';
import { CheckoutPayload } from './CheckoutModal';
import { UpiQrCode } from './UpiQrCode';

export interface PrefillBooking {
  tierId?: string;
  name?: string;
  dob?: string;
  tob?: string;
  pob?: string;
  partnerDetails?: string;
  question?: string;
  summary?: string;
}

interface BookingSectionProps {
  prefill: PrefillBooking | null;
  onOpenCheckout?: (payload: CheckoutPayload) => void;
}

export function BookingSection({ prefill, onOpenCheckout }: BookingSectionProps) {
  const { profile } = useBirthProfile();
  const { user } = useAuth();
  const [selectedTierId, setSelectedTierId] = useState<string>('full');
  const [reviewFilter, setReviewFilter] = useState<'All' | ReviewItem['topic']>('All');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Reading Finder Mini Quiz (reduces choice paralysis & lifts conversions!)
  const [quizGoal, setQuizGoal] = useState<string>('');
  const [quizTimeKnown, setQuizTimeKnown] = useState<string>('');

  // Form state
  const [name, setName] = useState(() => profile.name || '');
  const [contactEmail, setContactEmail] = useState(() => user?.email || '');
  const [dob, setDob] = useState(() => profile.dob || '');
  const [tob, setTob] = useState(() => profile.tob || '');
  const [pob, setPob] = useState(() => profile.pob || '');
  const [extraField, setExtraField] = useState('');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!name && profile.name) setName(profile.name);
    if (!dob && profile.dob) setDob(profile.dob);
    if (!tob && profile.tob) setTob(profile.tob);
    if (!pob && profile.pob) setPob(profile.pob);
  }, [profile.name, profile.dob, profile.tob, profile.pob]);

  useEffect(() => {
    if (!contactEmail && user?.email) setContactEmail(user.email);
  }, [user?.email]);

  // Payment panel
  const [step, setStep] = useState<'form' | 'pay'>('form');
  const [utr, setUtr] = useState('');
  const [bookingOrderId, setBookingOrderId] = useState('');
  const [savedOrder, setSavedOrder] = useState<OrderRecord | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.tierId) setSelectedTierId(prefill.tierId);
    if (prefill.name) setName(prefill.name);
    if (prefill.dob) setDob(prefill.dob);
    if (prefill.tob) setTob(prefill.tob);
    if (prefill.pob) setPob(prefill.pob);
    if (prefill.partnerDetails) setExtraField(prefill.partnerDetails);
    if (prefill.question) setQuestion(prefill.question);
    else if (prefill.summary) setQuestion(prefill.summary);
    setStep('form');
  }, [prefill]);

  const activeTier = CFG.tiers.find((t) => t.id === selectedTierId) || CFG.tiers[CFG.tiers.length - 1];

  const getRecommendedTierId = () => {
    if (quizTimeKnown === 'no') return 'prashna';
    if (quizGoal === 'marriage') return 'milan';
    if (quizGoal === 'quick') return 'q1';
    if (quizGoal === 'career') return 'area';
    if (quizGoal === 'live') return 'call';
    if (quizGoal === 'everything') return 'full';
    return null;
  };
  const recommendedId = getRecommendedTierId();
  const recommendedTier = recommendedId ? CFG.tiers.find((t) => t.id === recommendedId) : null;

  const filteredReviews =
    reviewFilter === 'All' ? CFG.reviews : CFG.reviews.filter((r) => r.topic === reviewFilter);

  const handleContinue = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !pob.trim() || !dob || (activeTier.id !== 'prashna' && !tob)) {
      setError('Please complete your name, email address, birth date, time, and place.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setError('Please enter a valid email address so we can reply with your reading.');
      return;
    }
    if (activeTier.extra && !extraField.trim()) {
      setError(`Please enter: ${activeTier.extra.label}.`);
      return;
    }
    setError('');
    setSavedOrder(null);
    const nextOrderId = generateOrderId();
    setBookingOrderId(nextOrderId);

    if (onOpenCheckout) {
      onOpenCheckout({
        kind: 'consultation',
        title: activeTier.name,
        amount: activeTier.price,
        name: name.trim(),
        email: contactEmail.trim(),
        dob,
        tob: tob || '(time unknown)',
        pob: pob.trim(),
        partnerDetails: extraField.trim() || undefined,
        question: question.trim() || undefined,
      });
      return;
    }

    setStep('pay');
    window.setTimeout(() => {
      document.getElementById('booking-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const activeOrderCode = bookingOrderId || 'PENDING';
  const bookingSubject = `Order ${activeOrderCode}: ${activeTier.name} (${formatINR(activeTier.price)}) — ${name.trim()}`;

  const buildBookingMessage = () => {
    const cleanUtr = utr.replace(/\D/g, '');
    return [
      'Namaste Vedastro,',
      '',
      `Order ID: ${activeOrderCode}`,
      `Service: ${activeTier.name} (${formatINR(activeTier.price)})`,
      `Name: ${name.trim()}`,
      `Reply Email: ${contactEmail.trim()}`,
      `Birth Details: ${dob} ${tob || '(time unknown)'}, ${pob.trim()}`,
      extraField.trim() && activeTier.extra ? `${activeTier.extra.label}: ${extraField.trim()}` : '',
      `Question / Context: ${question.trim() || '-'}`,
      '',
      `Paid To UPI: ${CFG.upi}`,
      `UPI Transaction ID (UTR): ${cleanUtr || 'Will attach screenshot / share after paying'}`,
    ]
      .filter((line) => line !== undefined)
      .join('\n');
  };

  const handleSaveInlineReceipt = () => {
    const cleanUtr = utr.replace(/\D/g, '');
    if (cleanUtr.length !== 12) {
      setError(`Please enter all 12 digits of your UPI UTR reference (${cleanUtr.length}/12 entered).`);
      return;
    }
    setError('');
    const record: OrderRecord = {
      orderId: activeOrderCode === 'PENDING' ? generateOrderId() : activeOrderCode,
      createdAt: Date.now(),
      kind: 'consultation',
      title: activeTier.name,
      amount: activeTier.price,
      name: name.trim(),
      email: contactEmail.trim(),
      dob,
      tob: tob || '(time unknown)',
      pob: pob.trim(),
      partnerDetails: extraField.trim() || undefined,
      question: question.trim() || undefined,
      utr: cleanUtr,
      status: 'Confirmed — Awaiting Verification',
    };
    saveOrder(record);
    setBookingOrderId(record.orderId);
    setSavedOrder(record);
  };

  const handleCopySummary = async () => {
    try {
      const body = savedOrder ? formatReceiptText(savedOrder, CFG.upi, CFG.email) : buildBookingMessage();
      await navigator.clipboard.writeText(`To: ${CFG.email}\nSubject: ${bookingSubject}\n\n${body}`);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <>
      {/* SERVICES & READING FINDER */}
      <section id="services-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[66ch]">
              <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Personal Consultations</p>
              <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
                Choose clarity over guesswork
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--c-muted)]">
                Every reading is personally analyzed from your birth chart, divisional charts, Dasha timing, and live
                transits—delivered honestly without fear tactics or unnecessary rituals.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface)] px-4 py-3 text-xs shrink-0">
              <div className="text-[var(--c-muted)]">Traditional chamber session</div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono-tabular text-[var(--c-muted)] line-through">₹2,500+</span>
                <span className="font-mono-tabular text-sm font-semibold text-[var(--c-gold)]">Direct from {formatINR(Math.min(...CFG.tiers.map((t) => t.price)))}</span>
              </div>
            </div>
          </div>

          {/* 2-Tap Psychological Reading Finder */}
          <div className="mt-8 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-[1fr_1fr_auto] items-center">
              <div>
                <p className="text-[11px] font-medium tracking-[0.16em] text-[var(--c-gold)] mb-2">
                  Not sure which reading fits? · Step 1
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'quick', label: 'One urgent question' },
                    { id: 'career', label: 'Career / Wealth / Love' },
                    { id: 'marriage', label: 'Marriage match' },
                    { id: 'live', label: 'Talk 1-on-1 live' },
                    { id: 'everything', label: 'Full life blueprint' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuizGoal(opt.id)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap ${
                        quizGoal === opt.id
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-bright)] text-[var(--c-on-gold)] font-medium'
                          : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-body)] hover:border-[var(--c-line)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium tracking-[0.16em] text-[var(--c-gold)] mb-2">
                  Step 2 · Do you know exact birth time?
                </p>
                <div className="flex gap-2">
                  {[
                    { id: 'yes', label: 'Yes, exact time' },
                    { id: 'no', label: 'No / Unsure' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuizTimeKnown(opt.id)}
                      className={`rounded-md border px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
                        quizTimeKnown === opt.id
                          ? 'border-[var(--c-gold)] bg-[var(--c-gold-bright)] text-[var(--c-on-gold)] font-medium'
                          : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-body)] hover:border-[var(--c-line)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {recommendedTier && (
                <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-gold-soft)] px-4 py-3 text-left min-w-[210px]">
                  <div className="text-[10px] font-semibold tracking-[0.14em] text-[var(--c-gold)]">RECOMMENDED</div>
                  <div className="mt-0.5 text-sm font-semibold text-[var(--c-ink)]">{recommendedTier.name}</div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-sm font-semibold text-[var(--c-gold)]">
                      {formatINR(recommendedTier.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTierId(recommendedTier.id);
                        setStep('form');
                        document.getElementById('book-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-xs font-semibold text-[var(--c-ink)] underline underline-offset-4 hover:text-[var(--c-gold)]"
                    >
                      Select →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Service Tiers Grid */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CFG.tiers.map((tier) => {
              const isAnchor = !!tier.tag;
              const isRec = recommendedId === tier.id;
              return (
                <div
                  key={tier.id}
                  className={`flex flex-col rounded-xl border p-5 transition-all duration-150 ${
                    isAnchor || isRec
                      ? 'border-[var(--c-gold)] bg-gradient-to-b from-[var(--c-surface)] to-[var(--c-gold-soft)]'
                      : 'border-[var(--c-line)] bg-[var(--c-surface)] hover:border-[var(--c-line)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 min-h-[18px]">
                    <span className="text-[11px] font-medium text-[var(--c-gold)]">
                      {tier.tag || (isRec ? 'Best Match' : tier.delivery)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-medium leading-tight text-[var(--c-ink)]">
                    {tier.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--c-muted)]">{tier.desc}</p>

                  <ul className="mt-4 space-y-1.5 text-[11.5px] text-[var(--c-body)] flex-1">
                    {tier.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-[var(--c-gold)] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 border-t border-[var(--c-line)] pt-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-tabular text-2xl font-semibold text-[var(--c-gold)]">
                        {formatINR(tier.price)}
                      </span>
                      {tier.originalPrice && (
                        <span className="font-mono-tabular text-xs text-[var(--c-muted)] line-through">
                          {formatINR(tier.originalPrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTierId(tier.id);
                        setExtraField('');
                        setStep('form');
                        document.getElementById('book-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`mt-3 w-full rounded-lg px-4 py-2.5 text-xs font-semibold transition-all ${
                        isAnchor || isRec
                          ? 'bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] text-[var(--c-on-gold)] hover:brightness-105'
                          : 'border border-[var(--c-line)] bg-transparent text-[var(--c-ink)] hover:border-[var(--c-gold)] hover:text-[var(--c-gold)]'
                      }`}
                    >
                      Book {tier.name.split(' ')[0]}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* VERIFIED CLIENT REVIEWS (Claim-to-Proof Adjacency!) */}
      <section id="reviews-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Verified Client Feedback</p>
              <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
                Why 400+ clients return for guidance
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['All', 'Accuracy', 'Remedies', 'Clarity', 'Guidance'] as const).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setReviewFilter(topic)}
                  className={`rounded-md border px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                    reviewFilter === topic
                      ? 'border-[var(--c-gold)] bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]'
                      : 'border-[var(--c-line)] bg-[var(--c-surface)] text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredReviews.map((rev, i) => (
              <figure
                key={`${rev.date}-${i}`}
                className="flex flex-col justify-between rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-5"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-[var(--c-gold)]" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star key={s} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <blockquote className="mt-3 text-sm leading-relaxed text-[var(--c-body)]">
                    &ldquo;{rev.text}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="mt-4 border-t border-[var(--c-line)] pt-3 text-[11px] text-[var(--c-muted)]">
                  <span className="font-medium text-[var(--c-body)]">{rev.label}</span>
                  <span className="mx-1.5">·</span>
                  <span>{rev.date}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* BOOKING & LIVE UPI QR CHECKOUT */}
      <section id="book-section" className="relative border-t border-[var(--c-line)] bg-[var(--c-surface-soft)] py-16 md:py-24">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
          <div className="text-center max-w-[54ch] mx-auto">
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Private Consultation Checkout</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] text-[var(--c-ink)]">
              Reserve your personal reading
            </h2>
            <p className="mt-3 text-sm text-[var(--c-muted)]">
              Fill your details in under 60 seconds, pay cleanly via our official PNB UPI QR code, and receive an instant Order ID receipt—delivered directly to your inbox from{' '}
              <span className="text-[var(--c-gold)] font-medium">{CFG.email}</span>.
            </p>
          </div>

          {/* 3-Step Delivery Trust Clarity Strip */}
          <div className="mt-8 grid gap-3 sm:grid-cols-3 text-xs">
            {[
              { step: '01', title: 'Pay by PNB UPI', desc: `Scan official QR or tap your UPI app (${CFG.upi}).` },
              { step: '02', title: 'Instant Order ID Receipt', desc: 'Saved permanently in My Sanctuary + downloadable .txt copy.' },
              { step: '03', title: 'Personal Reading Emailed', desc: `Analyzed manually & delivered from ${CFG.email}.` },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-4">
                <span className="font-mono-tabular text-[11px] font-semibold text-[var(--c-gold)]">{item.step}</span>
                <div className="mt-1 font-medium text-[var(--c-ink)]">{item.title}</div>
                <p className="mt-0.5 text-[11.5px] text-[var(--c-muted)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div
            id="booking-checkout"
            className="mt-6 rounded-xl border border-[var(--c-line)] bg-[var(--c-surface)] p-6 sm:p-8"
          >
            {step === 'form' ? (
              <form onSubmit={handleContinue} className="space-y-6">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CFG.tiers.map((tier) => {
                    const checked = selectedTierId === tier.id;
                    return (
                      <label
                        key={tier.id}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs transition-colors ${
                          checked
                            ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                            : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] hover:border-[var(--c-line)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 font-medium text-[var(--c-ink)]">
                          <input
                            type="radio"
                            name="booking-tier"
                            value={tier.id}
                            checked={checked}
                            onChange={() => {
                              setSelectedTierId(tier.id);
                              setExtraField('');
                            }}
                            className="accent-[#E3BC66]"
                          />
                          {tier.name}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[var(--c-gold)]">
                          {formatINR(tier.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="b-name" className="block text-xs font-medium text-[var(--c-body)]">Full name</label>
                    <input
                      id="b-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="b-email" className="block text-xs font-medium text-[var(--c-body)]">Your email address</label>
                    <input
                      id="b-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="b-dob" className="block text-xs font-medium text-[var(--c-body)]">Date of birth</label>
                    <input
                      id="b-dob"
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="b-tob" className="block text-xs font-medium text-[var(--c-body)]">
                      Time of birth {activeTier.id === 'prashna' ? '(optional for Prashna)' : ''}
                    </label>
                    <input
                      id="b-tob"
                      type="time"
                      value={tob}
                      onChange={(e) => setTob(e.target.value)}
                      required={activeTier.id !== 'prashna'}
                      className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="b-pob" className="block text-xs font-medium text-[var(--c-body)]">Place of birth</label>
                  <input
                    id="b-pob"
                    type="text"
                    value={pob}
                    onChange={(e) => setPob(e.target.value)}
                    placeholder="City, State, Country"
                    required
                    className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>

                {activeTier.extra && (
                  <div>
                    <label htmlFor="b-extra" className="block text-xs font-medium text-[var(--c-body)]">
                      {activeTier.extra.label}
                    </label>
                    <input
                      id="b-extra"
                      type="text"
                      value={extraField}
                      onChange={(e) => setExtraField(e.target.value)}
                      placeholder={activeTier.extra.placeholder}
                      required
                      className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="b-q" className="block text-xs font-medium text-[var(--c-body)]">
                    Your question or context
                  </label>
                  <textarea
                    id="b-q"
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Career transition, marriage timing, wealth, health, or any specific concern..."
                    className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>

                {error && <p className="text-xs font-medium text-[var(--c-danger)]">{error}</p>}

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--c-line)] pt-5">
                  <div className="inline-flex items-center gap-2 text-xs text-[var(--c-muted)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--c-gold)]" />
                    Confidential · Pay by PNB UPI · Confirmed via {CFG.email}
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-7 py-3 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5"
                  >
                    Continue to Payment · {formatINR(activeTier.price)}
                  </button>
                </div>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid gap-8 md:grid-cols-[auto_1fr] items-center"
              >
                <div className="flex justify-center">
                  <UpiQrCode amount={activeTier.price} note={`Vedastro ${activeTier.name}`} size={190} />
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[var(--c-gold)]">{activeTier.name} · {activeTier.delivery}</p>
                    <div className="mt-1 font-display text-4xl font-medium text-[var(--c-ink)]">
                      {formatINR(activeTier.price)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={buildUpiUri(activeTier.price, `${activeOrderCode} ${activeTier.name}`)}
                      className="inline-flex items-center justify-center rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-2.5 text-sm font-semibold text-[var(--c-on-gold)]"
                    >
                      Pay {formatINR(activeTier.price)} with UPI App
                    </a>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="b-utr" className="font-medium text-[var(--c-body)]">
                        12-digit UPI Transaction ID (UTR) after paying
                      </label>
                      <span className={`font-mono-tabular ${utr.replace(/\D/g, '').length === 12 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-muted)]'}`}>
                        {utr.replace(/\D/g, '').length} / 12
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        id="b-utr"
                        type="text"
                        inputMode="numeric"
                        maxLength={14}
                        value={utr}
                        onChange={(e) => {
                          setUtr(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="e.g. 432891045612"
                        className="flex-1 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm font-mono-tabular text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveInlineReceipt}
                        className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--c-gold)] hover:border-[var(--c-gold)] whitespace-nowrap"
                      >
                        Save Receipt
                      </button>
                    </div>
                    {error && <p className="mt-1.5 text-xs text-[var(--c-danger)]">{error}</p>}
                    {savedOrder && (
                      <p className="mt-1.5 text-xs text-[var(--c-emerald)]">
                        Receipt {savedOrder.orderId} saved to My Sanctuary.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={buildMailtoLink(bookingSubject, savedOrder ? formatReceiptText(savedOrder, CFG.upi, CFG.email) : buildBookingMessage())}
                        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#A5213C] to-[#7A1428] border border-[#E3BC66]/45 px-5 py-3 text-sm font-semibold text-white hover:brightness-110"
                      >
                        <Mail className="h-4 w-4" />
                        Send Booking Email
                      </a>
                      <a
                        href={buildGmailComposeLink(bookingSubject, savedOrder ? formatReceiptText(savedOrder, CFG.upi, CFG.email) : buildBookingMessage())}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-4 py-3 text-xs font-semibold text-[var(--c-gold)] hover:border-[var(--c-gold)]"
                      >
                        Open in Gmail
                      </a>
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] px-4 py-3 text-xs text-[var(--c-body)] hover:text-[var(--c-ink)]"
                      >
                        {copiedSummary ? <Check className="h-3.5 w-3.5 text-[var(--c-emerald)]" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedSummary ? 'Copied Summary' : 'Copy Details'}
                      </button>
                      {savedOrder && (
                        <button
                          type="button"
                          onClick={() => downloadReceiptFile(savedOrder, CFG.upi, CFG.email)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] px-4 py-3 text-xs text-[var(--c-body)] hover:text-[var(--c-ink)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Receipt .txt
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--c-muted)]">
                      Booking email goes directly to <strong className="text-[var(--c-gold)]">{CFG.email}</strong>. Attach your payment screenshot if convenient.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="rounded-lg border border-[var(--c-line)] px-4 py-2 text-xs text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                  >
                    ← Edit Details
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <section id="faq-section" className="relative border-t border-[var(--c-line)] py-16 md:py-24">
        <div className="mx-auto max-w-[820px] px-5 sm:px-8">
          <div className="text-center mb-10">
            <p className="text-xs font-medium tracking-[0.2em] text-[var(--c-gold)]">Honest Answers</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.4vw,2.8rem)] font-medium text-[var(--c-ink)]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-[var(--c-line)] border-y border-[var(--c-line)]">
            {CFG.faqs.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-sm font-medium text-[var(--c-ink)]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--c-gold)] transition-transform duration-200 ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="pb-5 text-sm leading-relaxed text-[var(--c-muted)] pr-6">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
