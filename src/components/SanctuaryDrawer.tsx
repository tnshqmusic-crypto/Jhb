import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Cloud,
  Download,
  Flame,
  LogIn,
  LogOut,
  Mail,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCircle2,
  X,
  XCircle,
} from 'lucide-react';
import { buildMailtoLink, CFG, formatINR } from '../config/vedastro';
import { useAuth } from '../context/AuthContext';
import { useBirthProfile } from '../context/BirthProfileContext';
import { useToast } from '../context/ToastContext';
import {
  adminReviewOrder,
  CloudOrder,
  CloudUnlock,
  fetchAllOrdersForAdmin,
  fetchMyCloudOrders,
  fetchMyCloudUnlocks,
} from '../lib/cloudOrders';
import {
  downloadReceiptFile,
  formatReceiptText,
  getOrders,
  getUnlockMap,
  OrderRecord,
  saveUnlockForChart,
  UnlockRecord,
} from '../lib/orderStore';

interface SanctuaryDrawerProps {
  open: boolean;
  onClose: () => void;
  onLoadSavedChart: (entry: { name: string; dob: string; tob: string; pob: string }) => void;
}

export function SanctuaryDrawer({ open, onClose, onLoadSavedChart }: SanctuaryDrawerProps) {
  const { user, isAdmin, signingIn, signInWithGoogle, logout } = useAuth();
  const { profile, hasProfile, clearProfile, syncProfileToCloud } = useBirthProfile();
  const { notify } = useToast();

  const [tab, setTab] = useState<'vault' | 'admin'>('vault');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [unlocks, setUnlocks] = useState<UnlockRecord[]>([]);
  const [cloudOrders, setCloudOrders] = useState<CloudOrder[]>([]);
  const [cloudUnlocks, setCloudUnlocks] = useState<CloudUnlock[]>([]);
  const [adminOrders, setAdminOrders] = useState<CloudOrder[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [syncingProfile, setSyncingProfile] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [malas, setMalas] = useState(0);

  const refreshLocal = () => {
    setOrders(getOrders());
    setUnlocks(Object.values(getUnlockMap()).sort((a, b) => b.updatedAt - a.updatedAt));
    try {
      const st = JSON.parse(localStorage.getItem('vedastro_daily_streak_v1') || '{"count":0}');
      setStreak(Number(st.count || 0));
      setMalas(Number(localStorage.getItem('vedastro_japa_total_v1') || '0'));
    } catch {
      // Ignore
    }
  };

  const refreshCloud = async () => {
    if (!user) {
      setCloudOrders([]);
      setCloudUnlocks([]);
      setAdminOrders([]);
      return;
    }
    setLoadingCloud(true);
    try {
      const [myOrd, myUnl] = await Promise.all([
        fetchMyCloudOrders(user.uid),
        fetchMyCloudUnlocks(user.uid),
      ]);
      setCloudOrders(myOrd);
      setCloudUnlocks(myUnl);
      // Mirror verified cloud unlocks locally so KundliWorkspace unlocks instantly across devices
      myUnl.forEach((cu) => {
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
      if (isAdmin) {
        const all = await fetchAllOrdersForAdmin();
        setAdminOrders(all);
      }
    } catch (err) {
      console.error('Could not refresh cloud vault:', err);
    } finally {
      setLoadingCloud(false);
    }
  };

  useEffect(() => {
    refreshLocal();
    const handler = () => refreshLocal();
    window.addEventListener('vedastro:store-updated', handler);
    return () => window.removeEventListener('vedastro:store-updated', handler);
  }, [open]);

  useEffect(() => {
    if (open && user) {
      void refreshCloud();
    }
  }, [open, user?.uid, isAdmin]);

  const handleSyncProfile = async () => {
    if (!user) return;
    setSyncingProfile(true);
    try {
      await syncProfileToCloud();
      notify('Birth profile synced to your Google account.');
    } catch {
      notify('Could not sync profile right now.', 'error');
    } finally {
      setSyncingProfile(false);
    }
  };

  const handleReview = async (order: CloudOrder, decision: 'verified' | 'rejected') => {
    if (!user?.email) return;
    setReviewingId(order.orderId);
    try {
      await adminReviewOrder({
        order,
        decision,
        adminEmail: user.email,
        adminNote: decision === 'verified' ? 'UTR matched in PNB statement' : 'UTR could not be matched — please email receipt',
      });
      notify(decision === 'verified' ? `Order ${order.orderId} verified & unlocked.` : `Order ${order.orderId} rejected.`, decision === 'verified' ? 'success' : 'info');
      await refreshCloud();
    } catch {
      notify('Could not update order status.', 'error');
    } finally {
      setReviewingId(null);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'verified') {
      return <span className="inline-flex items-center gap-1 rounded bg-[var(--c-emerald-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--c-emerald)]"><CheckCircle2 className="h-3 w-3" />Verified</span>;
    }
    if (status === 'rejected') {
      return <span className="inline-flex items-center gap-1 rounded bg-[var(--c-danger)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--c-danger)]"><XCircle className="h-3 w-3" />Rejected</span>;
    }
    return <span className="inline-flex items-center gap-1 rounded bg-[var(--c-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--c-gold)]">Pending Verification</span>;
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[65] flex justify-end" role="dialog" aria-modal="true" aria-label="My Sanctuary">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1226]/55 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-[430px] flex-col border-l border-[var(--c-line)] bg-[var(--c-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--c-line)] px-5 py-4">
              <div>
                <p className="text-[10.5px] font-medium tracking-[0.18em] text-[var(--c-gold)]">
                  {user ? 'Cloud-Synced Account' : 'Private Local Vault'}
                </p>
                <h3 className="font-display text-2xl text-[var(--c-ink)]">My Sanctuary</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="rounded-lg border border-[var(--c-line)] p-1.5 text-[var(--c-muted)] hover:text-[var(--c-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isAdmin && (
              <div className="grid grid-cols-2 border-b border-[var(--c-line)] bg-[var(--c-surface-soft)] px-4 pt-2">
                <button
                  type="button"
                  onClick={() => setTab('vault')}
                  className={`border-b-2 pb-2 text-xs font-semibold transition-colors ${
                    tab === 'vault' ? 'border-[var(--c-gold)] text-[var(--c-gold)]' : 'border-transparent text-[var(--c-muted)]'
                  }`}
                >
                  My Vault
                </button>
                <button
                  type="button"
                  onClick={() => setTab('admin')}
                  className={`inline-flex items-center justify-center gap-1.5 border-b-2 pb-2 text-xs font-semibold transition-colors ${
                    tab === 'admin' ? 'border-[var(--c-gold)] text-[var(--c-gold)]' : 'border-transparent text-[var(--c-muted)]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  UTR Desk ({adminOrders.filter((o) => o.status === 'pending').length})
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Google Auth Card */}
              <div className="rounded-xl border border-[var(--c-line-gold)] bg-[var(--c-elevated)] p-3.5">
                {user ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || 'Account'}
                          className="h-9 w-9 rounded-full border border-[var(--c-line-gold)] object-cover"
                        />
                      ) : (
                        <UserCircle2 className="h-9 w-9 text-[var(--c-gold)] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--c-ink)]">
                          {user.displayName || 'Vedastro Member'}
                          {isAdmin && <span className="ml-1.5 text-[10px] font-semibold text-[var(--c-gold)]">ADMIN</span>}
                        </div>
                        <div className="truncate text-[11px] text-[var(--c-muted)]">{user.email}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        notify('Signed out.', 'info');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--c-line)] px-2.5 py-1.5 text-[11px] text-[var(--c-muted)] hover:text-[var(--c-ink)]"
                    >
                      <LogOut className="h-3 w-3" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--c-ink)]">
                      <Cloud className="h-4 w-4 text-[var(--c-gold)]" />
                      Sync across all your devices
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--c-muted)]">
                      Sign in with Google to save your birth profile, restore verified reports anywhere, and track UTR verification status live.
                    </p>
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={async () => {
                        const signed = await signInWithGoogle();
                        if (signed) notify(`Signed in as ${signed.email}`);
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-4 py-2 text-xs font-semibold text-[#1E1404] disabled:opacity-60"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      {signingIn ? 'Opening Google…' : 'Continue with Google'}
                    </button>
                  </div>
                )}
              </div>

              {tab === 'admin' && isAdmin ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-[var(--c-gold)]">
                      Admin UTR Verification Desk ({adminOrders.length})
                    </div>
                    <button
                      type="button"
                      onClick={() => void refreshCloud()}
                      className="inline-flex items-center gap-1 rounded border border-[var(--c-line)] px-2 py-1 text-[10.5px] text-[var(--c-body)] hover:border-[var(--c-gold)]"
                    >
                      <RefreshCw className={`h-3 w-3 ${loadingCloud ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>
                  {adminOrders.length === 0 ? (
                    <p className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-4 text-xs text-[var(--c-muted)]">
                      No cloud orders submitted yet.
                    </p>
                  ) : (
                    adminOrders.map((ord) => (
                      <div key={ord.orderId} className="rounded-xl border border-[var(--c-line)] bg-[var(--c-elevated)] p-3.5 text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular font-semibold text-[var(--c-gold)]">{ord.orderId}</span>
                          {statusBadge(ord.status)}
                        </div>
                        <div className="font-medium text-[var(--c-ink)]">
                          {ord.title} · <span className="font-mono-tabular">{formatINR(ord.amount)}</span>
                        </div>
                        <div className="text-[11px] text-[var(--c-muted)] space-y-0.5">
                          <div>{ord.name} ({ord.email})</div>
                          <div>UTR: <strong className="font-mono-tabular text-[var(--c-ink)]">{ord.utr}</strong></div>
                          {(ord.dob || ord.pob) && <div>Birth: {ord.dob} {ord.tob} · {ord.pob}</div>}
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            disabled={reviewingId === ord.orderId || ord.status === 'verified'}
                            onClick={() => void handleReview(ord, 'verified')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--c-emerald)] px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-45"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verify &amp; Unlock
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === ord.orderId || ord.status === 'rejected'}
                            onClick={() => void handleReview(ord, 'rejected')}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--c-danger)]/40 px-3 py-1.5 text-[11px] font-semibold text-[var(--c-danger)] disabled:opacity-45"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <>
                  {/* Shared Active Birth Profile */}
                  <div className="rounded-xl border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--c-gold)]">Active Birth Profile</span>
                      {hasProfile && (
                        <button
                          type="button"
                          onClick={() => {
                            clearProfile();
                            notify('Birth profile cleared.', 'info');
                          }}
                          aria-label="Clear birth profile"
                          className="text-[var(--c-muted)] hover:text-[var(--c-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {hasProfile ? (
                      <>
                        <div className="font-medium text-[var(--c-ink)]">{profile.name || 'Saved Chart'}</div>
                        <div className="font-mono-tabular text-[11px] text-[var(--c-muted)]">
                          {profile.dob} {profile.tob ? `· ${profile.tob}` : ''} {profile.pob ? `· ${profile.pob}` : ''}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadSavedChart({
                                name: profile.name,
                                dob: profile.dob,
                                tob: profile.tob || '12:00',
                                pob: profile.pob || 'New Delhi, India',
                              });
                              onClose();
                            }}
                            className="rounded-md bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-3 py-1.5 text-[11px] font-semibold text-[#1E1404]"
                          >
                            Open in Kundli
                          </button>
                          {user && (
                            <button
                              type="button"
                              disabled={syncingProfile}
                              onClick={() => void handleSyncProfile()}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--c-line-gold)] px-3 py-1.5 text-[11px] font-semibold text-[var(--c-ink)]"
                            >
                              <Cloud className="h-3 w-3 text-[var(--c-gold)]" />
                              {syncingProfile ? 'Syncing…' : 'Sync Cloud'}
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-[11px] text-[var(--c-muted)]">
                        Enter your birth details once in the Hero Snapshot or Kundli generator — they automatically fill across Sky, Rare Vault, and Booking.
                      </p>
                    )}
                  </div>

                  {/* Practice Stats */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-3.5">
                      <div className="inline-flex items-center gap-1.5 text-[var(--c-gold)]">
                        <Flame className="h-3.5 w-3.5" />
                        Card Streak
                      </div>
                      <div className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--c-ink)]">
                        {streak} <span className="text-xs font-normal text-[var(--c-muted)]">days</span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-3.5">
                      <div className="text-[var(--c-gold)]">Completed Malas</div>
                      <div className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--c-ink)]">
                        {malas} <span className="text-xs font-normal text-[var(--c-muted)]">×108</span>
                      </div>
                    </div>
                  </div>

                  {/* Cloud Verified Orders */}
                  {user && cloudOrders.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-[var(--c-gold)] mb-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Cloud className="h-3.5 w-3.5" />
                          Cloud Order Status ({cloudOrders.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => void refreshCloud()}
                          className="text-[10.5px] font-normal text-[var(--c-muted)] hover:text-[var(--c-gold)]"
                        >
                          {loadingCloud ? 'Updating…' : 'Refresh'}
                        </button>
                      </div>
                      <div className="space-y-2">
                        {cloudOrders.map((co) => (
                          <div key={co.orderId} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-3 text-xs space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-tabular text-[11px] text-[var(--c-gold)]">{co.orderId}</span>
                              {statusBadge(co.status)}
                            </div>
                            <div className="font-medium text-[var(--c-ink)]">{co.title} · {formatINR(co.amount)}</div>
                            <div className="text-[10.5px] text-[var(--c-muted)]">UTR: <span className="font-mono-tabular">{co.utr}</span></div>
                            {co.adminNote && <div className="text-[10.5px] italic text-[var(--c-body)]">{co.adminNote}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unlocked Reports */}
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--c-gold)] mb-2.5">
                      <Bookmark className="h-3.5 w-3.5" />
                      Unlocked Reports ({Math.max(unlocks.length, cloudUnlocks.length)})
                    </div>
                    {unlocks.length === 0 ? (
                      <p className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5 text-xs text-[var(--c-muted)]">
                        Unlocked Kundli and Year Ahead reports are saved here (and across devices when verified via Google sign-in).
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {unlocks.map((u) => (
                          <button
                            key={u.chartId}
                            type="button"
                            onClick={() => {
                              onLoadSavedChart({ name: u.name, dob: u.dob, tob: u.tob, pob: u.pob });
                              onClose();
                            }}
                            className="w-full rounded-lg border border-[var(--c-emerald)]/35 bg-[var(--c-emerald-soft)] p-3 text-left text-xs hover:border-[#55C494]"
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold text-[var(--c-ink)]">
                              <span>{u.name || u.dob}</span>
                              <span className="inline-flex items-center gap-1 text-[10px] text-[var(--c-emerald)]">
                                <Check className="h-3 w-3" />
                                {u.kundli && u.year ? 'Bundle' : u.year ? 'Year Ahead' : 'Full Kundli'}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[var(--c-muted)]">
                              {u.dob} · {u.tob} · {u.pob}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Local Orders & Receipts */}
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--c-gold)] mb-2.5">
                      <ReceiptText className="h-3.5 w-3.5" />
                      Local Receipts ({orders.length})
                    </div>
                    {orders.length === 0 ? (
                      <p className="rounded-lg border border-[var(--c-line)] bg-[var(--c-surface-soft)] p-3.5 text-xs text-[var(--c-muted)]">
                        Every UPI booking or report unlock generates a permanent receipt with Order ID here.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {orders.map((ord) => (
                          <div key={ord.orderId} className="rounded-lg border border-[var(--c-line)] bg-[var(--c-elevated)] p-3.5 text-xs space-y-2">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-mono-tabular text-[11px] text-[var(--c-gold)]">{ord.orderId}</span>
                              <span className="font-mono-tabular font-semibold text-[var(--c-ink)]">{formatINR(ord.amount)}</span>
                            </div>
                            <div className="font-medium text-[var(--c-body)]">{ord.title}</div>
                            <div className="text-[10.5px] text-[var(--c-muted)]">
                              UTR: <span className="font-mono-tabular text-[var(--c-body)]">{ord.utr}</span> · {ord.status}
                            </div>
                            <div className="flex gap-2 pt-1">
                              <a
                                href={buildMailtoLink(
                                  `Order ${ord.orderId}: ${ord.title}`,
                                  formatReceiptText(ord, CFG.upi, CFG.email)
                                )}
                                className="inline-flex items-center gap-1 rounded border border-[var(--c-line)] px-2.5 py-1 text-[10.5px] text-[var(--c-gold)] hover:border-[var(--c-gold)]"
                              >
                                <Mail className="h-3 w-3" />
                                Email
                              </a>
                              <button
                                type="button"
                                onClick={() => downloadReceiptFile(ord, CFG.upi, CFG.email)}
                                className="inline-flex items-center gap-1 rounded border border-[var(--c-line)] px-2.5 py-1 text-[10.5px] text-[var(--c-body)] hover:text-[var(--c-ink)]"
                              >
                                <Download className="h-3 w-3" />
                                Receipt
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="border-t border-[var(--c-line)] p-4 text-center text-[11px] text-[var(--c-muted)]">
              {user ? 'Synced securely with Firebase' : 'Saved on this browser'} · Support: {CFG.email}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
