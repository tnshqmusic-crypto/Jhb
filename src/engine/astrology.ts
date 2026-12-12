import {
  CB,
  CITIES,
  DL,
  DR,
  DY,
  EX,
  G7,
  G9,
  NK,
  OW,
  PlanetKey,
  SevenPlanetKey,
  SG,
  SGL,
  TN,
  WD,
  YN,
} from './astroData';

const D2R = Math.PI / 180;
export const rv = (x: number) => ((x % 360) + 360) % 360;
const at = (y: number, x: number) => rv(Math.atan2(y, x) / D2R);
const sn = (x: number) => Math.sin(x * D2R);
const cs = (x: number) => Math.cos(x * D2R);

const EL: Record<SevenPlanetKey, Array<[number, number]>> = {
  Su: [[0, 0], [0, 0], [282.9404, 4.70935e-5], [1, 0], [0.016709, -1.151e-9], [356.047, 0.9856002585]],
  Mo: [[125.1228, -0.0529538083], [5.1454, 0], [318.0634, 0.1643573223], [60.2666, 0], [0.0549, 0], [115.3654, 13.0649929509]],
  Me: [[48.3313, 3.24587e-5], [7.0047, 5e-8], [29.1241, 1.01444e-5], [0.387098, 0], [0.205635, 5.59e-10], [168.6562, 4.0923344368]],
  Ve: [[76.6799, 2.4659e-5], [3.3946, 2.75e-8], [54.891, 1.38374e-5], [0.72333, 0], [0.006773, -1.302e-9], [48.0052, 1.6021302244]],
  Ma: [[49.5574, 2.11081e-5], [1.8497, -1.78e-8], [286.5016, 2.92961e-5], [1.523688, 0], [0.093405, 2.516e-9], [18.6021, 0.5240207766]],
  Ju: [[100.4542, 2.76854e-5], [1.303, -1.557e-7], [273.8777, 1.64505e-5], [5.20256, 0], [0.048498, 4.469e-9], [19.895, 0.0830853001]],
  Sa: [[113.6634, 2.3898e-5], [2.4886, -1.081e-7], [339.3939, 2.97661e-5], [9.55475, 0], [0.055546, -9.499e-9], [316.967, 0.0334442282]],
};

function orbitalPos(k: SevenPlanetKey, d: number) {
  let [N, i, w, a, e, M] = EL[k].map(([b, r]) => b + r * d);
  M = rv(M);
  let E = M + (e / D2R) * sn(M) * (1 + e * cs(M));
  for (let j = 0; j < 6; j++) {
    E -= (E - (e / D2R) * sn(E) - M) / (1 - e * cs(E));
  }
  const x = a * (cs(E) - e);
  const y = a * Math.sqrt(1 - e * e) * sn(E);
  const u = at(y, x) + w;
  const r = Math.hypot(x, y);
  return {
    M,
    w,
    N,
    x: r * (cs(N) * cs(u) - sn(N) * sn(u) * cs(i)),
    y: r * (sn(N) * cs(u) + cs(N) * sn(u) * cs(i)),
  };
}

export function tropicalLongitudes(d: number): Record<PlanetKey, number> {
  const P = {} as Record<SevenPlanetKey, ReturnType<typeof orbitalPos>>;
  const L = {} as Record<PlanetKey, number>;
  for (const k of G7) P[k] = orbitalPos(k, d);

  const s = P.Su;
  const m = P.Mo;
  const Ms = s.M;
  const Mm = m.M;
  const Ls = s.w + s.M;
  const Lm = m.N + m.w + m.M;
  const Dd = Lm - Ls;
  const F = Lm - m.N;

  L.Su = at(s.y, s.x);
  L.Mo = rv(
    at(m.y, m.x) -
      1.274 * sn(Mm - 2 * Dd) +
      0.658 * sn(2 * Dd) -
      0.186 * sn(Ms) -
      0.059 * sn(2 * Mm - 2 * Dd) -
      0.057 * sn(Mm - 2 * Dd + Ms) +
      0.053 * sn(Mm + 2 * Dd) +
      0.046 * sn(2 * Dd - Ms) +
      0.041 * sn(Mm - Ms) -
      0.035 * sn(Dd) -
      0.031 * sn(Mm + Ms) -
      0.015 * sn(2 * F - 2 * Dd) +
      0.011 * sn(Mm - 4 * Dd)
  );

  for (const k of ['Me', 'Ve', 'Ma', 'Ju', 'Sa'] as const) {
    L[k] = at(P[k].y + s.y, P[k].x + s.x);
  }

  const Mj = P.Ju.M;
  const Mt = P.Sa.M;
  L.Ju = rv(
    L.Ju -
      0.332 * sn(2 * Mj - 5 * Mt - 67.6) -
      0.056 * sn(2 * Mj - 2 * Mt + 21) +
      0.042 * sn(3 * Mj - 5 * Mt + 21) -
      0.036 * sn(Mj - 2 * Mt) +
      0.022 * cs(Mj - Mt) +
      0.023 * sn(2 * Mj - 3 * Mt + 52) -
      0.016 * sn(Mj - 5 * Mt - 69)
  );
  L.Sa = rv(
    L.Sa +
      0.812 * sn(2 * Mj - 5 * Mt - 67.6) -
      0.229 * cs(2 * Mj - 4 * Mt - 2) +
      0.119 * sn(Mj - 2 * Mt - 3) +
      0.046 * sn(2 * Mj - 6 * Mt - 69) +
      0.014 * sn(Mj - 3 * Mt + 32)
  );
  L.Ra = rv(m.N);
  L.Ke = rv(m.N + 180);
  return L;
}

