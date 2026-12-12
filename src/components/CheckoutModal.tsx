import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  LogIn,
  Mail,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { buildGmailComposeLink, buildMailtoLink, buildUpiUri, CFG, formatINR } from '../config/vedastro';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createCloudOrder } from '../lib/cloudOrders';
import {
  downloadReceiptFile,
  formatReceiptText,
  generateOrderId,
  makeChartId,
  OrderRecord,
  saveOrder,
} from '../lib/orderStore';
import { UpiQrCode } from './UpiQrCode';

export interface CheckoutPayload {
  kind: 'kundli' | 'year' | 'bundle' | 'consultation';
  title: string;
  amount: number;
  allowBundleBump?: boolean;
  name?: string;
  email?: string;
  dob?: string;
  tob?: string;
  pob?: string;
  partnerDetails?: string;
  question?: string;
  focusLabel?: string;
}

interface CheckoutModalProps {
  open: boolean;
  payload: CheckoutPayload | null;
  onClose: () => void;
  onDigitalUnlock?: (plan: 'kundli' | 'year' | 'bundle', utr: string, orderId: string) => void;
}

export function CheckoutModal({ open, payload, onClose, onDigitalUnlock }: CheckoutModalProps) {
  const { user, signInWithGoogle, signingIn } = useAuth();
  const { notify } = useToast();

  const [step, setStep] = useState<'pay' | 'confirm' | 'done'>('pay');
  const [planChoice, setPlanChoice] = useState<'kundli' | 'year' | 'bundle'>('bundle');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [utr, setUtr] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedToCloud, setSavedToCloud] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  useEffect(() => {
    if (!open || !payload) return;
    setStep('pay');
    setError('');
    setUtr('');
    setSavedToCloud(false);
    setCompletedOrder(null);
    setOrderId(generateOrderId());
    setName(payload.name || user?.displayName || '');
    setEmail(payload.email || user?.email || '');
    if (payload.kind === 'kundli' || payload.kind === 'year' || payload.kind === 'bundle') {
      setPlanChoice(payload.kind);
    }
  }, [open, payload]);

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
    if (user?.displayName && !name) setName(user.displayName);
  }, [user?.email, user?.displayName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !payload) return null;

  const isDigital = payload.kind === 'kundli' || payload.kind === 'year' || payload.kind === 'bundle';
  const activeKind = isDigital ? planChoice : 'consultation';
  const finalAmount = isDigital
    ? planChoice === 'bundle'
      ? CFG.bundlePrice
      : planChoice === 'year'
        ? CFG.yearPrice
        : CFG.chartPrice
    : payload.amount;

  const finalTitle = isDigital
    ? planChoice === 'bundle'
      ? 'Full Kundli + Year Ahead Bundle'
      : planChoice === 'year'
        ? 'Year Ahead 12-Month Forecast'
        : 'Full Vedic Kundli Report'
    : payload.title;

  const utrDigits = utr.replace(/\D/g, '');
  const upiLink = buildUpiUri(finalAmount, `${orderId} ${finalTitle}`);

  const handleConfirm = async () => {
    if (utrDigits.length !== 12) {
      setError(`Please enter all 12 digits of your UPI UTR reference (${utrDigits.length}/12 entered).`);
      return;
    }
    const cleanEmail = email.trim() || user?.email || '';
    if (!isDigital && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address so we can deliver your reading.');
      return;
    }
    setError('');
    setSubmitting(true);

    const chartId =
      payload.dob && payload.tob && payload.pob
        ? makeChartId(payload.dob, payload.tob, payload.pob)
        : undefined;

    let cloudOk = false;
    if (user && user.emailVerified) {
      try {
        await createCloudOrder({
          orderId,
          uid: user.uid,
          kind: activeKind,
          title: finalTitle,
          amount: finalAmount,
          name: name.trim() || user.displayName || 'Guest',
          email: cleanEmail || user.email || CFG.email,
          dob: payload.dob || '',
          tob: payload.tob || '',
          pob: payload.pob || '',
          partnerDetails: payload.partnerDetails,
          question: payload.question,
          utr: utrDigits,
          chartId,
        });
        cloudOk = true;
      } catch (err) {
        console.error('Cloud order write failed:', err);
        setError('Saved receipt locally, though cloud sync had a temporary issue. Please also send the email receipt.');
      }
    }

    const record: OrderRecord = {
      orderId,
      createdAt: Date.now(),
      kind: activeKind,
      title: finalTitle,
      amount: finalAmount,
      name: name.trim() || 'Guest',
      email: cleanEmail,
      dob: payload.dob || '',
      tob: payload.tob || '',
      pob: payload.pob || '',
      partnerDetails: payload.partnerDetails,
      question: payload.question,
      utr: utrDigits,
      status: isDigital ? 'Instant Unlock Complete' : 'Confirmed — Awaiting Verification',
    };
    saveOrder(record);
    setCompletedOrder(record);
    setSavedToCloud(cloudOk);

    if (isDigital && onDigitalUnlock) {
      onDigitalUnlock(planChoice, utrDigits, orderId);
    }
    notify(cloudOk ? `Order ${orderId} saved to cloud & queued for UTR check.` : `Order ${orderId} receipt created.`);
    setSubmitting(false);
    setStep('done');
  };

  const receiptBody = completedOrder ? formatReceiptText(completedOrder, CFG.upi, CFG.email) : '';
  const mailSubject = completedOrder
    ? `Order ${completedOrder.orderId}: ${completedOrder.title} (${formatINR(completedOrder.amount)})`
    : `Vedastro Order ${orderId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${CFG.email}\nSubject: ${mailSubject}\n\n${receiptBody}`);
      setCopiedReceipt(true);
      notify('Order receipt copied to clipboard.');
      window.setTimeout(() => setCopiedReceipt(false), 2000);
    } catch {
      setCopiedReceipt(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Secure UPI Checkout"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#0B1226]/65 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-[680px] max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--c-line)] bg-gradient-to-b from-[var(--c-surface)] via-[var(--c-surface)] to-[var(--c-surface-soft)] p-5 sm:p-7 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.92)]"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[var(--c-line)] pb-4">
            <div>
              <p className="font-mono-tabular text-[11px] font-medium tracking-[0.16em] text-[var(--c-gold)]">
                Order {orderId} · Secure UPI Checkout
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-[var(--c-ink)]">
                {step === 'done' ? 'Receipt Confirmed' : finalTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="rounded-lg border border-[var(--c-line)] p-1.5 text-[var(--c-muted)] hover:border-[var(--c-gold)] hover:text-[var(--c-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
            {[
              { id: 'pay', label: '1. Pay via UPI' },
              { id: 'confirm', label: '2. Enter UTR' },
              { id: 'done', label: '3. Receipt & Access' },
            ].map((s, idx) => {
              const stepIdx = step === 'pay' ? 0 : step === 'confirm' ? 1 : 2;
              const active = idx === stepIdx;
              const done = idx < stepIdx;
              return (
                <div
                  key={s.id}
                  className={`rounded-md border px-2.5 py-1.5 text-center font-medium transition-colors ${
                    done
                      ? 'border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'
                      : active
                        ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                        : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] text-[var(--c-muted)]'
                  }`}
                >
                  {s.label}
                </div>
              );
            })}
          </div>

          {step === 'pay' && (
            <div className="mt-5 space-y-5">
              {isDigital && payload.allowBundleBump && (
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    { id: 'kundli' as const, label: 'Full Kundli', price: CFG.chartPrice, sub: '16 Vargas, Dasha & Remedies' },
                    { id: 'bundle' as const, label: 'Complete Bundle', price: CFG.bundlePrice, sub: 'Kundli + 12-Month Forecast · Save ₹50', best: true },
                    { id: 'year' as const, label: 'Year Ahead Only', price: CFG.yearPrice, sub: 'Month-by-month timing' },
                  ].map((opt) => {
                    const selected = planChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPlanChoice(opt.id)}
                        className={`rounded-lg border p-3 text-left transition-all ${
                          selected
                            ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)]'
                            : 'border-[var(--c-line)] bg-[var(--c-surface-soft)] hover:border-[var(--c-line)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-[var(--c-ink)]">{opt.label}</span>
                          {opt.best && <span className="text-[9.5px] font-semibold text-[var(--c-gold)]">BEST</span>}
                        </div>
                        <div className="mt-1 font-mono-tabular text-lg font-semibold text-[var(--c-gold)]">
                          {formatINR(opt.price)}
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-[var(--c-muted)] leading-snug">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              {payload.focusLabel && (
                <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-3.5 py-2 text-xs text-[var(--c-body)]">
                  Personalized focus: <strong className="text-[var(--c-gold)]">{payload.focusLabel}</strong>
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-[auto_1fr] items-center">
                <div className="flex justify-center">
                  <UpiQrCode amount={finalAmount} note={`${orderId} ${finalTitle}`} size={168} />
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[var(--c-muted)]">Amount payable now</p>
                    <div className="font-mono-tabular text-4xl font-semibold text-[var(--c-ink)]">
                      {formatINR(finalAmount)}
                    </div>
                    <p className="mt-1 text-xs text-[var(--c-emerald)]">
                      {isDigital
                        ? 'Instant browser preview + verified cloud unlock'
                        : 'Confirmed by email with exact reading delivery window'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <a
                      href={upiLink}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-3 text-sm font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5"
                    >
                      <Smartphone className="h-4 w-4" />
                      Open UPI App to Pay {formatINR(finalAmount)}
                    </a>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--c-muted)]">
                      <span>Works with GPay, PhonePe, Paytm, BHIM</span>
                      <span className="inline-flex items-center gap-1 text-[var(--c-body)]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[var(--c-emerald)]" />
                        Direct bank transfer
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('confirm')}
                    className="w-full rounded-lg border border-[var(--c-gold)] bg-[var(--c-ruby)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:brightness-110"
                  >
                    I&apos;ve Paid — Enter 12-Digit UTR →
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'confirm' && (
            <div className="mt-5 space-y-4">
              {!user ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-gold-soft)] px-4 py-3 text-xs">
                  <div className="inline-flex items-center gap-2 text-[var(--c-body)]">
                    <Cloud className="h-4 w-4 text-[var(--c-gold)] shrink-0" />
                    <span>Sign in to track verification &amp; restore on any device.</span>
                  </div>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--c-surface)] border border-[var(--c-line-gold)] px-3 py-1.5 font-semibold text-[var(--c-ink)] hover:border-[var(--c-gold)]"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[var(--c-gold)]" />
                    {signingIn ? 'Opening…' : 'Google Sign-In'}
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs text-[var(--c-emerald)]">
                  <Cloud className="h-3.5 w-3.5" />
                  Submitting under {user.email} for cloud tracking &amp; verification.
                </div>
              )}

              <p className="text-sm text-[var(--c-body)] leading-relaxed">
                Find the <strong className="text-[var(--c-ink)]">12-digit UTR / UPI Ref No.</strong> inside your GPay, PhonePe, Paytm, or BHIM payment receipt.
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cm-name" className="block text-xs font-medium text-[var(--c-body)]">
                    Your name
                  </label>
                  <input
                    id="cm-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cm-email" className="block text-xs font-medium text-[var(--c-body)]">
                    Your email {isDigital ? '(for receipt copy)' : '(required)'}
                  </label>
                  <input
                    id="cm-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="cm-utr" className="font-medium text-[var(--c-gold)]">
                    12-Digit UPI Transaction ID (UTR)
                  </label>
                  <span className={`font-mono-tabular ${utrDigits.length === 12 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-muted)]'}`}>
                    {utrDigits.length} / 12 digits
                  </span>
                </div>
                <input
                  id="cm-utr"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={utr}
                  onChange={(e) => {
                    setUtr(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. 534618902411"
                  className="mt-1.5 w-full rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-4 py-3 text-base font-mono-tabular tracking-[0.14em] text-[var(--c-ink)] focus:border-[var(--c-gold)] focus:outline-none"
                />
              </div>

              {error && <p className="text-xs font-medium text-[var(--c-danger)]">{error}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('pay')}
                  className="rounded-lg border border-[var(--c-line)] px-4 py-2.5 text-xs text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                >
                  ← Back to QR
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirm()}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-6 py-3 text-sm font-semibold text-[var(--c-on-gold)] hover:brightness-105 disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving Order…'
                    : isDigital
                      ? 'Unlock Report & Save Receipt'
                      : 'Generate Confirmed Receipt'}
                </button>
              </div>
            </div>
          )}

          {step === 'done' && completedOrder && (
            <div className="mt-5 space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] p-4">
                <CheckCircle2 className="h-5 w-5 text-[var(--c-emerald)] shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="text-sm font-semibold text-[var(--c-ink)]">
                    {savedToCloud
                      ? 'Order saved to your account and queued for UTR verification.'
                      : isDigital
                        ? 'All locked tabs are unlocked on this device.'
                        : 'Your booking receipt is saved locally in My Sanctuary.'}
                  </p>
                  <p className="mt-1 text-[var(--c-body)]">
                    Send the pre-filled email below to <strong className="text-[var(--c-gold)]">{CFG.email}</strong> (attach your UPI screenshot if handy) so we confirm your UTR promptly.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 text-xs space-y-1.5 font-mono-tabular">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--c-muted)]">Order ID</span>
                  <span className="text-[var(--c-gold)] font-semibold">{completedOrder.orderId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--c-muted)]">Service</span>
                  <span className="text-[var(--c-ink)] text-right font-sans">{completedOrder.title}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--c-muted)]">Amount Paid</span>
                  <span className="text-[var(--c-ink)] font-semibold">{formatINR(completedOrder.amount)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--c-muted)]">UPI UTR</span>
                  <span className="text-[var(--c-emerald)]">{completedOrder.utr}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--c-muted)]">Paid To</span>
                  <span className="text-[var(--c-body)]">{CFG.upi}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={buildMailtoLink(mailSubject, receiptBody)}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#A5213C] to-[#7A1428] border border-[#E3BC66]/45 px-5 py-2.5 text-xs font-semibold text-white"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Send Receipt Email
                </a>
                <a
                  href={buildGmailComposeLink(mailSubject, receiptBody)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--c-gold)]"
                >
                  Open in Gmail
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] px-4 py-2.5 text-xs text-[var(--c-body)] hover:text-[var(--c-ink)]"
                >
                  {copiedReceipt ? <Check className="h-3.5 w-3.5 text-[var(--c-emerald)]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedReceipt ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadReceiptFile(completedOrder, CFG.upi, CFG.email)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--c-line)] px-4 py-2.5 text-xs text-[var(--c-body)] hover:text-[var(--c-ink)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Receipt .txt
                </button>
              </div>

              <div className="flex justify-end border-t border-[var(--c-line)] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-6 py-2.5 text-xs font-semibold text-[var(--c-on-gold)]"
                >
                  {isDigital ? 'View My Unlocked Report' : 'Done'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
