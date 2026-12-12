import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  Globe,
  Mail,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { buildMailtoLink, CFG } from './config/vedastro';
import { useAuth } from './context/AuthContext';
import { useBirthProfile } from './context/BirthProfileContext';
import { useLanguage } from './context/LanguageContext';
import { useToast } from './context/ToastContext';
import { NK } from './engine/astroData';
import { fetchMyCloudUnlocks } from './lib/cloudOrders';
import { getOrders, getUnlockForChart, getUnlockMap, makeChartId, saveUnlockForChart } from './lib/orderStore';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { AmbientDroneToggle } from './components/AmbientDroneToggle';
import { HeroSection } from './components/HeroSection';
import { KundliWorkspace } from './components/KundliWorkspace';
import { KundliMilan } from './components/KundliMilan';
import { TodaySky } from './components/TodaySky';
import { InteractiveTools } from './components/InteractiveTools';
import { CosmicLibrary } from './components/CosmicLibrary';
import { BookingSection, PrefillBooking } from './components/BookingSection';
import { CheckoutModal, CheckoutPayload } from './components/CheckoutModal';
import { SanctuaryDrawer } from './components/SanctuaryDrawer';
import { SiderealPlanetarium } from './components/SiderealPlanetarium';
import { RareVedicVault } from './components/RareVedicVault';
import { InteractiveAstroAcademy } from './components/InteractiveAstroAcademy';
import { AppView, CommandPalette } from './components/CommandPalette';
import { PersonalDailyPulse } from './components/PersonalDailyPulse';
import { VedicCalculatorsStudio } from './components/VedicCalculatorsStudio';