/** Chitra Paksha (Lahiri) Ayanamsa refined for epoch J2000 */
export const getLahiriAyanamsa = (jd: number) =>
  23.8570923 + 0.013969713 * ((jd - 2451545.0) / 365.25);

export interface ChartCalculation {
  sid: Record<PlanetKey | 'As', number>;
  retro: Partial<Record<PlanetKey, boolean>>;
  ay: number;
  trop: Record<PlanetKey, number>;
}

export function calcChart(utcMs: number, lat: number, lon: number): ChartCalculation {
  const J = utcMs / 864e5 + 2440587.5;
  const d = J - 2451543.5;
  const T = (J - 2451545) / 36525;
  const ay = getLahiriAyanamsa(J);
  const L = tropicalLongitudes(d);
  const a1 = tropicalLongitudes(d + 0.5);
  const a0 = tropicalLongitudes(d - 0.5);

  const th = rv(280.46061837 + 360.98564736629 * (J - 2451545) + 0.000387933 * T * T + lon);
  const ep = 23.4393 - 0.0130042 * T;
  const asc = at(cs(th), -(sn(th) * cs(ep) + Math.tan(lat * D2R) * sn(ep)));

  const sid = {} as Record<PlanetKey | 'As', number>;
  const retro: Partial<Record<PlanetKey, boolean>> = {};
  for (const k of G9) sid[k] = rv(L[k] - ay);
  sid.As = rv(asc - ay);

  for (const k of ['Me', 'Ve', 'Ma', 'Ju', 'Sa'] as const) {
    retro[k] = ((a1[k] - a0[k] + 540) % 360) - 180 < 0;
  }
  retro.Ra = true;
  retro.Ke = true;
  return { sid, retro, ay, trop: L };
}

export function getTimezoneOffsetMinutes(tz: string, ms: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(ms));
  const g = (t: string) => Number(parts.find((x) => x.type === t)?.value ?? 0);
  const hour = g('hour') % 24;
  return (Date.UTC(g('year'), g('month') - 1, g('day'), hour, g('minute'), g('second')) - Math.floor(ms / 1000) * 1000) / 6e4;
}

export function siderealAt(k: PlanetKey, utcMs: number): number {
  const J = utcMs / 864e5 + 2440587.5;
  return rv(tropicalLongitudes(J - 2451543.5)[k] - getLahiriAyanamsa(J));
}

/**
 * FIXED Sunrise/Sunset calculation using true 00:00 UTC midnight of the local calendar date.
 * The original HTML mistakenly shifted d0 by the timezone offset, causing sunrise/sunset in India
 * (and therefore Gulika & Mandi) to be shifted by +5.5 hours!
 */
export function computeSunriseSunset(utcDateMidnightMs: number, lat: number, lon: number) {
  const J = utcDateMidnightMs / 864e5 + 2440587.5 + 0.5 - lon / 360;
  const d = J - 2451543.5;
  const T = (J - 2451545) / 36525;
  const ep = 23.4393 - 0.0130042 * T;
  const lam = tropicalLongitudes(d).Su;
  const dec = Math.asin(sn(ep) * sn(lam)) / D2R;
  const ra = at(cs(ep) * sn(lam), cs(lam));
  const L0 = rv(280.46646 + 36000.76983 * T);
  const eot = (((L0 - ra + 540) % 360) - 180) * 4;
  const cosH = (sn(-0.833) - sn(lat) * sn(dec)) / (cs(lat) * cs(dec));
  const H = Math.acos(Math.max(-1, Math.min(1, cosH))) / D2R;
  const solarNoonUtc = utcDateMidnightMs + (720 - 4 * lon - eot) * 6e4;
  return {
    rise: solarNoonUtc - H * 4 * 6e4,
    set: solarNoonUtc + H * 4 * 6e4,
  };
}

export function computeUpagrahaTimes(utcMs: number, lat: number, lon: number, offsetMin: number) {
  const localMs = utcMs + offsetMin * 6e4;
  const localDate = new Date(localMs);
  const utcDayMidnight = Date.UTC(
    localDate.getUTCFullYear(),
    localDate.getUTCMonth(),
    localDate.getUTCDate()
  );

  const today = computeSunriseSunset(utcDayMidnight, lat, lon);
  const prev = computeSunriseSunset(utcDayMidnight - 864e5, lat, lon);
  const next = computeSunriseSunset(utcDayMidnight + 864e5, lat, lon);

  let wd = localDate.getUTCDay();
  let start: number;
  let end: number;
  let night = false;

  if (utcMs < today.rise) {
    wd = (wd + 6) % 7;
    start = prev.set;
    end = today.rise;
    night = true;
  } else if (utcMs < today.set) {
    start = today.rise;
    end = today.set;
  } else {
    start = today.set;
    end = next.rise;
    night = true;
  }

  const partDur = (end - start) / 8;
  // Classical Saturn segment index (0-indexed from sunrise/sunset)
  const saturnPartIdx = night ? (2 - wd + 7) % 7 : 6 - wd;
  return {
    wd,
    rise: today.rise,
    set: today.set,
    nextRise: next.rise,
    gk: start + saturnPartIdx * partDur,
    md: start + (saturnPartIdx + 0.5) * partDur,
    night,
  };
}

