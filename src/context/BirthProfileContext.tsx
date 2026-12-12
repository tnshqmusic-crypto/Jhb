import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';

export interface BirthProfile {
  name: string;
  dob: string;
  tob: string;
  pob: string;
  updatedAt: number;
}

const PROFILE_KEY = 'vedastro_birth_profile_v1';

const EMPTY_PROFILE: BirthProfile = {
  name: '',
  dob: '',
  tob: '',
  pob: '',
  updatedAt: 0,
};

interface BirthProfileContextValue {
  profile: BirthProfile;
  hasProfile: boolean;
  updateProfile: (partial: Partial<Omit<BirthProfile, 'updatedAt'>>) => void;
  clearProfile: () => void;
  syncProfileToCloud: (override?: BirthProfile) => Promise<void>;
}

const BirthProfileContext = createContext<BirthProfileContextValue>({
  profile: EMPTY_PROFILE,
  hasProfile: false,
  updateProfile: () => {},
  clearProfile: () => {},
  syncProfileToCloud: async () => {},
});

function readLocalProfile(): BirthProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return EMPTY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<BirthProfile>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      dob: typeof parsed.dob === 'string' ? parsed.dob : '',
      tob: typeof parsed.tob === 'string' ? parsed.tob : '',
      pob: typeof parsed.pob === 'string' ? parsed.pob : '',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

export function BirthProfileProvider({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  const [profile, setProfile] = useState<BirthProfile>(() => readLocalProfile());

  // Load synced birth profile once on sign-in (single getDoc, quota-friendly)
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const loadRemote = async () => {
      const path = `users/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (cancelled || !snap.exists()) return;
        const d = snap.data() as Partial<BirthProfile>;
        const local = readLocalProfile();
        // Hydrate from cloud if local profile is empty or older
        if (!local.dob && (d.dob || d.name || d.pob)) {
          const next: BirthProfile = {
            name: d.name || '',
            dob: d.dob || '',
            tob: d.tob || '',
            pob: d.pob || '',
            updatedAt: Date.now(),
          };
          setProfile(next);
          localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
          window.dispatchEvent(new CustomEvent('vedastro:profile-updated', { detail: next }));
        }
      } catch (err) {
        console.error('Could not load cloud profile:', err);
      }
      void path;
    };
    void loadRemote();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const updateProfile = useCallback((partial: Partial<Omit<BirthProfile, 'updatedAt'>>) => {
    setProfile((prev) => {
      const next: BirthProfile = {
        ...prev,
        ...partial,
        updatedAt: Date.now(),
      };
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      window.dispatchEvent(new CustomEvent('vedastro:profile-updated', { detail: next }));
      return next;
    });
  }, []);

  const clearProfile = useCallback(() => {
    setProfile(EMPTY_PROFILE);
    try {
      localStorage.removeItem(PROFILE_KEY);
    } catch {
      // Ignore
    }
    window.dispatchEvent(new CustomEvent('vedastro:profile-updated', { detail: EMPTY_PROFILE }));
  }, []);

  const syncProfileToCloud = useCallback(
    async (override?: BirthProfile) => {
      if (!user) return;
      const target = override || profile;
      const path = `users/${user.uid}`;
      try {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await setDoc(
            ref,
            {
              name: target.name.slice(0, 100),
              dob: target.dob.slice(0, 32),
              tob: target.tob.slice(0, 32),
              pob: target.pob.slice(0, 120),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } else {
          await setDoc(ref, {
            uid: user.uid,
            name: target.name.slice(0, 100),
            dob: target.dob.slice(0, 32),
            tob: target.tob.slice(0, 32),
            pob: target.pob.slice(0, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user, profile]
  );

  const hasProfile = Boolean(profile.dob);

  return (
    <BirthProfileContext.Provider value={{ profile, hasProfile, updateProfile, clearProfile, syncProfileToCloud }}>
      {children}
    </BirthProfileContext.Provider>
  );
}

export function useBirthProfile() {
  return useContext(BirthProfileContext);
}