export default function App() {
  const { user, authReady } = useAuth();
  const { profile, hasProfile } = useBirthProfile();
  const { lang, toggleLang, t } = useLanguage();
  const { notify } = useToast();

  const [scrollPct, setScrollPct] = useState(0);
  const [view, setView] = useState<AppView>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [prefill, setPrefill] = useState<PrefillBooking | null>(null);
  const [quickDob, setQuickDob] = useState<string>('');
  const [theme, setTheme] = useState<'ivory' | 'cosmos'>('ivory');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPayload, setCheckoutPayload] = useState<CheckoutPayload | null>(null);
  const [sanctuaryOpen, setSanctuaryOpen] = useState(false);
  const [vaultCount, setVaultCount] = useState(0);
  const [drawerChartLoad, setDrawerChartLoad] = useState<{
    name: string;
    dob: string;
    tob: string;
    pob: string;
    ts: number;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('vedastro_theme_v1');
      if (saved === 'cosmos' || saved === 'ivory') {
        setTheme(saved);
        if (saved === 'cosmos') document.documentElement.setAttribute('data-theme', 'cosmos');
        else document.documentElement.removeAttribute('data-theme');
      }
    } catch {
      // Ignore
    }
  }, []);

  // Automatically hydrate verified cloud unlocks once per Google login session
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const syncUnlocks = async () => {
      try {
        const list = await fetchMyCloudUnlocks(user.uid);
        if (cancelled) return;
        list.forEach((cu) => {
          saveUnlockForChart({
            chartId: cu.chartId,
            name: cu.name || '',
            dob: cu.dob || '',
            tob: cu.tob || '',
            pob: cu.pob || '',
            kundli: cu.kundli,
            year: cu.year,
            orderId: cu.orderId,
            updatedAt: Date.now(),
          });
        });
      } catch (err) {
        console.error('Could not sync verified unlocks:', err);
      }
    };
    void syncUnlocks();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  // Global Cmd/Ctrl + K quick-jump shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'ivory' ? 'cosmos' : 'ivory';
    setTheme(next);
    if (next === 'cosmos') document.documentElement.setAttribute('data-theme', 'cosmos');
    else document.documentElement.removeAttribute('data-theme');
    try {
      localStorage.setItem('vedastro_theme_v1', next);
    } catch {
      // Ignore
    }
    notify(next === 'cosmos' ? 'Midnight Sapphire Cosmos enabled.' : 'Starlight Ivory theme enabled.', 'info');
  };

  useEffect(() => {
    const syncCount = () => {
      const unlocks = Object.keys(getUnlockMap()).length;
      const orders = getOrders().length;
      setVaultCount(unlocks + orders);
    };
    syncCount();
    window.addEventListener('vedastro:store-updated', syncCount);
    return () => window.removeEventListener('vedastro:store-updated', syncCount);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const denom = el.scrollHeight - el.clientHeight;
      setScrollPct(denom > 0 ? (el.scrollTop / denom) * 100 : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateTo = (targetView: AppView, anchor?: string) => {
    setView(targetView);
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      if (anchor) {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  const jumpToBooking = (payload: PrefillBooking) => {
    setPrefill({ ...payload });
    setView('book');
    window.setTimeout(() => {
      document.getElementById('book-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleQuickDobToKundli = (dob: string) => {
    setQuickDob(dob);
    setView('kundli');
    window.setTimeout(() => {
      document.getElementById('kundli-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const openCheckout = (payload: CheckoutPayload) => {
    setCheckoutPayload(payload);
    setCheckoutOpen(true);
  };

  const handleDigitalUnlock = (plan: 'kundli' | 'year' | 'bundle', utr: string, orderId: string) => {
    if (!checkoutPayload?.dob || !checkoutPayload?.tob || !checkoutPayload?.pob) return;
    const chartId = makeChartId(checkoutPayload.dob, checkoutPayload.tob, checkoutPayload.pob);
    const existing = getUnlockForChart(chartId);
    saveUnlockForChart({
      chartId,
      name: checkoutPayload.name || '',
      dob: checkoutPayload.dob,
      tob: checkoutPayload.tob,
      pob: checkoutPayload.pob,
      kundli: Boolean(existing?.kundli || plan === 'kundli' || plan === 'bundle'),
      year: Boolean(existing?.year || plan === 'year' || plan === 'bundle'),
      utrKundli: plan === 'kundli' || plan === 'bundle' ? utr : existing?.utrKundli,
      utrYear: plan === 'year' || plan === 'bundle' ? utr : existing?.utrYear,
      orderId,
      updatedAt: Date.now(),
    });
  };

  const showSection = (key: Exclude<AppView, 'all'>) => view === 'all' || view === key;

  const VIEW_TABS: Array<{ id: AppView; label: string }> = [
    { id: 'all', label: t('view_all') },
    { id: 'kundli', label: t('view_kundli') },
    { id: 'calculators', label: t('view_calculators') },
    { id: 'sky', label: t('view_sky') },
    { id: 'learn', label: t('view_learn') },
    { id: 'match', label: t('view_match') },
    { id: 'today', label: t('view_today') },
    { id: 'tools', label: t('view_tools') },
    { id: 'vault', label: t('view_vault') },
    { id: 'book', label: t('view_book') },
  ];

  return (
    <div className="relative min-h-screen sacred-grid">
      <StarfieldCanvas />

      {/* Hairline gold reading progress indicator */}
      <div
        aria-hidden="true"
        className="no-print fixed top-0 left-0 z-50 h-[2px] bg-gradient-to-r from-[#8A1830] via-[#E3BC66] to-[#FFF1C2]"
        style={{ width: `${scrollPct}%` }}
      />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--c-line)] bg-[var(--c-nav-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => navigateTo('all')}
            className="font-display text-2xl font-medium tracking-[0.14em] text-[var(--c-gold)] uppercase whitespace-nowrap shrink-0"
          >
            {CFG.brand}
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--c-body)]">
            <button type="button" onClick={() => navigateTo('kundli', 'kundli-section')} className="transition-colors hover:text-[var(--c-gold)] whitespace-nowrap shrink-0">
              {t('nav_kundli')}
            </button>
            <button type="button" onClick={() => navigateTo('learn', 'academy-section')} className="transition-colors hover:text-[var(--c-gold)] whitespace-nowrap shrink-0">
              {t('nav_learn')}
            </button>
            <button type="button" onClick={() => navigateTo('sky', 'planetarium-section')} className="transition-colors hover:text-[var(--c-gold)] whitespace-nowrap shrink-0">
              {t('nav_sky')}
            </button>
            <button type="button" onClick={() => navigateTo('match', 'match-section')} className="transition-colors hover:text-[var(--c-gold)] whitespace-nowrap shrink-0">
              {t('nav_match')}
            </button>
            <button type="button" onClick={() => navigateTo('book', 'reviews-section')} className="transition-colors hover:text-[var(--c-gold)] whitespace-nowrap shrink-0">
              {t('nav_reviews')}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Quick Jump Search"
              title="Search (Ctrl+K)"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--c-line)] text-[var(--c-body)] transition-colors hover:border-[var(--c-gold)] hover:text-[var(--c-gold)]"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('book', 'book-section')}
              className="inline-flex items-center justify-center rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2 text-xs font-semibold text-[var(--c-on-gold)] transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
            >
              {t('nav_book')}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--c-line)] text-[var(--c-ink)]"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Calm Focused-View Switcher Strip */}
        <div className="border-t border-[var(--c-line)]/70 bg-[var(--c-surface-soft)]/80">
          <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3 px-5 py-1.5 sm:px-8">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {VIEW_TABS.map((tabItem) => {
                const active = view === tabItem.id;
                return (
                  <button
                    key={tabItem.id}
                    type="button"
                    onClick={() => navigateTo(tabItem.id)}
                    className={`rounded-md px-3 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--c-gold-soft)] text-[var(--c-gold)] font-semibold'
                        : 'text-[var(--c-muted)] hover:text-[var(--c-ink)]'
                    }`}
                  >
                    {tabItem.label}
                  </button>
                );
              })}
            </div>

            {hasProfile && (
              <button
                type="button"
                onClick={() => setSanctuaryOpen(true)}
                className="hidden lg:inline-flex items-center gap-1.5 rounded-md border border-[var(--c-line)] bg-[var(--c-surface)] px-2.5 py-1 text-[11px] text-[var(--c-body)] hover:border-[var(--c-gold)] whitespace-nowrap shrink-0"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-[var(--c-gold)]" />
                <span>{profile.name || profile.dob}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-[72] md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0B1226]/65 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 z-10 flex h-full w-[82vw] max-w-[320px] flex-col border-l border-[var(--c-line)] bg-[var(--c-surface)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--c-line)] px-5 py-4">
                <span className="font-display text-xl tracking-[0.14em] text-[var(--c-gold)] uppercase">
                  {CFG.brand}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg border border-[var(--c-line)] p-1.5 text-[var(--c-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-1">
                {VIEW_TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      view === item.id
                        ? 'bg-[var(--c-gold-soft)] text-[var(--c-gold)]'
                        : 'text-[var(--c-body)] hover:bg-[var(--c-elevated)]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="border-t border-[var(--c-line)] p-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setPaletteOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] py-2.5 text-xs font-semibold text-[var(--c-ink)]"
                >
                  <Search className="h-3.5 w-3.5 text-[var(--c-gold)]" />
                  Search Planets, Rashis &amp; Tools
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--c-line)] py-2.5 text-xs font-semibold text-[var(--c-ink)]"
                  >
                    {theme === 'ivory' ? <Moon className="h-3.5 w-3.5 text-[var(--c-gold)]" /> : <Sun className="h-3.5 w-3.5 text-[var(--c-gold)]" />}
                    {theme === 'ivory' ? 'Cosmos' : 'Ivory'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--c-line)] py-2.5 text-xs font-semibold text-[var(--c-ink)]"
                  >
                    <Globe className="h-3.5 w-3.5 text-[var(--c-gold)]" />
                    {lang === 'en' ? 'हिंदी' : 'English'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSanctuaryOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] py-2.5 text-xs font-semibold text-[#1E1404]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {user ? 'My Account & Vault' : 'My Sanctuary Vault'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="relative z-10">
        {view === 'all' && (
          <>
            <HeroSection onQuickDobToKundli={handleQuickDobToKundli} />

            <PersonalDailyPulse
              onOpenKundli={() => navigateTo('kundli', 'kundli-section')}
              onOpenToday={() => navigateTo('today', 'today-section')}
              onAskAboutSky={(summary) => jumpToBooking({ tierId: 'q1', summary })}
            />

            {/* Subtle 27 Nakshatra Celestial Marquee */}
            <div
              id="nakshatra-marquee"
              aria-hidden="true"
              className="no-print overflow-hidden border-b border-[var(--c-line)] py-3.5 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]"
            >
              <div className="flex w-max animate-marquee items-center gap-8 font-display text-lg tracking-wide text-[var(--c-gold)]/72">
                {NK.concat(NK).map((nk, idx) => (
                  <span key={`${nk}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                    {nk}
                    <span className="text-[10px] opacity-55">✦</span>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {showSection('kundli') && (
          <KundliWorkspace
            prefillDob={quickDob}
            onOpenCheckout={openCheckout}
            loadChartRequest={drawerChartLoad}
            onSendToBooking={(details) =>
              jumpToBooking({
                tierId: 'full',
                name: details.name,
                dob: details.dob,
                tob: details.tob,
                pob: details.pob,
                summary: details.summary,
              })
            }
          />
        )}

        {showSection('calculators') && (
          <VedicCalculatorsStudio
            onSendInquiry={(subject, body) =>
              jumpToBooking({ tierId: 'q1', question: `${subject}\n\n${body}` })
            }
          />
        )}

        {showSection('learn') && <InteractiveAstroAcademy />}
        {showSection('sky') && <SiderealPlanetarium />}

        {showSection('match') && (
          <KundliMilan
            onSendToBooking={(payload) =>
              jumpToBooking({
                tierId: payload.tierId,
                name: payload.name,
                dob: payload.dob,
                tob: payload.tob,
                pob: payload.pob,
                partnerDetails: payload.partnerDetails,
                summary: payload.summary,
              })
            }
          />
        )}

        {showSection('today') && (
          <>
            {view === 'today' && (
              <div className="pt-6">
                <PersonalDailyPulse
                  onOpenKundli={() => navigateTo('kundli', 'kundli-section')}
                  onOpenToday={() => document.getElementById('today-section')?.scrollIntoView({ behavior: 'smooth' })}
                  onAskAboutSky={(summary) => jumpToBooking({ tierId: 'q1', summary })}
                />
              </div>
            )}
            <TodaySky />
          </>
        )}

        {showSection('tools') && (
          <InteractiveTools
            onSendPrashnaToBooking={(question, summary) =>
              jumpToBooking({
                tierId: 'prashna',
                question: `${question}\n(${summary})`,
              })
            }
          />
        )}

        {showSection('book') && <BookingSection prefill={prefill} onOpenCheckout={openCheckout} />}
        {showSection('vault') && <RareVedicVault />}
        {showSection('learn') && <CosmicLibrary />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="no-print relative z-10 border-t border-[var(--c-line)] bg-[var(--c-surface-soft)] py-12 pb-24 sm:pb-16">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="grid gap-10 border-b border-[var(--c-line)] pb-10 sm:grid-cols-3">
            <div>
              <div className="font-display text-2xl font-medium tracking-[0.14em] text-[var(--c-gold)] uppercase">
                {CFG.brand}
              </div>
              <p className="mt-3 max-w-[30ch] text-xs leading-relaxed text-[var(--c-muted)]">
                Vedic and Tantrik astrology rooted in classical calculation, honest interpretation, and practical remedies.
              </p>
            </div>
            <div className="text-xs space-y-2.5">
              <div className="font-semibold tracking-[0.14em] text-[var(--c-gold)] uppercase">Explore</div>
              <button type="button" onClick={() => navigateTo('sky', 'planetarium-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Live Sidereal Sky</button>
              <button type="button" onClick={() => navigateTo('kundli', 'kundli-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Janma Kundli</button>
              <button type="button" onClick={() => navigateTo('calculators', 'calculators-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Muhurat, Sade Sati &amp; Vrat</button>
              <button type="button" onClick={() => navigateTo('match', 'match-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Kundli Milan</button>
              <button type="button" onClick={() => navigateTo('today', 'today-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Panchang &amp; Choghadiya</button>
              <button type="button" onClick={() => navigateTo('vault', 'rare-vault-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Rare Vedic Vault</button>
              <button type="button" onClick={() => navigateTo('tools', 'tools-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">108 Japa Mala &amp; Card</button>
            </div>
            <div className="text-xs space-y-2.5">
              <div className="font-semibold tracking-[0.14em] text-[var(--c-gold)] uppercase">Connect</div>
              <a
                href={buildMailtoLink('Consultation Inquiry — Vedastro', 'Namaste Vedastro,\n\nI would like to inquire about a consultation.\n')}
                className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]"
              >
                {CFG.email}
              </a>
              <a
                href={`https://instagram.com/${CFG.insta}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]"
              >
                Instagram @{CFG.insta}
              </a>
              <button type="button" onClick={() => navigateTo('book', 'book-section')} className="block text-[var(--c-muted)] hover:text-[var(--c-gold)]">Book a Reading</button>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-2 text-[11px] text-[var(--c-muted)] sm:flex-row sm:items-center">
            <p>
              Astrology offers reflective guidance, not a substitute for medical, legal, or financial advice. Outcomes are never guaranteed.
            </p>
            <p>© {new Date().getFullYear()} {CFG.brand}</p>
          </div>
        </div>
      </footer>

      {/* Calm, Decluttered Bottom-Left Anchor: Sanctuary + Single Preferences Popover */}
      <div className="no-print fixed left-4 bottom-4 z-40 flex items-center gap-2">
        <div className="relative">
          <AnimatePresence>
            {prefsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="mb-2 flex w-[210px] flex-col gap-2 rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)]/95 p-3 shadow-[var(--c-shadow)] backdrop-blur-md"
              >
                <div className="flex items-center justify-between px-1 pb-1 border-b border-[var(--c-line)] text-[10.5px] font-semibold tracking-[0.14em] text-[var(--c-gold)] uppercase">
                  <span>Preferences</span>
                  <button
                    type="button"
                    onClick={() => setPrefsOpen(false)}
                    aria-label="Close preferences"
                    className="text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2 text-xs font-medium text-[var(--c-ink)] hover:border-[var(--c-gold)]"
                >
                  <span className="inline-flex items-center gap-2">
                    {theme === 'ivory' ? <Moon className="h-3.5 w-3.5 text-[var(--c-gold)]" /> : <Sun className="h-3.5 w-3.5 text-[var(--c-gold)]" />}
                    Theme
                  </span>
                  <span className="text-[11px] text-[var(--c-muted)]">{theme === 'ivory' ? 'Ivory' : 'Cosmos'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] px-3 py-2 text-xs font-medium text-[var(--c-ink)] hover:border-[var(--c-gold)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-[var(--c-gold)]" />
                    Language
                  </span>
                  <span className="text-[11px] text-[var(--c-muted)]">{lang === 'en' ? 'English' : 'हिंदी'}</span>
                </button>
                <div className="flex items-center justify-between px-1 pt-0.5 text-xs text-[var(--c-body)]">
                  <span>136Hz OM</span>
                  <AmbientDroneToggle />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setPrefsOpen((o) => !o)}
            aria-label="Open theme, language and sound preferences"
            title="Theme, Language & Sound"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--c-line)] bg-[var(--c-surface)]/95 text-[var(--c-gold)] shadow-[var(--c-shadow)] backdrop-blur-md transition-colors hover:border-[var(--c-gold)]"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSanctuaryOpen(true)}
          aria-label="Open My Sanctuary Vault"
          className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--c-line-gold)] bg-[var(--c-surface)]/95 px-4 text-xs font-semibold text-[var(--c-ink)] shadow-[var(--c-shadow)] backdrop-blur-md transition-colors hover:border-[var(--c-gold)] hover:text-[var(--c-gold)]"
        >
          <Bookmark className="h-3.5 w-3.5 text-[var(--c-gold)]" />
          <span className="hidden sm:inline">{vaultCount > 0 ? `${t('vault')} (${vaultCount})` : t('vault')}</span>
        </button>
      </div>

      {/* Discreet Floating Email Consultation Button (Bottom Right) */}
      <a
        href={buildMailtoLink('Consultation Inquiry — Vedastro', 'Namaste Vedastro,\n\nI have a quick question before booking.\n')}
        aria-label="Email Vedastro"
        className="no-print fixed right-4 bottom-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--c-line-gold)] bg-[var(--c-surface)] text-[var(--c-gold)] shadow-[var(--c-shadow)] transition-transform duration-150 hover:scale-105 sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5"
      >
        <Mail className="h-4 w-4" />
        <span className="hidden sm:inline text-xs font-semibold">{t('email_desk')}</span>
      </a>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigateTo}
        onOpenSanctuary={() => setSanctuaryOpen(true)}
      />

      <CheckoutModal
        open={checkoutOpen}
        payload={checkoutPayload}
        onClose={() => setCheckoutOpen(false)}
        onDigitalUnlock={handleDigitalUnlock}
      />

      <SanctuaryDrawer
        open={sanctuaryOpen}
        onClose={() => setSanctuaryOpen(false)}
        onLoadSavedChart={(entry) => {
          setDrawerChartLoad({ ...entry, ts: Date.now() });
          setView('kundli');
          window.setTimeout(() => {
            document.getElementById('kundli-section')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        }}
      />
    </div>
  );
}