export function getVargaSign(n: number, lon: number): number {
  const sg = Math.floor(lon / 30);
  const dg = lon % 30;
  const odd = sg % 2 === 0;
  const el = sg % 4;
  const mo = sg % 3;

  switch (n) {
    case 1: return sg;
    case 2: return odd ? (dg < 15 ? 4 : 3) : (dg < 15 ? 3 : 4);
    case 3: return (sg + 4 * Math.floor(dg / 10)) % 12;
    case 4: return (sg + 3 * Math.floor(dg / 7.5)) % 12;
    case 7: return ((odd ? sg : sg + 6) + Math.floor((dg * 7) / 30)) % 12;
    case 9: return Math.floor((lon * 9) / 30) % 12;
    case 10: return ((odd ? sg : sg + 8) + Math.floor(dg / 3)) % 12;
    case 12: return (sg + Math.floor(dg / 2.5)) % 12;
    case 16: return ([0, 4, 8][mo] + Math.floor((dg * 16) / 30)) % 12;
    case 20: return ([0, 8, 4][mo] + Math.floor((dg * 20) / 30)) % 12;
    case 24: return ((odd ? 4 : 3) + Math.floor((dg * 24) / 30)) % 12;
    case 27: return ([0, 3, 6, 9][el] + Math.floor((dg * 27) / 30)) % 12;
    case 40: return ((odd ? 0 : 6) + Math.floor((dg * 40) / 30)) % 12;
    case 45: return ([0, 4, 8][mo] + Math.floor((dg * 45) / 30)) % 12;
    case 60: return (sg + Math.floor(dg * 2)) % 12;
    default: return sg;
  }
}

export function nextIngress(k: PlanetKey, fromMs: number): { sg: number; at: number } | null {
  const D = 864e5;
  const startSign = Math.floor(siderealAt(k, fromMs) / 30);
  for (let t = fromMs + 2 * D; t < fromMs + 1600 * D; t += 2 * D) {
    if (Math.floor(siderealAt(k, t) / 30) !== startSign) {
      let lo = t - 2 * D;
      let hi = t;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        if (Math.floor(siderealAt(k, mid) / 30) === startSign) lo = mid;
        else hi = mid;
      }
      return { sg: Math.floor(siderealAt(k, hi) / 30), at: hi };
    }
  }
  return null;
}

export type DashaPeriod = [PlanetKey, number, number];
const MS_YEAR = 365.25 * 864e5;

export function buildAntardashas(lord: PlanetKey, startMs: number): DashaPeriod[] {
  let t = startMs;
  const startIdx = DL.indexOf(lord);
  return Array.from({ length: 9 }, (_, j) => {
    const a = DL[(startIdx + j) % 9];
    const dur = ((DY[lord] * DY[a]) / 120) * MS_YEAR;
    const item: DashaPeriod = [a, t, t + dur];
    t += dur;
    return item;
  });
}

export function buildPratyantardashas(mahaLord: PlanetKey, antarLord: PlanetKey, startMs: number): DashaPeriod[] {
  let t = startMs;
  const startIdx = DL.indexOf(antarLord);
  const antarDurYears = (DY[mahaLord] * DY[antarLord]) / 120;
  return Array.from({ length: 9 }, (_, j) => {
    const p = DL[(startIdx + j) % 9];
    const dur = ((antarDurYears * DY[p]) / 120) * MS_YEAR;
    const item: DashaPeriod = [p, t, t + dur];
    t += dur;
    return item;
  });
}

export function getNakshatraInfo(lon: number) {
  const norm = rv(lon);
  const index = Math.floor(norm / (40 / 3));
  const pada = Math.floor((norm % (40 / 3)) / (10 / 3)) + 1;
  return { index, pada, name: NK[index] };
}

