import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, sanitizeDocId } from './firebase';

export type CloudOrderStatus = 'pending' | 'verified' | 'rejected';

export interface CloudOrder {
  orderId: string;
  uid: string;
  kind: 'kundli' | 'year' | 'bundle' | 'consultation';
  title: string;
  amount: number;
  name: string;
  email: string;
  dob: string;
  tob: string;
  pob: string;
  partnerDetails?: string;
  question?: string;
  utr: string;
  chartId?: string;
  status: CloudOrderStatus;
  adminNote?: string;
  createdAt?: { seconds?: number; toMillis?: () => number } | null;
  updatedAt?: { seconds?: number; toMillis?: () => number } | null;
}

export interface CloudUnlock {
  uid: string;
  chartId: string;
  name?: string;
  dob?: string;
  tob?: string;
  pob?: string;
  kundli: boolean;
  year: boolean;
  orderId: string;
  verifiedBy: string;
  verifiedAt?: { seconds?: number; toMillis?: () => number } | null;
}

export async function createCloudOrder(input: {
  orderId: string;
  uid: string;
  kind: 'kundli' | 'year' | 'bundle' | 'consultation';
  title: string;
  amount: number;
  name: string;
  email: string;
  dob: string;
  tob: string;
  pob: string;
  partnerDetails?: string;
  question?: string;
  utr: string;
  chartId?: string;
}): Promise<void> {
  const path = `orders/${input.orderId}`;
  try {
    const payload: Record<string, unknown> = {
      orderId: input.orderId,
      uid: input.uid,
      kind: input.kind,
      title: input.title.slice(0, 120),
      amount: input.amount,
      name: (input.name || 'Guest').slice(0, 100),
      email: input.email.slice(0, 120),
      dob: (input.dob || '').slice(0, 32),
      tob: (input.tob || '').slice(0, 32),
      pob: (input.pob || '').slice(0, 120),
      utr: input.utr,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.partnerDetails) payload.partnerDetails = input.partnerDetails.slice(0, 500);
    if (input.question) payload.question = input.question.slice(0, 1000);
    if (input.chartId) payload.chartId = input.chartId.slice(0, 128);

    await setDoc(doc(db, 'orders', input.orderId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchMyCloudOrders(uid: string): Promise<CloudOrder[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(30));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as CloudOrder);
    return items.sort((a, b) => {
      const am = a.createdAt?.seconds || 0;
      const bm = b.createdAt?.seconds || 0;
      return bm - am;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyCloudUnlocks(uid: string): Promise<CloudUnlock[]> {
  const path = `users/${uid}/unlocks`;
  try {
    const q = query(collection(db, 'users', uid, 'unlocks'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudUnlock);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<CloudOrder[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudOrder);
  } catch {
    // Fallback if composite index / orderBy is unavailable on freshly created DB
    try {
      const q = query(collection(db, path), limit(50));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => d.data() as CloudOrder);
      return items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }
}

export async function adminReviewOrder(params: {
  order: CloudOrder;
  decision: 'verified' | 'rejected';
  adminEmail: string;
  adminNote?: string;
}): Promise<void> {
  const { order, decision, adminEmail, adminNote } = params;
  const path = `orders/${order.orderId}`;
  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', order.orderId);
    const updateData: Record<string, unknown> = {
      status: decision,
      updatedAt: serverTimestamp(),
    };
    if (typeof adminNote === 'string' && adminNote.trim()) {
      updateData.adminNote = adminNote.trim().slice(0, 300);
    }
    batch.update(orderRef, updateData);

    // Atomically grant cross-device unlock when verifying a digital report order
    if (decision === 'verified' && order.kind !== 'consultation' && order.chartId) {
      const unlockId = sanitizeDocId(order.chartId);
      const unlockRef = doc(db, 'users', order.uid, 'unlocks', unlockId);
      batch.set(
        unlockRef,
        {
          uid: order.uid,
          chartId: order.chartId.slice(0, 128),
          name: (order.name || '').slice(0, 100),
          dob: (order.dob || '').slice(0, 32),
          tob: (order.tob || '').slice(0, 32),
          pob: (order.pob || '').slice(0, 120),
          kundli: order.kind === 'kundli' || order.kind === 'bundle',
          year: order.kind === 'year' || order.kind === 'bundle',
          orderId: order.orderId,
          verifiedBy: adminEmail.slice(0, 120),
          verifiedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
