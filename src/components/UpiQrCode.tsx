import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { buildUpiUri, CFG, formatINR } from '../config/vedastro';
import { useToast } from '../context/ToastContext';

interface UpiQrCodeProps {
  amount: number;
  note: string;
  size?: number;
}

export function UpiQrCode({ amount, note, size = 180 }: UpiQrCodeProps) {
  const { notify } = useToast();
  const [mode, setMode] = useState<'official' | 'amount'>('official');
  const [dynamicUrl, setDynamicUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const uri = buildUpiUri(amount, note);
    QRCode.toDataURL(uri, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#14110D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDynamicUrl(url);
      })
      .catch(() => {
        // Fallback smoothly to official cropped QR
      });
    return () => {
      active = false;
    };
  }, [amount, note, size]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CFG.upi);
      setCopied(true);
      notify(`UPI ID copied: ${CFG.upi}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="w-full max-w-[260px] rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-4 shadow-[var(--c-shadow)]">
      {/* Header badge */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--c-line)]">
        <div>
          <div className="font-display text-lg leading-none text-[var(--c-gold)] tracking-[0.08em] uppercase">
            Vedastro
          </div>
          <div className="mt-1 text-[10px] text-[var(--c-muted)] inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-[var(--c-emerald)]" />
            Verified PNB UPI
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-[var(--c-muted)]">Payable</div>
          <div className="font-mono-tabular text-base font-semibold text-[var(--c-ink)]">
            {formatINR(amount)}
          </div>
        </div>
      </div>

      {/* QR switcher */}
      <div className="mt-3 grid grid-cols-2 rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-0.5 text-[10.5px]">
        <button
          type="button"
          onClick={() => setMode('official')}
          className={`rounded-md py-1 font-medium transition-colors ${
            mode === 'official' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
          }`}
        >
          Official QR
        </button>
        <button
          type="button"
          onClick={() => setMode('amount')}
          className={`rounded-md py-1 font-medium transition-colors ${
            mode === 'amount' ? 'bg-[var(--c-gold-bright)] text-[var(--c-on-gold)]' : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
          }`}
        >
          Pre-filled QR
        </button>
      </div>

      {/* Pristine QR frame with delicate antique-gold corner ticks */}
      <div className="relative mt-3 rounded-xl bg-white p-2.5 shadow-inner">
        <span className="pointer-events-none absolute top-1 left-1 h-3 w-3 border-t-2 border-l-2 border-[#C89A3E] rounded-tl-sm" />
        <span className="pointer-events-none absolute top-1 right-1 h-3 w-3 border-t-2 border-r-2 border-[#C89A3E] rounded-tr-sm" />
        <span className="pointer-events-none absolute bottom-1 left-1 h-3 w-3 border-b-2 border-l-2 border-[#C89A3E] rounded-bl-sm" />
        <span className="pointer-events-none absolute bottom-1 right-1 h-3 w-3 border-b-2 border-r-2 border-[#C89A3E] rounded-br-sm" />

        {mode === 'official' ? (
          <img
            src={CFG.upiQrImage}
            alt={`Official PNB UPI QR code for ${CFG.upi}`}
            className="mx-auto block w-full aspect-square object-contain rounded-md"
          />
        ) : dynamicUrl ? (
          <img
            src={dynamicUrl}
            alt={`Pre-filled UPI QR code for ${formatINR(amount)}`}
            className="mx-auto block w-full aspect-square object-contain rounded-md"
          />
        ) : (
          <div className="mx-auto w-full aspect-square rounded-md bg-[#ede5d6] animate-pulse" />
        )}
      </div>

      {/* UPI ID copy strip */}
      <button
        type="button"
        onClick={handleCopy}
        className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2 text-[11px] transition-colors hover:border-[var(--c-gold)]"
      >
        <span className="font-mono-tabular truncate text-[var(--c-ink)]">{CFG.upi}</span>
        <span className="inline-flex items-center gap-1 text-[var(--c-gold)] shrink-0 font-medium">
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </span>
      </button>

      <p className="mt-2.5 text-center text-[10px] tracking-[0.06em] text-[var(--c-muted)]">
        BHIM · GPay · PhonePe · Paytm · Any UPI
      </p>
    </div>
  );
}