export function formatDeg(lon: number) {
  const within = rv(lon) % 30;
  const d = Math.floor(within);
  const m = Math.floor((within - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}′`;
}

export function formatDateShort(ms: number, tz = 'Asia/Kolkata') {
  try {
    return new Date(ms).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: tz,
    });
  } catch {
    return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}

export function formatTimeLocal(ms: number, tz = 'Asia/Kolkata') {
  try {
    return new Date(ms).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: tz,
    });
  } catch {
    return new Date(ms).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
}

export function planetState(
  k: PlanetKey,
  sid: Record<PlanetKey | 'As', number>,
  retro: Partial<Record<PlanetKey, boolean>>
): Array<'Ex' | 'Db' | 'Own' | 'R' | 'Cb'> {
  const states: Array<'Ex' | 'Db' | 'Own' | 'R' | 'Cb'> = [];
  const sign = Math.floor(sid[k] / 30);
  if (k in EX) {
    const sk = k as SevenPlanetKey;
    if (sign === EX[sk]) states.push('Ex');
    else if (sign === (EX[sk] + 6) % 12) states.push('Db');
    else if (OW[sk].includes(sign)) states.push('Own');
    const cbLimit = CB[sk];
    if (cbLimit) {
      let diff = Math.abs(sid[k] - sid.Su);
      diff = Math.min(diff, 360 - diff);
      const effectiveLimit = (sk === 'Me' || sk === 'Ve') && retro[sk] ? cbLimit - 2 : cbLimit;
      if (diff < effectiveLimit) states.push('Cb');
    }
  }
  if (retro[k] && k !== 'Ra' && k !== 'Ke') states.push('R');
  return states;
}

export function planetStrengthScore(
  k: PlanetKey,
  sid: Record<PlanetKey | 'As', number>,
  retro: Partial<Record<PlanetKey, boolean>>,
  ascSign: number
): number {
  let score = 58;
  const st = planetState(k, sid, retro);
  const h = ((Math.floor(sid[k] / 30) - ascSign + 12) % 12) + 1;
  if (st.includes('Ex')) score += 28;
  if (st.includes('Own')) score += 18;
  if (st.includes('Db')) score -= 24;
  if (st.includes('Cb')) score -= 14;
  if (st.includes('R')) score += 5; // Chesta Bala boost
  if ([1, 4, 7, 10].includes(h)) score += 10;
  else if ([5, 9].includes(h)) score += 8;
  else if ([3, 11].includes(h)) score += 4;
  else if ([6, 8, 12].includes(h)) score -= 10;
  // Rahu/Ketu classic dignity approximation
  if (k === 'Ra' && [1, 2, 5, 10].includes(Math.floor(sid[k] / 30))) score += 12;
  if (k === 'Ke' && [7, 8, 11].includes(Math.floor(sid[k] / 30))) score += 12;
  return Math.max(18, Math.min(96, Math.round(score)));
}

/* ===== Geocoding ===== */
export interface ResolvedPlace {
  lat: number;
  lon: number;
  tz: string;
  label: string;
  approx?: boolean;
}

async function fetchWithTimeout(url: string, ms = 6500) {
  const ctrl = new AbortController();
  const id = window.setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    return await res.json();
  } finally {
    window.clearTimeout(id);
  }
}

export async function resolvePlace(query: string): Promise<ResolvedPlace | null> {
  const clean = query.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const parts = clean.split(',').map((s) => s.trim()).filter(Boolean);
  const city = parts[0] || clean;

  const localMatch =
    CITIES.find((c) => `${c.n}, ${c.s}`.toLowerCase() === clean) ||
    CITIES.find((c) => c.n.toLowerCase() === city) ||
    CITIES.find((c) => c.n.toLowerCase().startsWith(city));

  if (localMatch) {
    return { lat: localMatch.lat, lon: localMatch.lon, tz: localMatch.tz, label: `${localMatch.n}, ${localMatch.s}` };
  }

  try {
    const j = await fetchWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=${encodeURIComponent(city)}`
    );
    const list: Array<{ name: string; admin1?: string; admin2?: string; country?: string; country_code?: string; latitude: number; longitude: number; timezone?: string }> = j.results || [];
    const pick =
      list.find((x) => parts.slice(1).every((t) => `${x.admin1 || ''} ${x.admin2 || ''} ${x.country || ''} ${x.country_code || ''}`.toLowerCase().includes(t))) ||
      list[0];
    if (pick && pick.timezone) {
      return {
        lat: pick.latitude,
        lon: pick.longitude,
        tz: pick.timezone,
        label: [pick.name, pick.admin1, pick.country].filter(Boolean).join(', '),
      };
    }
  } catch {
    // Fallback below
  }

  return null;
}

export function localToUtcMs(dateStr: string, timeStr: string, tz: string): number {
  const [Y, M, D] = dateStr.split('-').map(Number);
  const [h, m] = timeStr.split(':').map(Number);
  const loc = Date.UTC(Y, M - 1, D, h, m);
  const off1 = getTimezoneOffsetMinutes(tz, loc);
  return loc - getTimezoneOffsetMinutes(tz, loc - off1 * 6e4) * 6e4;
}

/* ===== Live Panchang + Rahu Kaal + Choghadiya ===== */
export interface ChoghadiyaSlot {
  name: string;
  quality: 'Best' | 'Good' | 'Neutral' | 'Avoid';
  ruler: string;
  start: number;
  end: number;
  isCurrent: boolean;
}

const CHOG_DAY_SEQ = [
  ['Udveg', 'Neutral', 'Sun'],
  ['Char', 'Good', 'Venus'],
  ['Labh', 'Best', 'Mercury'],
  ['Amrit', 'Best', 'Moon'],
  ['Kaal', 'Avoid', 'Saturn'],
  ['Shubh', 'Good', 'Jupiter'],
  ['Rog', 'Avoid', 'Mars'],
] as const;

const CHOG_NIGHT_SEQ = [
  ['Shubh', 'Good', 'Jupiter'],
  ['Amrit', 'Best', 'Moon'],
  ['Char', 'Good', 'Venus'],
  ['Rog', 'Avoid', 'Mars'],
  ['Kaal', 'Avoid', 'Saturn'],
  ['Labh', 'Best', 'Mercury'],
  ['Udveg', 'Neutral', 'Sun'],
] as const;

