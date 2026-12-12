import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Heart,
  Mail,
  Orbit,
  Search,
  Sparkles,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { NK, PN, SG } from '../engine/astroData';

export type AppView = 'all' | 'kundli' | 'calculators' | 'sky' | 'learn' | 'match' | 'today' | 'tools' | 'vault' | 'book';

interface JumpItem {
  id: string;
  label: string;
  group: string;
  sub: string;
  view: AppView;
  anchor: string;
}

const BASE_ITEMS: JumpItem[] = [
  { id: 'kundli', label: 'Janma Kundli Generator', group: 'Core Tools', sub: 'D1/D9, 16 Vargas, Dasha & remedies', view: 'kundli', anchor: 'kundli-section' },
  { id: 'muhurat', label: 'Shubh Muhurat Finder', group: 'Calculators', sub: 'Next 30 days: Vivah, home, vehicle, business', view: 'calculators', anchor: 'calculators-section' },
  { id: 'sadesati', label: '30-Year Sade Sati Timeline', group: 'Calculators', sub: 'Exact Saturn start/end dates & Dhaiya', view: 'calculators', anchor: 'calculators-section' },
  { id: 'ratna', label: 'Gemstone & Rudraksha Advisor', group: 'Calculators', sub: 'Safe Trikona stones, substitutes & mantras', view: 'calculators', anchor: 'calculators-section' },
  { id: 'babyname', label: 'Baby Name Nakshatra Akshara', group: 'Calculators', sub: '108 classical starting syllables & names', view: 'calculators', anchor: 'calculators-section' },
  { id: 'calendar', label: '90-Day Ekadashi & Vrat Calendar', group: 'Calculators', sub: 'Purnima, Amavasya, Pradosh & Sankranti', view: 'calculators', anchor: 'calculators-section' },
  { id: 'sky', label: 'Live Sidereal Planetarium', group: 'Core Tools', sub: '50-year time travel & Drishti rays', view: 'sky', anchor: 'planetarium-section' },
  { id: 'learn', label: 'Interactive Astro Academy', group: 'Learn', sub: '10-question quiz, 12-house map, myths', view: 'learn', anchor: 'academy-section' },
  { id: 'match', label: 'Kundli Milan (36 Gunas)', group: 'Core Tools', sub: 'Marriage compatibility & Mangal check', view: 'match', anchor: 'match-section' },
  { id: 'today', label: "Today's Panchang & Sky", group: 'Daily', sub: 'Choghadiya, Moon phase & Rahu Kaal', view: 'today', anchor: 'today-section' },
  { id: 'tools', label: '108 Japa Mala & Prashna', group: 'Daily', sub: 'Daily Graha card, Lo Shu & Numerology', view: 'tools', anchor: 'tools-section' },
  { id: 'vault', label: 'Rare Vedic Wisdom Vault', group: 'Learn', sub: '22nd Drekkana, 64th Navamsha & knots', view: 'vault', anchor: 'rare-vault-section' },
  { id: 'book', label: 'Book Email Consultation', group: 'Consult', sub: 'Verified UPI checkout & reading tiers', view: 'book', anchor: 'book-section' },
  { id: 'reviews', label: 'Verified Reader Reviews', group: 'Consult', sub: 'Real client stories & FAQ', view: 'book', anchor: 'reviews-section' },
  { id: 'library', label: 'Navagraha & 12 Rashis', group: 'Learn', sub: 'Classical traits, deities & metals', view: 'learn', anchor: 'library-section' },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView, anchor?: string) => void;
  onOpenSanctuary: () => void;
}

export function CommandPalette({ open, onClose, onNavigate, onOpenSanctuary }: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const allItems = useMemo<JumpItem[]>(() => {
    const planetItems: JumpItem[] = Object.entries(PN).map(([k, name]) => ({
      id: `pl-${k}`,
      label: `${name} (${k})`,
      group: 'Navagraha',
      sub: 'Inspect live transit in Sky or Academy',
      view: 'sky',
      anchor: 'planetarium-section',
    }));
    const rashiItems: JumpItem[] = SG.map((name, idx) => ({
      id: `sg-${idx}`,
      label: `${name} Rashi (House ${idx + 1})`,
      group: 'Rashis',
      sub: 'Explore classical sign traits & sky',
      view: 'learn',
      anchor: 'library-section',
    }));
    const nkItems: JumpItem[] = NK.map((name) => ({
      id: `nk-${name}`,
      label: `${name} Nakshatra`,
      group: 'Nakshatras',
      sub: 'Open Secret Codex inside Rare Vedic Vault',
      view: 'vault',
      anchor: 'rare-vault-section',
    }));
    return [
      ...BASE_ITEMS,
      {
        id: 'profile',
        label: 'My Sanctuary & Birth Profile',
        group: 'Account',
        sub: 'Saved charts, orders, Google sync & admin desk',
        view: 'all',
        anchor: '__sanctuary__',
      },
      ...planetItems,
      ...rashiItems,
      ...nkItems,
    ];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 10);
    return allItems
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.sub.toLowerCase().includes(q) ||
          i.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, allItems]);

  const iconFor = (group: string) => {
    if (group === 'Core Tools') return <Sparkles className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Calculators') return <Compass className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Navagraha') return <Orbit className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Daily') return <Sun className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Consult') return <Mail className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Account') return <UserCircle2 className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Nakshatras') return <Compass className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    if (group === 'Rashis') return <Heart className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
    return <BookOpen className="h-3.5 w-3.5 text-[var(--c-gold)]" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Jump Search"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1226]/65 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[540px] overflow-hidden rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--c-line)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--c-gold)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a tool, planet, Rashi, or Nakshatra…"
                className="flex-1 bg-transparent text-sm text-[var(--c-ink)] placeholder:text-[var(--c-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="rounded-md border border-[var(--c-line)] p-1 text-[var(--c-muted)] hover:text-[var(--c-ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-[var(--c-muted)]">
                  No matching tool, planet, or Nakshatra found.
                </p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.anchor === '__sanctuary__') {
                        onClose();
                        onOpenSanctuary();
                      } else {
                        onNavigate(item.view, item.anchor);
                        onClose();
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--c-elevated)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)]">
                        {iconFor(item.group)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--c-ink)]">{item.label}</div>
                        <div className="truncate text-[11px] text-[var(--c-muted)]">{item.sub}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[10.5px] text-[var(--c-muted)]">
                      <span>{item.group}</span>
                      <ArrowRight className="h-3 w-3 text-[var(--c-gold)]" />
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="border-t border-[var(--c-line)] bg-[var(--c-surface-soft)] px-4 py-2 text-[10.5px] text-[var(--c-muted)] flex items-center justify-between">
              <span>Shortcut: Ctrl / Cmd + K</span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
