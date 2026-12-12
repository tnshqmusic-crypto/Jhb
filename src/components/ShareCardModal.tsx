import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Share2, Sparkles, X } from 'lucide-react';
import { CFG } from '../config/vedastro';
import { useToast } from '../context/ToastContext';

export interface ShareCardData {
  kind: 'kundli' | 'match' | 'quiz';
  eyebrow: string;
  title: string;
  subtitle: string;
  highlightLabel: string;
  highlightValue: string;
  stats: Array<{ label: string; value: string }>;
  footerNote?: string;
}

interface ShareCardModalProps {
  open: boolean;
  data: ShareCardData | null;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderStoryCard(canvas: HTMLCanvasElement, data: ShareCardData) {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Royal Midnight Sapphire background gradient
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.28, 60, W * 0.5, H * 0.5, H * 0.78);
  bg.addColorStop(0, '#1B2D63');
  bg.addColorStop(0.5, '#0F1A3B');
  bg.addColorStop(1, '#070C1C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle starlight speckles
  let seed = data.title.length * 997 + data.highlightValue.length * 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    const sx = rand() * W;
    const sy = rand() * H;
    const sr = rand() * 2.1 + 0.4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fillStyle = i % 7 === 0 ? 'rgba(244, 217, 141, 0.75)' : `rgba(220, 232, 255, ${0.18 + rand() * 0.45})`;
    ctx.fill();
  }

  // Outer brass frame
  drawRoundedRect(ctx, 52, 52, W - 104, H - 104, 36);
  ctx.strokeStyle = 'rgba(230, 194, 110, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner subtle frame
  drawRoundedRect(ctx, 68, 68, W - 136, H - 136, 26);
  ctx.strokeStyle = 'rgba(230, 194, 110, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Celestial rings motif near top center
  const cx = W / 2;
  const cy = 285;
  [125, 162, 198].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(230, 194, 110, ${0.28 - idx * 0.08})`;
    ctx.lineWidth = idx === 0 ? 1.8 : 1;
    ctx.setLineDash(idx === 1 ? [5, 10] : []);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Diamond Kundli emblem in center of rings
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.rect(-62, -62, 124, 124);
  ctx.strokeStyle = '#E6C26E';
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(11, 19, 44, 0.85)';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.lineTo(62, 0);
  ctx.lineTo(0, 62);
  ctx.lineTo(-62, 0);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(244, 217, 141, 0.72)';
  ctx.stroke();
  ctx.fillStyle = '#F4D98D';
  ctx.font = '500 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ॐ', 0, 4);
  ctx.restore();

  // Eyebrow
  ctx.fillStyle = '#E6C26E';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(data.eyebrow.toUpperCase(), cx, 535);

  // Main title
  ctx.fillStyle = '#FFF7E2';
  ctx.font = '600 66px Georgia, serif';
  const titleText = data.title.length > 26 ? `${data.title.slice(0, 25)}…` : data.title;
  ctx.fillText(titleText, cx, 615);

  // Subtitle
  ctx.fillStyle = '#C9D5F0';
  ctx.font = '400 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(data.subtitle.slice(0, 48), cx, 675);

  // Highlight metric card
  drawRoundedRect(ctx, 118, 735, W - 236, 175, 24);
  ctx.fillStyle = 'rgba(230, 194, 110, 0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 194, 110, 0.48)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#E6C26E';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(data.highlightLabel.toUpperCase(), cx, 788);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 60px Georgia, serif';
  ctx.fillText(data.highlightValue.slice(0, 22), cx, 858);

  // Stats grid (2x2)
  const gridTop = 955;
  const colW = (W - 236 - 24) / 2;
  const rowH = 104;
  data.stats.slice(0, 4).forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = 118 + col * (colW + 24);
    const sy = gridTop + row * (rowH + 20);
    drawRoundedRect(ctx, sx, sy, colW, rowH, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 194, 110, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#A9B8DB';
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.label.toUpperCase(), sx + 26, sy + 36);

    ctx.fillStyle = '#F7F1E1';
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText(s.value.slice(0, 20), sx + 26, sy + 72);
  });

  // Brand footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E6C26E';
  ctx.font = '600 28px Georgia, serif';
  ctx.fillText(CFG.brand.toUpperCase(), cx, 1232);

  ctx.fillStyle = '#9BAACF';
  ctx.font = '400 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(data.footerNote || `Vedic & Tantrik Jyotish · ${CFG.email}`, cx, 1268);
}

export function ShareCardModal({ open, data, onClose }: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !data || !canvasRef.current) return;
    renderStoryCard(canvasRef.current, data);
  }, [open, data]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDownload = () => {
    if (!canvasRef.current || !data) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `vedastro-${data.kind}-card.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify('Cosmic Story Card downloaded as PNG.');
  };

  const handleShare = async () => {
    if (!canvasRef.current || !data) return;
    setBusy(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && navigator.share) {
        const file = new File([blob], `vedastro-${data.kind}-card.png`, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${CFG.brand} — ${data.title}`,
            text: `${data.title} · ${data.highlightLabel}: ${data.highlightValue}`,
            files: [file],
          });
          notify('Story card shared.');
          return;
        }
      }
      handleDownload();
    } catch {
      handleDownload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && data && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Share Cosmic Story Card">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1226]/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[420px] rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--c-line)] pb-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--c-gold)]">
                <Sparkles className="h-4 w-4" />
                Shareable Story Card
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share card"
                className="rounded-lg border border-[var(--c-line)] p-1 text-[var(--c-muted)] hover:text-[var(--c-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-[#E3BC66]/30 bg-[#070C1C]">
              <canvas ref={canvasRef} className="block h-auto w-full" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--c-line-gold)] bg-[var(--c-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--c-ink)] hover:border-[var(--c-gold)]"
              >
                <Download className="h-3.5 w-3.5 text-[var(--c-gold)]" />
                Download PNG
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleShare()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2.5 text-xs font-semibold text-[#1E1404] disabled:opacity-60"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Card
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