// Day-start index in sequence for Sun..Sat
const CHOG_DAY_START = [0, 3, 6, 2, 5, 1, 4];
const CHOG_NIGHT_START = [0, 2, 4, 6, 1, 3, 5];

// 1-based eighth-part of day (0..7)
const RAHU_KAAL_PART = [7, 1, 6, 4, 5, 3, 2];
const YAMAGANDA_PART = [4, 3, 2, 1, 0, 6, 5];
const GULIKA_KAAL_PART = [6, 5, 4, 3, 2, 1, 0];

export function computeLivePanchang(nowMs: number, lat: number, lon: number, tz: string) {
  const off = getTimezoneOffsetMinutes(tz, nowMs);
  const up = computeUpagrahaTimes(nowMs, lat, lon, off);
  const mo = siderealAt('Mo', nowMs);
  const su = siderealAt('Su', nowMs);
  const ju = siderealAt('Ju', nowMs);
  const sa = siderealAt('Sa', nowMs);

  const diff = rv(mo - su);
  const ti = Math.floor(diff / 12);
  const kr = Math.floor(diff / 6);
  const yogaIdx = Math.floor(rv(su + mo) / (40 / 3));
  const nkInfo = getNakshatraInfo(mo);

  const tithi = `${ti < 15 ? 'Shukla' : 'Krishna'} ${ti === 29 ? 'Amavasya' : TN[ti % 15]}`;
  const karana =
    kr === 0
      ? 'Kimstughna'
      : kr >= 57
        ? ['Shakuni', 'Chatushpada', 'Naga'][kr - 57]
        : ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'][(kr - 1) % 7];

  const dayLen = up.set - up.rise;
  const nightLen = up.nextRise - up.set;
  const part = dayLen / 8;
  const wd = new Date(nowMs + off * 6e4).getUTCDay();

  const rahuStart = up.rise + RAHU_KAAL_PART[wd] * part;
  const yamaStart = up.rise + YAMAGANDA_PART[wd] * part;
  const gulikaStart = up.rise + GULIKA_KAAL_PART[wd] * part;
  const abhijitStart = (up.rise + up.set) / 2 - dayLen / 30;
  const abhijitEnd = (up.rise + up.set) / 2 + dayLen / 30;

  const daySlots: ChoghadiyaSlot[] = Array.from({ length: 8 }, (_, i) => {
    const [name, quality, ruler] = CHOG_DAY_SEQ[(CHOG_DAY_START[wd] + i) % 7];
    const start = up.rise + i * part;
    const end = start + part;
    return { name, quality, ruler, start, end, isCurrent: nowMs >= start && nowMs < end };
  });

  const nPart = nightLen / 8;
  const nightSlots: ChoghadiyaSlot[] = Array.from({ length: 8 }, (_, i) => {
    const [name, quality, ruler] = CHOG_NIGHT_SEQ[(CHOG_NIGHT_START[wd] + i) % 7];
    const start = up.set + i * nPart;
    const end = start + nPart;
    return { name, quality, ruler, start, end, isCurrent: nowMs >= start && nowMs < end };
  });

  return {
    weekday: WD[wd],
    ruler: DR[wd],
    tithi,
    paksha: ti < 15 ? 'Waxing (Shukla)' : 'Waning (Krishna)',
    nakshatra: nkInfo,
    yoga: YN[yogaIdx],
    karana,
    moonSign: Math.floor(mo / 30),
    sunSign: Math.floor(su / 30),
    jupiterSign: Math.floor(ju / 30),
    saturnSign: Math.floor(sa / 30),
    sunrise: up.rise,
    sunset: up.set,
    rahuKaal: [rahuStart, rahuStart + part] as const,
    yamaganda: [yamaStart, yamaStart + part] as const,
    gulikaKaal: [gulikaStart, gulikaStart + part] as const,
    abhijit: [abhijitStart, abhijitEnd] as const,
    dayChoghadiya: daySlots,
    nightChoghadiya: nightSlots,
    isDaytime: nowMs >= up.rise && nowMs < up.set,
    moonDeg: mo,
    sunDeg: su,
  };
}

/* ===== Ashta-Koota 36-Guna Kundli Milan Engine ===== */
export interface KootaItem {
  name: string;
  max: number;
  score: number;
  meaning: string;
  note: string;
}

export interface MilanResult {
  total: number;
  max: number;
  verdict: string;
  summary: string;
  kootas: KootaItem[];
  mangalA: boolean;
  mangalB: boolean;
  mangalNote: string;
  signA: number;
  signB: number;
  nkA: string;
  nkB: string;
  nadiDosha: boolean;
  bhakootDosha: boolean;
}

