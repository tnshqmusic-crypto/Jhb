export interface UnlockRecord {
  chartId: string;
  name: string;
  dob: string;
  tob: string;
  pob: string;
  kundli: boolean;
  year: boolean;
  utrKundli?: string;
  utrYear?: string;
  orderId?: string;
  updatedAt: number;
}

export interface OrderRecord {
  orderId: string;
  createdAt: number;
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
  status: 'Confirmed — Awaiting Verification' | 'Instant Unlock Complete';
}

const UNLOCKS_KEY = 'vedastro_unlocks_v2';
const ORDERS_KEY = 'vedastro_orders_v2';

export function makeChartId(dob: string, tob: string, pob: string): string {
  return `${dob}|${tob}|${pob.toLowerCase().trim().slice(0, 32)}`;
}

export function generateOrderId(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  const d = new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `VED-${yy}${mm}-${num}`;
}

export function getUnlockMap(): Record<string, UnlockRecord> {
  try {
    const raw = localStorage.getItem(UNLOCKS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UnlockRecord>) : {};
  } catch {
    return {};
  }
}

export function getUnlockForChart(chartId: string): UnlockRecord | null {
  const map = getUnlockMap();
  return map[chartId] || null;
}

export function saveUnlockForChart(record: UnlockRecord) {
  try {
    const map = getUnlockMap();
    map[record.chartId] = { ...record, updatedAt: Date.now() };
    localStorage.setItem(UNLOCKS_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('vedastro:store-updated'));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOrders(): OrderRecord[] {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveOrder(order: OrderRecord) {
  try {
    const existing = getOrders().filter((o) => o.orderId !== order.orderId);
    localStorage.setItem(ORDERS_KEY, JSON.stringify([order, ...existing].slice(0, 20)));
    window.dispatchEvent(new CustomEvent('vedastro:store-updated'));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatReceiptText(order: OrderRecord, upi: string, email: string): string {
  return [
    '====================================',
    'VEDASTRO — OFFICIAL BOOKING RECEIPT',
    '====================================',
    `Order ID: ${order.orderId}`,
    `Date: ${new Date(order.createdAt).toLocaleString('en-IN')}`,
    `Service: ${order.title}`,
    `Amount Paid: ₹${order.amount.toLocaleString('en-IN')}`,
    `Paid To UPI: ${upi}`,
    `UPI UTR Reference: ${order.utr}`,
    `Status: ${order.status}`,
    '------------------------------------',
    `Name: ${order.name || '-'}`,
    `Reply Email: ${order.email || '-'}`,
    `Birth Details: ${order.dob || '-'} ${order.tob || ''} ${order.pob ? '· ' + order.pob : ''}`,
    order.partnerDetails ? `Partner Details: ${order.partnerDetails}` : '',
    order.question ? `Context / Question: ${order.question}` : '',
    '------------------------------------',
    `Support & Verification: ${email}`,
    '====================================',
  ]
    .filter(Boolean)
    .join('\n');
}

export function downloadReceiptFile(order: OrderRecord, upi: string, email: string) {
  try {
    const content = formatReceiptText(order, upi, email);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.orderId}-vedastro-receipt.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore download failure
  }
}
