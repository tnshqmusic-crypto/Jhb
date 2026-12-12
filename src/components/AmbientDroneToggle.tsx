import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

/**
 * Pure Web Audio API ambient 432Hz-tuned harmonic drone (Sa - Pa - Sa).
 * Zero external audio files, defaults OFF, smooth fade in/out.
 */
export function AmbientDroneToggle() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  const toggle = () => {
    if (!playing) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!ctxRef.current) {
          const ctx = new AudioCtx();
          const master = ctx.createGain();
          master.gain.value = 0.0001;

          // Warm low-pass filter so the drone feels like a soft temple tanpura
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 420;
          filter.Q.value = 1.2;
          filter.connect(master);
          master.connect(ctx.destination);

          // 136.1 Hz (classic OM / Earth-year frequency), fifth, and gentle octave
          const freqs = [136.1, 204.15, 272.2, 136.5];
          freqs.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = idx === 1 ? 'triangle' : 'sine';
            osc.frequency.value = f;
            g.gain.value = idx === 0 ? 0.16 : idx === 1 ? 0.05 : idx === 2 ? 0.035 : 0.08;
            osc.connect(g);
            g.connect(filter);
            osc.start();
          });

          ctxRef.current = ctx;
          masterGainRef.current = master;
        }

        const ctx = ctxRef.current;
        const master = masterGainRef.current!;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.28, ctx.currentTime, 0.9);
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else if (ctxRef.current && masterGainRef.current) {
      const ctx = ctxRef.current;
      const master = masterGainRef.current;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.45);
      setPlaying(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? 'Mute ambient drone' : 'Play 136Hz ambient drone'}
      title={playing ? 'Mute ambient OM drone' : 'Play soft 136.1Hz temple drone'}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
        playing
          ? 'border-[var(--c-gold)] bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
          : 'border-[var(--c-line)] bg-[var(--c-surface)]/80 text-[var(--c-muted)] hover:border-[var(--c-line)] hover:text-[var(--c-ink)]'
      }`}
    >
      {playing ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
      <span className="hidden sm:inline">{playing ? '136Hz On' : 'Ambient'}</span>
    </button>
  );
}