// Traditional sign mappings (0 = Aries .. 11 = Pisces)
const VARNA_OF_SIGN = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3]; // 3=Brahmin,2=Kshatriya,1=Vaishya,0=Shudra
const VASHYA_OF_SIGN = [0, 0, 1, 2, 3, 1, 1, 4, 0, 2, 1, 2]; // 0=Chatushpada,1=Manava,2=Jalachara,3=Vanachara,4=Keeta
const VASHYA_MATRIX = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 1, 0, 1],
  [1, 1, 2, 1, 1],
  [0.5, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// 27 Nakshatras properties
const YONI_INDEX = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
const YONI_ENEMY_PAIRS = new Set(['0-8', '1-13', '2-11', '3-12', '4-10', '5-6', '7-9']);
const GANA_NK = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]; // 0=Deva,1=Manushya,2=Rakshasa
const NADI_NK = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2]; // 0=Adi,1=Madhya,2=Antya

const PLANET_FRIENDSHIP: Record<SevenPlanetKey, { f: SevenPlanetKey[]; n: SevenPlanetKey[]; e: SevenPlanetKey[] }> = {
  Su: { f: ['Mo', 'Ma', 'Ju'], n: ['Me'], e: ['Ve', 'Sa'] },
  Mo: { f: ['Su', 'Me'], n: ['Ma', 'Ju', 'Ve', 'Sa'], e: [] },
  Ma: { f: ['Su', 'Mo', 'Ju'], n: ['Ve', 'Sa'], e: ['Me'] },
  Me: { f: ['Su', 'Ve'], n: ['Ma', 'Ju', 'Sa'], e: ['Mo'] },
  Ju: { f: ['Su', 'Mo', 'Ma'], n: ['Sa'], e: ['Me', 'Ve'] },
  Ve: { f: ['Me', 'Sa'], n: ['Ma', 'Ju'], e: ['Su', 'Mo'] },
  Sa: { f: ['Me', 'Ve'], n: ['Ju'], e: ['Su', 'Mo', 'Ma'] },
};

function friendshipScore(a: SevenPlanetKey, b: SevenPlanetKey): number {
  if (a === b) return 5;
  const rel = (p: SevenPlanetKey, q: SevenPlanetKey) =>
    PLANET_FRIENDSHIP[p].f.includes(q) ? 2 : PLANET_FRIENDSHIP[p].n.includes(q) ? 1 : 0;
  const sum = rel(a, b) + rel(b, a);
  if (sum === 4) return 5;
  if (sum === 3) return 4;
  if (sum === 2) return 3;
  if (sum === 1) return 1;
  return 0;
}

export function computeKundliMilan(chartA: ChartCalculation, chartB: ChartCalculation): MilanResult {
  const moonA = chartA.sid.Mo;
  const moonB = chartB.sid.Mo;
  const signA = Math.floor(moonA / 30);
  const signB = Math.floor(moonB / 30);
  const nkA = getNakshatraInfo(moonA);
  const nkB = getNakshatraInfo(moonB);

  // 1. Varna (1)
  const varnaScore = VARNA_OF_SIGN[signB] >= VARNA_OF_SIGN[signA] ? 1 : 0;

  // 2. Vashya (2)
  const vashyaScore = VASHYA_MATRIX[VASHYA_OF_SIGN[signA]][VASHYA_OF_SIGN[signB]];

  // 3. Tara (3)
  const t1 = ((nkB.index - nkA.index + 27) % 27) % 9;
  const t2 = ((nkA.index - nkB.index + 27) % 27) % 9;
  const goodT = (t: number) => ![2, 4, 6].includes(t);
  const taraScore = goodT(t1) && goodT(t2) ? 3 : goodT(t1) || goodT(t2) ? 1.5 : 0;

  // 4. Yoni (4)
  const yA = YONI_INDEX[nkA.index];
  const yB = YONI_INDEX[nkB.index];
  const yKey = [Math.min(yA, yB), Math.max(yA, yB)].join('-');
  const yoniScore = yA === yB ? 4 : YONI_ENEMY_PAIRS.has(yKey) ? 0 : Math.abs(yA - yB) <= 3 ? 3 : 2;

  // 5. Graha Maitri (5)
  const lordA = SGL[signA];
  const lordB = SGL[signB];
  const maitriScore = friendshipScore(lordA, lordB);

  // 6. Gana (6)
  const gA = GANA_NK[nkA.index];
  const gB = GANA_NK[nkB.index];
  const ganaScore = gA === gB ? 6 : (gA === 0 && gB === 1) || (gA === 1 && gB === 0) ? 5 : (gA === 2 && gB === 0) || (gA === 0 && gB === 2) ? 1 : 0;

  // 7. Bhakoot (7)
  const distAB = ((signB - signA + 12) % 12) + 1;
  const badBhakoot = [2, 12, 6, 8, 5, 9].includes(distAB);
  const bhakootScore = badBhakoot && lordA !== lordB ? 0 : 7;
  const bhakootDosha = badBhakoot && lordA !== lordB;

  // 8. Nadi (8)
  const nadiSame = NADI_NK[nkA.index] === NADI_NK[nkB.index];
  const nadiCancelled = nadiSame && (signA === signB ? nkA.index !== nkB.index : false);
  const nadiScore = !nadiSame || nadiCancelled ? 8 : 0;
  const nadiDosha = nadiSame && !nadiCancelled;

  const kootas: KootaItem[] = [
    { name: 'Varna', max: 1, score: varnaScore, meaning: 'Work ethic & spiritual outlook', note: varnaScore === 1 ? 'Aligned values' : 'Needs mutual respect of pace' },
    { name: 'Vashya', max: 2, score: vashyaScore, meaning: 'Mutual pull & cooperation', note: vashyaScore >= 1.5 ? 'Strong natural harmony' : 'Complementary temperaments' },
    { name: 'Tara', max: 3, score: taraScore, meaning: 'Luck, health & timing sync', note: taraScore === 3 ? 'Supportive combined fortune' : taraScore === 1.5 ? 'Balanced, moderate support' : 'Needs conscious care' },
    { name: 'Yoni', max: 4, score: yoniScore, meaning: 'Physical & emotional intimacy', note: yoniScore >= 3 ? 'Natural instinctual comfort' : yoniScore === 2 ? 'Average rapport' : 'Requires patience & empathy' },
    { name: 'Graha Maitri', max: 5, score: maitriScore, meaning: 'Mental friendship of Moon lords', note: maitriScore >= 4 ? 'Deep psychological bond' : maitriScore >= 3 ? 'Workable understanding' : 'Different emotional styles' },
    { name: 'Gana', max: 6, score: ganaScore, meaning: 'Core temperament & reactions', note: ganaScore >= 5 ? 'Easy emotional rhythm' : 'Different conflict styles' },
    { name: 'Bhakoot', max: 7, score: bhakootScore, meaning: 'Family prosperity & growth', note: bhakootDosha ? `${distAB}th sign axis — check D9 cancellation` : 'Smooth mutual growth' },
    { name: 'Nadi', max: 8, score: nadiScore, meaning: 'Vital energy & genetic harmony', note: nadiDosha ? 'Same Nadi indicated — review full chart' : nadiCancelled ? 'Nadi exception active' : 'Clear vitality balance' },
  ];

  const total = kootas.reduce((acc, k) => acc + k.score, 0);

  const ascA = Math.floor(chartA.sid.As / 30);
  const ascB = Math.floor(chartB.sid.As / 30);
  const marsHouseA = ((Math.floor(chartA.sid.Ma / 30) - ascA + 12) % 12) + 1;
  const marsHouseB = ((Math.floor(chartB.sid.Ma / 30) - ascB + 12) % 12) + 1;
  const mangalA = [1, 2, 4, 7, 8, 12].includes(marsHouseA);
  const mangalB = [1, 2, 4, 7, 8, 12].includes(marsHouseB);

  const mangalNote =
    mangalA && mangalB
      ? 'Both charts carry Mars in a Manglik house — classically balanced by mutual cancellation.'
      : !mangalA && !mangalB
        ? 'Neither chart flags primary Mangal Dosha from Lagna.'
        : `One chart shows Mars in house ${mangalA ? marsHouseA : marsHouseB}. Check Jupiter aspects and D9 Navamsha before deciding.`;

  const verdict =
    total >= 28 ? 'Highly Auspicious Match' :
    total >= 22 ? 'Strong & Compatible' :
    total >= 18 ? 'Workable with Understanding' :
    'Requires Deep D9 Chart Review';

  const summary =
    total >= 24
      ? 'This Ashta-Koota alignment shows encouraging natural comfort. A personal consultation confirms the D9 Navamsha, running Dashas, and longevity indicators.'
      : 'Guna scores alone never decide a marriage. Bhakoot, Nadi, and Gana must always be cross-checked with the Navamsha (D9), 7th house lord, and active Dasha timelines.';

  return {
    total,
    max: 36,
    verdict,
    summary,
    kootas,
    mangalA,
    mangalB,
    mangalNote,
    signA,
    signB,
    nkA: nkA.name,
    nkB: nkB.name,
    nadiDosha,
    bhakootDosha,
  };
}

/* ===== Vedic Numerology & Lo Shu Grid ===== */
const reduceSingle = (n: number): number => {
  let x = Math.abs(Math.floor(n));
  while (x > 9) {
    x = String(x).split('').reduce((a, b) => a + Number(b), 0);
  }
  return x || 9;
};

export interface NumerologyResult {
  mulank: number; // Birth / Psychic number (day of birth)
  bhagyank: number; // Life path / Destiny number (full DOB)
  kua: number;
  counts: Record<number, number>;
  present: number[];
  missing: number[];
  planes: Array<{ name: string; nums: [number, number, number]; complete: boolean; meaning: string }>;
  friendlyNumbers: number[];
  cautionNumbers: number[];
}

export function computeNumerology(dateStr: string): NumerologyResult | null {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const [year, month, day] = parts;
  const mulank = reduceSingle(day);
  const digits = `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`
    .split('')
    .map(Number);
  const bhagyank = reduceSingle(digits.reduce((a, b) => a + b, 0));

  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  digits.forEach((d) => {
    if (d >= 1 && d <= 9) counts[d] += 1;
  });
  // Standard Lo Shu includes Mulank (if day >= 10) and Bhagyank
  if (day >= 10) counts[mulank] += 1;
  counts[bhagyank] += 1;

  const yearSum = reduceSingle(String(year).split('').reduce((a, b) => a + Number(b), 0));
  const kua = reduceSingle(11 - yearSum);

  const present = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] > 0);
  const missing = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === 0);

  const planes: NumerologyResult['planes'] = [
    { name: 'Mental Plane (4-9-2)', nums: [4, 9, 2], complete: counts[4] > 0 && counts[9] > 0 && counts[2] > 0, meaning: 'Sharp memory, strategy & analytical recall' },
    { name: 'Emotional Plane (3-5-7)', nums: [3, 5, 7], complete: counts[3] > 0 && counts[5] > 0 && counts[7] > 0, meaning: 'Intuition, warmth & balanced empathy' },
    { name: 'Practical Plane (8-1-6)', nums: [8, 1, 6], complete: counts[8] > 0 && counts[1] > 0 && counts[6] > 0, meaning: 'Execution, material stability & worldly craft' },
    { name: 'Golden Success (4-5-6)', nums: [4, 5, 6], complete: counts[4] > 0 && counts[5] > 0 && counts[6] > 0, meaning: 'Consistent growth, wealth & leadership' },
  ];

  const FRIENDS: Record<number, number[]> = {
    1: [1, 2, 3, 5, 9], 2: [1, 2, 3, 5], 3: [1, 2, 3, 5, 9], 4: [1, 5, 6, 7, 8],
    5: [1, 2, 3, 5, 6], 6: [4, 5, 6, 7, 8], 7: [1, 4, 5, 6], 8: [4, 5, 6, 7, 8], 9: [1, 2, 3, 5, 9],
  };
  const CAUTION: Record<number, number[]> = {
    1: [8], 2: [4, 8, 9], 3: [6], 4: [2, 9], 5: [], 6: [3], 7: [2], 8: [1, 2, 9], 9: [2, 4, 8],
  };

  return {
    mulank,
    bhagyank,
    kua,
    counts,
    present,
    missing,
    planes,
    friendlyNumbers: FRIENDS[mulank],
    cautionNumbers: CAUTION[mulank],
  };
}

/* ===== Instant Prashna (Horary Oracle) ===== */
export interface PrashnaResult {
  verdict: 'Favourable Timing' | 'Steady — Needs Patience' | 'Delayed / Re-check Later';
  confidence: number;
  ascSign: number;
  moonSign: number;
  moonHouse: number;
  lordHouse: number;
  summary: string;
  guidance: string;
  sacredNumber: number;
  nakshatra: string;
}

export function computePrashna(sacredNumber: number, lat = 28.61, lon = 77.21): PrashnaResult {
  const now = Date.now();
  const chart = calcChart(now, lat, lon);
  // Shift ascendant using sacred number (1..108) blended with live horary sky
  const numSign = Math.floor(((sacredNumber - 1) % 108) / 9);
  const liveAsc = Math.floor(chart.sid.As / 30);
  const blendedAsc = (liveAsc + numSign) % 12;
  const moonSign = Math.floor(chart.sid.Mo / 30);
  const moonHouse = ((moonSign - blendedAsc + 12) % 12) + 1;
  const ascLord = SGL[blendedAsc];
  const lordHouse = ((Math.floor(chart.sid[ascLord] / 30) - blendedAsc + 12) % 12) + 1;
  const nk = getNakshatraInfo(chart.sid.Mo);

  const goodHouses = [1, 2, 3, 5, 7, 9, 10, 11];
  let score = 52;
  if (goodHouses.includes(moonHouse)) score += 20;
  else if ([6, 8, 12].includes(moonHouse)) score -= 18;
  if (goodHouses.includes(lordHouse)) score += 16;
  else score -= 10;
  if ([1, 4, 7, 10].includes(((Math.floor(chart.sid.Ju / 30) - blendedAsc + 12) % 12) + 1)) {
    score += 10;
  }
  score = Math.max(24, Math.min(94, score));

  const verdict: PrashnaResult['verdict'] =
    score >= 70 ? 'Favourable Timing' : score >= 50 ? 'Steady — Needs Patience' : 'Delayed / Re-check Later';

  const summary =
    verdict === 'Favourable Timing'
      ? `Prashna Lagna activates ${SG[blendedAsc]} with the Moon in the ${moonHouse}th house (${nk.name}). Energy supports honest movement and asking directly.`
      : verdict === 'Steady — Needs Patience'
        ? `Prashna Lagna sits in ${SG[blendedAsc]} with the Moon in the ${moonHouse}th house. The outcome is not blocked, but depends on consistent follow-through.`
        : `With the Moon in the ${moonHouse}th house from Prashna Lagna (${SG[blendedAsc]}), rushing creates friction. Gather missing facts before locking your choice.`;

  const guidance =
    verdict === 'Favourable Timing'
      ? 'Act within the next supportive window while keeping your communication clear and transparent.'
      : verdict === 'Steady — Needs Patience'
        ? 'Focus on strengthening your own preparation; timing opens more cleanly after one key detail settles.'
        : 'Pause big irreversible commitments today. A full ₹299 Prashna consultation examines exact aspects, timing, and hidden obstacles.';

  return {
    verdict,
    confidence: score,
    ascSign: blendedAsc,
    moonSign,
    moonHouse,
    lordHouse,
    summary,
    guidance,
    sacredNumber,
    nakshatra: nk.name,
  };
}
