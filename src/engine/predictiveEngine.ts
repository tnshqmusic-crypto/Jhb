import {
  DL,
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
} from './astroData';
import {
  calcChart,
  ChartCalculation,
  DashaPeriod,
  getNakshatraInfo,
  getVargaSign,
  planetState,
  rv,
  siderealAt,
  tropicalLongitudes,
  getLahiriAyanamsa,
} from './astrology';

const MS_YEAR = 365.25 * 864e5;
const D2R = Math.PI / 180;

/* =========================================================================
 * 1. ASHTAKAVARGA (BAV + SARVASHTAKAVARGA — EXACT CLASSICAL 337 BINDUS)
 * ========================================================================= */
const BAV_TABLES: Record<SevenPlanetKey, Record<SevenPlanetKey | 'As', number[]>> = {
  // Sum = 48
  Su: {
    Su: [1, 2, 4, 7, 8, 9, 10, 11],
    Mo: [3, 6, 10, 11],
    Ma: [1, 2, 4, 7, 8, 9, 10, 11],
    Me: [3, 5, 6, 9, 10, 11, 12],
    Ju: [5, 6, 9, 11],
    Ve: [6, 7, 12],
    Sa: [1, 2, 4, 7, 8, 9, 10, 11],
    As: [3, 4, 6, 10, 11, 12],
  },
  // Sum = 49
  Mo: {
    Su: [3, 6, 7, 8, 10, 11],
    Mo: [1, 3, 6, 7, 10, 11],
    Ma: [2, 3, 5, 6, 9, 10, 11],
    Me: [1, 3, 4, 5, 7, 8, 10, 11],
    Ju: [1, 4, 7, 8, 10, 11, 12],
    Ve: [3, 4, 5, 7, 9, 10, 11],
    Sa: [3, 5, 6, 11],
    As: [3, 6, 10, 11],
  },
  // Sum = 39
  Ma: {
    Su: [3, 5, 6, 10, 11],
    Mo: [3, 6, 11],
    Ma: [1, 2, 4, 7, 8, 10, 11],
    Me: [3, 5, 6, 11],
    Ju: [6, 10, 11, 12],
    Ve: [6, 8, 11, 12],
    Sa: [1, 4, 7, 8, 9, 10, 11],
    As: [1, 3, 6, 10, 11],
  },
  // Sum = 54
  Me: {
    Su: [5, 6, 9, 11, 12],
    Mo: [2, 4, 6, 8, 10, 11],
    Ma: [1, 2, 4, 7, 8, 9, 10, 11],
    Me: [1, 3, 5, 6, 9, 10, 11, 12],
    Ju: [6, 8, 11, 12],
    Ve: [1, 2, 3, 4, 5, 8, 9, 11],
    Sa: [1, 2, 4, 7, 8, 9, 10, 11],
    As: [1, 2, 4, 6, 8, 10, 11],
  },
  // Sum = 56
  Ju: {
    Su: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Mo: [2, 5, 7, 9, 11],
    Ma: [1, 2, 4, 7, 8, 10, 11],
    Me: [1, 2, 4, 5, 6, 9, 10, 11],
    Ju: [1, 2, 3, 4, 7, 8, 10, 11],
    Ve: [2, 5, 6, 9, 10, 11],
    Sa: [3, 5, 6, 12],
    As: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  // Sum = 52
  Ve: {
    Su: [8, 11, 12],
    Mo: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Ma: [3, 5, 6, 9, 11, 12],
    Me: [3, 5, 6, 9, 11],
    Ju: [5, 8, 9, 10, 11],
    Ve: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Sa: [3, 4, 5, 8, 9, 10, 11],
    As: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  // Sum = 39
  Sa: {
    Su: [1, 2, 4, 7, 8, 10, 11],
    Mo: [3, 6, 11],
    Ma: [3, 5, 6, 10, 11, 12],
    Me: [6, 8, 9, 10, 11, 12],
    Ju: [5, 6, 11, 12],
    Ve: [6, 11, 12],
    Sa: [3, 5, 6, 11],
    As: [1, 3, 4, 6, 10, 11],
  },
};

export interface AshtakavargaResult {
  bavBySign: Record<SevenPlanetKey, number[]>; // index 0 = Aries .. 11 = Pisces
  bavByHouse: Record<SevenPlanetKey, number[]>; // index 0 = House 1 .. 11 = House 12
  savBySign: number[];
  savByHouse: number[];
  totalsByPlanet: Record<SevenPlanetKey, number>;
  grandTotal: number; // Always 337
  strongestHouses: number[]; // >= 30 bindus (1-based)
  cautionHouses: number[]; // <= 24 bindus (1-based)
}

export function computeAshtakavarga(sid: Record<PlanetKey | 'As', number>): AshtakavargaResult {
  const ascSign = Math.floor(rv(sid.As) / 30);
  const posSign: Record<SevenPlanetKey | 'As', number> = {
    Su: Math.floor(rv(sid.Su) / 30),
    Mo: Math.floor(rv(sid.Mo) / 30),
    Ma: Math.floor(rv(sid.Ma) / 30),
    Me: Math.floor(rv(sid.Me) / 30),
    Ju: Math.floor(rv(sid.Ju) / 30),
    Ve: Math.floor(rv(sid.Ve) / 30),
    Sa: Math.floor(rv(sid.Sa) / 30),
    As: ascSign,
  };

  const bavBySign = {} as Record<SevenPlanetKey, number[]>;
  const bavByHouse = {} as Record<SevenPlanetKey, number[]>;
  const totalsByPlanet = {} as Record<SevenPlanetKey, number>;
  const savBySign = Array(12).fill(0);

  for (const target of G7) {
    const arr = Array(12).fill(0);
    const rules = BAV_TABLES[target];
    (Object.keys(rules) as Array<SevenPlanetKey | 'As'>).forEach((ref) => {
      const refSign = posSign[ref];
      rules[ref].forEach((houseOffset) => {
        const sIdx = (refSign + houseOffset - 1) % 12;
        arr[sIdx] += 1;
      });
    });
    bavBySign[target] = arr;
    bavByHouse[target] = Array.from({ length: 12 }, (_, h) => arr[(ascSign + h) % 12]);
    totalsByPlanet[target] = arr.reduce((a, b) => a + b, 0);
    arr.forEach((v, i) => {
      savBySign[i] += v;
    });
  }

  const savByHouse = Array.from({ length: 12 }, (_, h) => savBySign[(ascSign + h) % 12]);
  const grandTotal = savBySign.reduce((a, b) => a + b, 0);
  const strongestHouses = savByHouse
    .map((v, i) => ({ v, h: i + 1 }))
    .filter((x) => x.v >= 30)
    .sort((a, b) => b.v - a.v)
    .map((x) => x.h);
  const cautionHouses = savByHouse
    .map((v, i) => ({ v, h: i + 1 }))
    .filter((x) => x.v <= 24)
    .sort((a, b) => a.v - b.v)
    .map((x) => x.h);

  return {
    bavBySign,
    bavByHouse,
    savBySign,
    savByHouse,
    totalsByPlanet,
    grandTotal,
    strongestHouses,
    cautionHouses,
  };
}

/* =========================================================================
 * 2. SHADBALA (6-FOLD CLASSICAL PLANETARY STRENGTH — BPHS)
 * ========================================================================= */
const EXALT_DEG: Record<SevenPlanetKey, number> = {
  Su: 10,    // Aries 10°
  Mo: 33,    // Taurus 3°
  Ma: 298,   // Capricorn 28°
  Me: 165,   // Virgo 15°
  Ju: 95,    // Cancer 5°
  Ve: 357,   // Pisces 27°
  Sa: 200,   // Libra 20°
};

const NAISARGIKA_BALA: Record<SevenPlanetKey, number> = {
  Su: 60.0,
  Mo: 51.43,
  Ve: 42.86,
  Ju: 34.29,
  Me: 25.71,
  Ma: 17.14,
  Sa: 8.57,
};

const SHADBALA_MIN_RUPAS: Record<SevenPlanetKey, number> = {
  Su: 6.5,
  Mo: 6.0,
  Ma: 5.0,
  Me: 7.0,
  Ju: 6.5,
  Ve: 5.5,
  Sa: 5.0,
};

const FRIENDS: Record<SevenPlanetKey, SevenPlanetKey[]> = {
  Su: ['Mo', 'Ma', 'Ju'],
  Mo: ['Su', 'Me'],
  Ma: ['Su', 'Mo', 'Ju'],
  Me: ['Su', 'Ve'],
  Ju: ['Su', 'Mo', 'Ma'],
  Ve: ['Me', 'Sa'],
  Sa: ['Me', 'Ve'],
};

const ENEMIES: Record<SevenPlanetKey, SevenPlanetKey[]> = {
  Su: ['Ve', 'Sa'],
  Mo: [],
  Ma: ['Me'],
  Me: ['Mo'],
  Ju: ['Me', 'Ve'],
  Ve: ['Su', 'Mo'],
  Sa: ['Su', 'Mo', 'Ma'],
};

const MEAN_SPEED: Record<SevenPlanetKey, number> = {
  Su: 0.9856,
  Mo: 13.1764,
  Ma: 0.524,
  Me: 1.3833,
  Ju: 0.0831,
  Ve: 1.2,
  Sa: 0.0334,
};

export interface ShadbalaRow {
  key: SevenPlanetKey;
  sthana: number;
  dig: number;
  kala: number;
  chesta: number;
  naisargika: number;
  drik: number;
  totalShashtiamshas: number;
  rupas: number;
  requiredRupas: number;
  ratioPct: number;
  ishta: number;
  kashta: number;
  grade: 'Dominant' | 'Strong' | 'Adequate' | 'Needs Support';
}

function angularDist(a: number, b: number): number {
  const diff = Math.abs(rv(a) - rv(b));
  return Math.min(diff, 360 - diff);
}

function saptavargajaScore(k: SevenPlanetKey, lon: number, allSid: Record<PlanetKey | 'As', number>): number {
  const vargas = [1, 2, 3, 7, 9, 12];
  let pts = 0;
  vargas.forEach((n) => {
    const s = getVargaSign(n, lon);
    const lord = SGL[s];
    if (s === EX[k] && n === 1) pts += 30;
    else if (OW[k].includes(s)) pts += 30;
    else if (lord === k) pts += 30;
    else {
      const natFriend = FRIENDS[k].includes(lord);
      const natEnemy = ENEMIES[k].includes(lord);
      const dist = ((Math.floor(rv(allSid[lord]) / 30) - Math.floor(rv(lon) / 30) + 12) % 12) + 1;
      const tempFriend = [2, 3, 4, 10, 11, 12].includes(dist);
      if (natFriend && tempFriend) pts += 22.5; // Adhimitra
      else if (natFriend || (!natEnemy && tempFriend)) pts += 15; // Mitra
      else if ((natFriend && !tempFriend) || (natEnemy && tempFriend)) pts += 7.5; // Sama
      else if (natEnemy && !tempFriend) pts += 1.875; // Adhishatru
      else pts += 3.75; // Shatru
    }
  });
  return pts;
}

export function computeShadbala(
  chart: ChartCalculation,
  utcMs: number,
  isDayBirth: boolean
): ShadbalaRow[] {
  const J = utcMs / 864e5 + 2440587.5;
  const d = J - 2451543.5;
  const tropNext = tropicalLongitudes(d + 0.5);
  const tropPrev = tropicalLongitudes(d - 0.5);
  const ay = getLahiriAyanamsa(J);

  const asc = rv(chart.sid.As);
  const ic = rv(asc + 270);
  const dsc = rv(asc + 180);
  const mc = rv(asc + 90);
  const sunLon = rv(chart.sid.Su);
  const moonLon = rv(chart.sid.Mo);
  const moonSunDiff = angularDist(moonLon, sunLon); // 0..180

  const rows: ShadbalaRow[] = G7.map((k) => {
    const lon = rv(chart.sid[k]);
    const sign = Math.floor(lon / 30);
    const deg = lon % 30;
    const h = ((sign - Math.floor(asc / 30) + 12) % 12) + 1;

    // 1. Sthana Bala
    const debil = rv(EXALT_DEG[k] + 180);
    const uchcha = (angularDist(lon, debil) / 180) * 60;
    const sapta = saptavargajaScore(k, lon, chart.sid);
    const isEvenSign = sign % 2 === 1;
    const ojha = (k === 'Mo' || k === 'Ve' ? isEvenSign : !isEvenSign) ? 15 : 0;
    const kendra = [1, 4, 7, 10].includes(h) ? 60 : [2, 5, 8, 11].includes(h) ? 30 : 15;
    const dec = Math.floor(deg / 10);
    const drekkana =
      (['Su', 'Ma', 'Ju'].includes(k) && dec === 0) ||
      (['Mo', 'Ve'].includes(k) && dec === 1) ||
      (['Me', 'Sa'].includes(k) && dec === 2)
        ? 15
        : 0;
    const sthana = uchcha + sapta + ojha + kendra + drekkana;

    // 2. Dig Bala (Directional Strength 0..60)
    const digPeak =
      k === 'Su' || k === 'Ma'
        ? mc
        : k === 'Mo' || k === 'Ve'
          ? ic
          : k === 'Sa'
            ? dsc
            : asc;
    const digPowerless = rv(digPeak + 180);
    const dig = (angularDist(lon, digPowerless) / 180) * 60;

    // 3. Kala Bala (Temporal Strength)
    const natonnata = k === 'Me' ? 60 : isDayBirth ? (['Su', 'Ju', 'Ve'].includes(k) ? 60 : 15) : ['Mo', 'Ma', 'Sa'].includes(k) ? 60 : 15;
    const isBenefic = ['Ju', 'Ve', 'Me'].includes(k) || (k === 'Mo' && moonSunDiff >= 60);
    const paksha = isBenefic ? (moonSunDiff / 180) * 60 : ((180 - moonSunDiff) / 180) * 60;
    const hora = 30;
    const ayanaBase = (Math.abs(Math.sin((rv(lon + ay) * D2R))) * 45) + 15;
    const kala = natonnata + paksha + hora + ayanaBase;

    // 4. Chesta Bala (Motional Strength 0..60)
    let chesta: number;
    if (k === 'Su') chesta = ayanaBase;
    else if (k === 'Mo') chesta = (moonSunDiff / 180) * 60;
    else {
      const speed = ((tropNext[k] - tropPrev[k] + 540) % 360) - 180;
      if (speed < 0) chesta = 55; // Retrograde (Vakra) near max
      else if (Math.abs(speed) < MEAN_SPEED[k] * 0.25) chesta = 45; // Stationary/slow
      else chesta = Math.max(12, Math.min(50, 30 - (speed / MEAN_SPEED[k] - 1) * 14));
    }

    // 5. Naisargika Bala
    const naisargika = NAISARGIKA_BALA[k];

    // 6. Drik Bala (Aspectual Strength from all other 6 classical planets)
    let drikNet = 0;
    G7.forEach((other) => {
      if (other === k) return;
      const dist = rv(lon - chart.sid[other]);
      let aspectVal = 0;
      if (dist >= 30 && dist <= 300) {
        if (dist >= 165 && dist <= 195) aspectVal = 60;
        else if (other === 'Ma' && ((dist >= 80 && dist <= 105) || (dist >= 200 && dist <= 225))) aspectVal = 60;
        else if (other === 'Ju' && ((dist >= 110 && dist <= 135) || (dist >= 230 && dist <= 255))) aspectVal = 60;
        else if (other === 'Sa' && ((dist >= 50 && dist <= 75) || (dist >= 260 && dist <= 285))) aspectVal = 60;
        else if (dist >= 110 && dist <= 130) aspectVal = 30;
        else if (dist >= 80 && dist <= 100) aspectVal = 45;
      }
      if (aspectVal > 0) {
        const benefic = ['Ju', 'Ve', 'Me'].includes(other) || (other === 'Mo' && moonSunDiff >= 72);
        drikNet += benefic ? aspectVal * 0.25 : -aspectVal * 0.25;
      }
    });
    const drik = Math.max(-30, Math.min(35, drikNet));

    const total = Math.max(120, sthana + dig + kala + chesta + naisargika + drik);
    const rupas = total / 60;
    const req = SHADBALA_MIN_RUPAS[k];
    const ratioPct = Math.round((rupas / req) * 100);
    const ishta = Math.sqrt(Math.max(0, uchcha) * Math.max(0, chesta));
    const kashta = Math.sqrt(Math.max(0, 60 - uchcha) * Math.max(0, 60 - chesta));

    const grade: ShadbalaRow['grade'] =
      ratioPct >= 135 ? 'Dominant' : ratioPct >= 105 ? 'Strong' : ratioPct >= 88 ? 'Adequate' : 'Needs Support';

    return {
      key: k,
      sthana: Math.round(sthana),
      dig: Math.round(dig),
      kala: Math.round(kala),
      chesta: Math.round(chesta),
      naisargika: Math.round(naisargika * 10) / 10,
      drik: Math.round(drik),
      totalShashtiamshas: Math.round(total),
      rupas: Number(rupas.toFixed(2)),
      requiredRupas: req,
      ratioPct,
      ishta: Number(ishta.toFixed(1)),
      kashta: Number(kashta.toFixed(1)),
      grade,
    };
  });

  return rows.sort((a, b) => b.ratioPct - a.ratioPct);
}

/* =========================================================================
 * 3. BHAVA CHALIT VS LAGNA SHIFT DETECTOR
 * ========================================================================= */
export interface BhavaShiftRow {
  key: PlanetKey;
  lon: number;
  rashiHouse: number;
  bhavaHouse: number;
  shifted: boolean;
  shiftDir: 'previous' | 'next' | 'same';
  degFromCusp: number;
}

export function computeBhavaChalit(sid: Record<PlanetKey | 'As', number>): BhavaShiftRow[] {
  const asc = rv(sid.As);
  const ascSign = Math.floor(asc / 30);

  return G9.map((k) => {
    const lon = rv(sid[k]);
    const rashiHouse = ((Math.floor(lon / 30) - ascSign + 12) % 12) + 1;
    // Equal Bhava Chalit (Lagna degree as midpoint of House 1, boundaries at +/- 15°)
    const rel = rv(lon - (asc - 15));
    const bhavaHouse = Math.floor(rel / 30) + 1;
    const cuspMid = rv(asc + (bhavaHouse - 1) * 30);
    let degFromCusp = rv(lon - cuspMid);
    if (degFromCusp > 180) degFromCusp -= 360;

    const shifted = bhavaHouse !== rashiHouse;
    const diff = (bhavaHouse - rashiHouse + 12) % 12;
    const shiftDir: BhavaShiftRow['shiftDir'] = !shifted ? 'same' : diff === 1 ? 'next' : 'previous';

    return {
      key: k,
      lon,
      rashiHouse,
      bhavaHouse,
      shifted,
      shiftDir,
      degFromCusp: Number(degFromCusp.toFixed(1)),
    };
  });
}

/* =========================================================================
 * 4. KP (KRISHNAMURTI PADDHATI) SIGN LORD, STAR LORD & SUB LORD
 * ========================================================================= */
export interface KpRow {
  key: PlanetKey | 'As';
  lon: number;
  sign: string;
  signLord: SevenPlanetKey;
  nakshatra: string;
  starLord: PlanetKey;
  subLord: PlanetKey;
  subSubLord: PlanetKey;
}

function kpLordsForLon(lon: number) {
  const norm = rv(lon);
  const signIdx = Math.floor(norm / 30);
  const signLord = SGL[signIdx];
  const nkSpan = 40 / 3; // 13°20′
  const nkIdx = Math.floor(norm / nkSpan);
  const starLord = DL[nkIdx % 9];
  const posInNk = norm - nkIdx * nkSpan;

  const startSubIdx = DL.indexOf(starLord);
  let cursor = 0;
  let subLord: PlanetKey = starLord;
  let subStart = 0;
  let subSpan = 0;
  for (let i = 0; i < 9; i++) {
    const candidate = DL[(startSubIdx + i) % 9];
    const span = (DY[candidate] / 120) * nkSpan;
    if (posInNk <= cursor + span + 1e-9) {
      subLord = candidate;
      subStart = cursor;
      subSpan = span;
      break;
    }
    cursor += span;
  }

  const posInSub = Math.max(0, posInNk - subStart);
  const startSsIdx = DL.indexOf(subLord);
  let ssCursor = 0;
  let subSubLord: PlanetKey = subLord;
  for (let i = 0; i < 9; i++) {
    const candidate = DL[(startSsIdx + i) % 9];
    const span = (DY[candidate] / 120) * subSpan;
    if (posInSub <= ssCursor + span + 1e-9) {
      subSubLord = candidate;
      break;
    }
    ssCursor += span;
  }

  return {
    sign: SG[signIdx],
    signLord,
    nakshatra: NK[nkIdx],
    starLord,
    subLord,
    subSubLord,
  };
}

export function computeKpTable(sid: Record<PlanetKey | 'As', number>): KpRow[] {
  const keys: Array<PlanetKey | 'As'> = ['As', ...G9];
  return keys.map((key) => ({
    key,
    lon: rv(sid[key]),
    ...kpLordsForLon(sid[key]),
  }));
}

/* =========================================================================
 * 5. YOGINI DASHA (36-YEAR CYCLE) & JAIMINI CHARA DASHA
 * ========================================================================= */
const YOGINI_SEQ: Array<{ name: string; lord: PlanetKey; years: number; mood: string }> = [
  { name: 'Mangala', lord: 'Mo', years: 1, mood: 'Renewal, emotional ease & sudden luck' },
  { name: 'Pingala', lord: 'Su', years: 2, mood: 'Heat, ambition, tests of patience & visibility' },
  { name: 'Dhanya', lord: 'Ju', years: 3, mood: 'Prosperity, learning, mentors & expansion' },
  { name: 'Bhramari', lord: 'Ma', years: 4, mood: 'Movement, relocation, courage & restlessness' },
  { name: 'Bhadrika', lord: 'Me', years: 5, mood: 'Skill growth, alliances, commerce & clarity' },
  { name: 'Ulka', lord: 'Sa', years: 6, mood: 'Heavy duties, discipline & slow karmic rewards' },
  { name: 'Siddha', lord: 'Ve', years: 7, mood: 'Achievement, luxury, harmony & breakthroughs' },
  { name: 'Sankata', lord: 'Ra', years: 8, mood: 'Sharp pivots, deep shifts & unconventional rise' },
];

export interface YoginiPeriod {
  name: string;
  lord: PlanetKey;
  years: number;
  mood: string;
  start: number;
  end: number;
  isCurrent: boolean;
}

export function computeYoginiDasha(moonLon: number, birthUtcMs: number): YoginiPeriod[] {
  const nkSpan = 40 / 3;
  const nkIdx = Math.floor(rv(moonLon) / nkSpan); // 0..26
  const elapsedFrac = (rv(moonLon) % nkSpan) / nkSpan;
  const startYoginiIdx = ((nkIdx + 1) + 3) % 8; // (nk1 + 3) mod 8; 0 -> Sankata(7)
  const seqStart = startYoginiIdx === 0 ? 7 : startYoginiIdx - 1;

  const now = Date.now();
  const out: YoginiPeriod[] = [];
  let cursor = birthUtcMs - elapsedFrac * YOGINI_SEQ[seqStart].years * MS_YEAR;

  // Build 3 cycles (108 years max, stop once past 95y)
  for (let i = 0; i < 24; i++) {
    const y = YOGINI_SEQ[(seqStart + i) % 8];
    const start = cursor;
    const end = cursor + y.years * MS_YEAR;
    if (end > birthUtcMs) {
      out.push({
        ...y,
        start: Math.max(birthUtcMs, start),
        end,
        isCurrent: now >= start && now < end,
      });
    }
    cursor = end;
    if (cursor > birthUtcMs + 95 * MS_YEAR) break;
  }
  return out;
}

export interface CharaDashaPeriod {
  signIdx: number;
  signName: string;
  lord: PlanetKey;
  years: number;
  start: number;
  end: number;
  isCurrent: boolean;
}

// Classical odd-footed vs even-footed Chara sequence (K.N. Rao)
const DIRECT_CHARA_SIGNS = new Set([0, 1, 2, 6, 7, 8]); // Ar, Ta, Ge, Li, Sc, Sg

export function computeCharaDasha(sid: Record<PlanetKey | 'As', number>, birthUtcMs: number): CharaDashaPeriod[] {
  const ascSign = Math.floor(rv(sid.As) / 30);
  const direct = DIRECT_CHARA_SIGNS.has(ascSign);
  const now = Date.now();
  let cursor = birthUtcMs;
  const out: CharaDashaPeriod[] = [];

  for (let i = 0; i < 12; i++) {
    const sIdx = direct ? (ascSign + i) % 12 : (ascSign - i + 12) % 12;
    let lord: PlanetKey = SGL[sIdx];
    // For dual-lord Scorpio (Ma/Ke) & Aquarius (Sa/Ra), pick lord placed with more planets or non-own
    if (sIdx === 7) {
      const mSign = Math.floor(rv(sid.Ma) / 30);
      const kSign = Math.floor(rv(sid.Ke) / 30);
      lord = mSign === sIdx && kSign !== sIdx ? 'Ke' : 'Ma';
    } else if (sIdx === 10) {
      const sSign = Math.floor(rv(sid.Sa) / 30);
      const rSign = Math.floor(rv(sid.Ra) / 30);
      lord = sSign === sIdx && rSign !== sIdx ? 'Ra' : 'Sa';
    }

    const lordSign = Math.floor(rv(sid[lord]) / 30);
    let years = 12;
    if (lordSign !== sIdx) {
      const forward = DIRECT_CHARA_SIGNS.has(sIdx);
      const diff = forward ? (lordSign - sIdx + 12) % 12 : (sIdx - lordSign + 12) % 12;
      years = Math.max(1, diff);
      if (EX[lord as SevenPlanetKey] !== undefined && lordSign === EX[lord as SevenPlanetKey]) {
        years = Math.min(12, years + 1);
      } else if (EX[lord as SevenPlanetKey] !== undefined && lordSign === (EX[lord as SevenPlanetKey] + 6) % 12) {
        years = Math.max(1, years - 1);
      }
    }

    const start = cursor;
    const end = cursor + years * MS_YEAR;
    out.push({
      signIdx: sIdx,
      signName: SG[sIdx],
      lord,
      years,
      start,
      end,
      isCurrent: now >= start && now < end,
    });
    cursor = end;
  }
  return out;
}

/* =========================================================================
 * 6. VARSHAPHAL (EXACT TAJIKA ANNUAL SOLAR RETURN)
 * ========================================================================= */
export interface VarshaphalResult {
  year: number;
  returnUtcMs: number;
  age: number;
  chart: ChartCalculation;
  munthaSign: number;
  munthaHouse: number;
  varshesh: SevenPlanetKey;
  sahams: Array<{ name: string; deg: number; sign: string; meaning: string }>;
}

export function findSolarReturnUtc(natalSunSid: number, birthUtcMs: number, targetYear: number): number {
  const approxMs = birthUtcMs + (targetYear - new Date(birthUtcMs).getUTCFullYear()) * MS_YEAR;
  let t = approxMs;
  for (let i = 0; i < 18; i++) {
    const cur = siderealAt('Su', t);
    let diff = rv(natalSunSid - cur);
    if (diff > 180) diff -= 360;
    if (Math.abs(diff) < 0.0005) break;
    // Sun moves ~0.9856°/day
    t += (diff / 0.9856002585) * 864e5;
  }
  return t;
}

export function computeVarshaphal(
  natalChart: ChartCalculation,
  birthUtcMs: number,
  lat: number,
  lon: number,
  targetYear: number
): VarshaphalResult {
  const birthYear = new Date(birthUtcMs).getUTCFullYear();
  const age = Math.max(0, targetYear - birthYear);
  const returnUtcMs = findSolarReturnUtc(natalChart.sid.Su, birthUtcMs, targetYear);
  const varshaChart = calcChart(returnUtcMs, lat, lon);

  const natalAsc = Math.floor(rv(natalChart.sid.As) / 30);
  const varshaAsc = Math.floor(rv(varshaChart.sid.As) / 30);
  const munthaSign = (natalAsc + age) % 12;
  const munthaHouse = ((munthaSign - varshaAsc + 12) % 12) + 1;

  // Varshesh candidate scoring from Pancha-Adhikari (Muntha Lord, Natal Lagna Lord, Varsha Lagna Lord)
  const candidates: SevenPlanetKey[] = [
    SGL[munthaSign],
    SGL[natalAsc],
    SGL[varshaAsc],
    SGL[Math.floor(rv(varshaChart.sid.Mo) / 30)],
  ];
  const unique = Array.from(new Set(candidates));
  const varshesh = unique.sort((a, b) => {
    const score = (k: SevenPlanetKey) => {
      let s = 0;
      const st = planetState(k, varshaChart.sid, varshaChart.retro);
      const h = ((Math.floor(rv(varshaChart.sid[k]) / 30) - varshaAsc + 12) % 12) + 1;
      if (st.includes('Ex')) s += 40;
      if (st.includes('Own')) s += 30;
      if ([1, 4, 7, 10, 5, 9, 11].includes(h)) s += 20;
      if (k === SGL[munthaSign]) s += 15;
      if (k === SGL[varshaAsc]) s += 12;
      if (st.includes('Db')) s -= 25;
      return s;
    };
    return score(b) - score(a);
  })[0];

  const vSid = varshaChart.sid;
  const isDay = ((Math.floor(rv(vSid.Su) / 30) - varshaAsc + 12) % 12) + 1 >= 7;
  const saham = (a: number, b: number) => rv((isDay ? a - b : b - a) + vSid.As);

  const punyaDeg = saham(vSid.Mo, vSid.Su);
  const vidyaDeg = saham(vSid.Su, vSid.Mo);
  const vivahaDeg = rv(vSid.Ve - vSid.Sa + vSid.As);
  const karmaDeg = rv(vSid.Ma - vSid.Me + vSid.As);

  return {
    year: targetYear,
    returnUtcMs,
    age,
    chart: varshaChart,
    munthaSign,
    munthaHouse,
    varshesh,
    sahams: [
      { name: 'Punya Saham', deg: punyaDeg, sign: SG[Math.floor(punyaDeg / 30)], meaning: 'Annual grace, fortune & smooth openings' },
      { name: 'Vidya Saham', deg: vidyaDeg, sign: SG[Math.floor(vidyaDeg / 30)], meaning: 'Study, wisdom, skill & strategic breakthroughs' },
      { name: 'Vivaha Saham', deg: vivahaDeg, sign: SG[Math.floor(vivahaDeg / 30)], meaning: 'Partnership, marriage & key alliances' },
      { name: 'Karma Saham', deg: karmaDeg, sign: SG[Math.floor(karmaDeg / 30)], meaning: 'Career momentum, visibility & public work' },
    ],
  };
}

/* =========================================================================
 * 7. JAIMINI ARUDHAS (AL / UL), KARAKAMSA, VARGOTTAMA & PUSHKARA NAVAMSHA
 * ========================================================================= */
function computeArudhaSign(houseNum: number, ascSign: number, sid: Record<PlanetKey | 'As', number>): number {
  const houseSign = (ascSign + houseNum - 1) % 12;
  const lord = SGL[houseSign];
  const lordSign = Math.floor(rv(sid[lord]) / 30);
  const dist = (lordSign - houseSign + 12) % 12;
  let arudha = (lordSign + dist) % 12;
  // Classical exception: cannot land in 1st or 7th from house itself
  const rel = (arudha - houseSign + 12) % 12;
  if (rel === 0 || rel === 6) arudha = (arudha + 9) % 12;
  return arudha;
}

// Classical Pushkara Navamsha padas (24 sacred degree zones across the zodiac)
const PUSHKARA_RANGES: Record<number, Array<[number, number]>> = {
  0: [[20, 23.3333], [26.6667, 30]], // Fire (Ar, Le, Sg)
  1: [[6.6667, 10], [13.3333, 16.6667]], // Earth (Ta, Vi, Cp)
  2: [[16.6667, 20], [23.3333, 26.6667]], // Air (Ge, Li, Aq)
  3: [[0, 3.3333], [6.6667, 10]], // Water (Cn, Sc, Pi)
};

export interface SpecialPointsResult {
  arudhaLagna: number; // AL sign idx
  upapadaLagna: number; // UL (A12) sign idx
  darapada: number; // A7 sign idx
  atmakaraka: SevenPlanetKey;
  karakamsaSign: number;
  vargottama: Array<PlanetKey | 'As'>;
  pushkara: Array<PlanetKey | 'As'>;
}

export function computeJaiminiAndDignities(sid: Record<PlanetKey | 'As', number>): SpecialPointsResult {
  const ascSign = Math.floor(rv(sid.As) / 30);
  const arudhaLagna = computeArudhaSign(1, ascSign, sid);
  const upapadaLagna = computeArudhaSign(12, ascSign, sid);
  const darapada = computeArudhaSign(7, ascSign, sid);

  // Atmakaraka = highest degree in sign among 7 classical planets
  const atmakaraka = [...G7].sort((a, b) => (rv(sid[b]) % 30) - (rv(sid[a]) % 30))[0];
  const karakamsaSign = getVargaSign(9, rv(sid[atmakaraka]));

  const keys: Array<PlanetKey | 'As'> = ['As', ...G9];
  const vargottama = keys.filter((k) => Math.floor(rv(sid[k]) / 30) === getVargaSign(9, rv(sid[k])));
  const pushkara = keys.filter((k) => {
    const lon = rv(sid[k]);
    const el = Math.floor(lon / 30) % 4;
    const deg = lon % 30;
    return PUSHKARA_RANGES[el].some(([lo, hi]) => deg >= lo && deg < hi);
  });

  return {
    arudhaLagna,
    upapadaLagna,
    darapada,
    atmakaraka,
    karakamsaSign,
    vargottama,
    pushkara,
  };
}

/* =========================================================================
 * 8. "WHEN WILL IT HAPPEN?" 5-YEAR EVENT TIMING FINDER
 * ========================================================================= */
export type LifeGoalId = 'marriage' | 'career' | 'wealth' | 'relocation' | 'property';

export interface EventGoalMeta {
  id: LifeGoalId;
  label: string;
  targetHouses: number[];
  karakas: PlanetKey[];
  summary: string;
}

export const EVENT_GOALS: EventGoalMeta[] = [
  {
    id: 'marriage',
    label: 'Marriage & Union',
    targetHouses: [7, 2, 11],
    karakas: ['Ve', 'Ju'],
    summary: 'Scans 7th/2nd/11th house lords, Venus/Jupiter Dashas, and Double Transit.',
  },
  {
    id: 'career',
    label: 'Career Breakthrough',
    targetHouses: [10, 6, 11],
    karakas: ['Su', 'Sa', 'Me'],
    summary: 'Scans 10th/11th house activation, Saturn/Jupiter transit, and SAV power.',
  },
  {
    id: 'wealth',
    label: 'Wealth & Gains',
    targetHouses: [2, 11, 5, 9],
    karakas: ['Ju', 'Ve', 'Me'],
    summary: 'Scans Dhana houses (2, 11), Trikona lords, and Jupiter blessing.',
  },
  {
    id: 'relocation',
    label: 'Foreign / Relocation',
    targetHouses: [12, 9, 3, 7],
    karakas: ['Ra', 'Mo', 'Sa'],
    summary: 'Scans 12th/9th/3rd shifts, Rahu/Moon Dashas, and Saturn movement.',
  },
  {
    id: 'property',
    label: 'Home & Property',
    targetHouses: [4, 2, 11],
    karakas: ['Ma', 'Ve', 'Mo'],
    summary: 'Scans 4th house (Sukha), Mars/Venus Dashas, and Jupiter/Saturn aspect.',
  },
];

export interface EventTimingWindow {
  label: string;
  monthMs: number;
  score: number;
  maha: PlanetKey;
  antar: PlanetKey;
  jupiterHouse: number;
  saturnHouse: number;
  triggers: string[];
  savAvg: number;
}

function planetHouseOf(k: PlanetKey, sid: Record<PlanetKey | 'As', number>, ascSign: number) {
  return ((Math.floor(rv(sid[k]) / 30) - ascSign + 12) % 12) + 1;
}

function planetAspectsHouses(k: SevenPlanetKey, house: number): number[] {
  const h = (offset: number) => ((house - 1 + offset) % 12) + 1;
  const list = [house, h(6)]; // occupies + 7th
  if (k === 'Ju') list.push(h(4), h(8));
  if (k === 'Sa') list.push(h(2), h(9));
  if (k === 'Ma') list.push(h(3), h(7));
  return list;
}

export function scanEventTimingWindows(
  goalId: LifeGoalId,
  sid: Record<PlanetKey | 'As', number>,
  mahadashas: DashaPeriod[],
  antardashas: DashaPeriod[],
  savByHouse: number[],
  monthsAhead = 60
): EventTimingWindow[] {
  const goal = EVENT_GOALS.find((g) => g.id === goalId)!;
  const ascSign = Math.floor(rv(sid.As) / 30);
  const goalLords: PlanetKey[] = Array.from(new Set(goal.targetHouses.map((h) => SGL[(ascSign + h - 1) % 12])));
  const savAvg = Math.round(
    goal.targetHouses.reduce((acc, h) => acc + savByHouse[h - 1], 0) / goal.targetHouses.length
  );

  const now = new Date();
  const baseMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 15);
  const results: EventTimingWindow[] = [];

  for (let i = 0; i < monthsAhead; i++) {
    const dt = new Date(baseMs);
    dt.setUTCMonth(dt.getUTCMonth() + i);
    const ms = dt.getTime();
    const label = dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

    const maha = mahadashas.find((x) => ms >= x[1] && ms < x[2]) || mahadashas[mahadashas.length - 1];
    const antar = antardashas.find((x) => ms >= x[1] && ms < x[2]);
    // Fallback if antar outside current maha
    const mahaLord = maha[0];
    let antarLord: PlanetKey = antar ? antar[0] : mahaLord;
    if (!antar) {
      const idx = DL.indexOf(mahaLord);
      let cur = maha[1];
      for (let j = 0; j < 9; j++) {
        const cand = DL[(idx + j) % 9];
        const dur = ((DY[mahaLord] * DY[cand]) / 120) * MS_YEAR;
        if (ms >= cur && ms < cur + dur) {
          antarLord = cand;
          break;
        }
        cur += dur;
      }
    }

    const juSign = Math.floor(siderealAt('Ju', ms) / 30);
    const saSign = Math.floor(siderealAt('Sa', ms) / 30);
    const juH = ((juSign - ascSign + 12) % 12) + 1;
    const saH = ((saSign - ascSign + 12) % 12) + 1;
    const juHits = planetAspectsHouses('Ju', juH);
    const saHits = planetAspectsHouses('Sa', saH);

    const primaryHouse = goal.targetHouses[0];
    const juActive = goal.targetHouses.some((h) => juHits.includes(h));
    const saActive = goal.targetHouses.some((h) => saHits.includes(h));
    const doubleTransitPrimary = juHits.includes(primaryHouse) && saHits.includes(primaryHouse);

    const triggers: string[] = [];
    let score = 38;

    // SAV structural boost
    if (savAvg >= 30) {
      score += 10;
      triggers.push(`Strong SAV (${savAvg})`);
    } else if (savAvg < 25) {
      score -= 6;
    }

    // Dasha planet relevance
    const mahaRel = goalLords.includes(mahaLord) || goal.karakas.includes(mahaLord) || goal.targetHouses.includes(planetHouseOf(mahaLord, sid, ascSign));
    const antarRel = goalLords.includes(antarLord) || goal.karakas.includes(antarLord) || goal.targetHouses.includes(planetHouseOf(antarLord, sid, ascSign));
    if (mahaRel) {
      score += 16;
      triggers.push(`${mahaLord} Maha`);
    }
    if (antarRel) {
      score += 18;
      triggers.push(`${antarLord} Antar`);
    }

    // Classical Double Transit rule (K.N. Rao / BPHS)
    if (doubleTransitPrimary) {
      score += 22;
      triggers.push(`Double Transit H${primaryHouse}`);
    } else if (juActive && saActive) {
      score += 14;
      triggers.push('Ju+Sa Aspect');
    } else if (juActive) {
      score += 8;
      triggers.push(`Ju→H${juH}`);
    } else if (saActive) {
      score += 4;
      triggers.push(`Sa→H${saH}`);
    }

    // Penalty for harsh transit on 8th/12th unless relocation
    if (goalId !== 'relocation' && (juH === 8 || saH === 8)) score -= 5;

    results.push({
      label,
      monthMs: ms,
      score: Math.max(22, Math.min(96, score)),
      maha: mahaLord,
      antar: antarLord,
      jupiterHouse: juH,
      saturnHouse: saH,
      triggers,
      savAvg,
    });
  }

  return results;
}

/* =========================================================================
 * 9. MAJOR COSMIC RETURNS (0–90 LIFE CHAPTER TIMELINE)
 * ========================================================================= */
export interface LifeReturnMilestone {
  age: number;
  year: number;
  label: string;
  planet: PlanetKey;
  meaning: string;
}

export function computeMajorReturns(birthUtcMs: number): LifeReturnMilestone[] {
  const birthYear = new Date(birthUtcMs).getUTCFullYear();
  return [
    { age: 12, year: birthYear + 12, label: '1st Jupiter Return', planet: 'Ju', meaning: 'Identity expansion, early wisdom & learning leap' },
    { age: 18.6, year: birthYear + 19, label: '1st Nodal Return', planet: 'Ra', meaning: 'Adult autonomy, first major ambition pivot' },
    { age: 24, year: birthYear + 24, label: '2nd Jupiter Return', planet: 'Ju', meaning: 'Career direction & early life purpose clarify' },
    { age: 29.5, year: birthYear + 30, label: '1st Saturn Return', planet: 'Sa', meaning: 'Defining maturity test, career/relationship anchor' },
    { age: 36, year: birthYear + 36, label: '3rd Jupiter Return', planet: 'Ju', meaning: 'Peak creative growth & mentor emergence' },
    { age: 37.2, year: birthYear + 37, label: '2nd Nodal Return', planet: 'Ra', meaning: 'Mid-life karmic realignment & new hunger' },
    { age: 48, year: birthYear + 48, label: '4th Jupiter Return', planet: 'Ju', meaning: 'Leadership mastery, teaching & legacy shift' },
    { age: 55.8, year: birthYear + 56, label: '3rd Nodal Return', planet: 'Ke', meaning: 'Release of old roles; deeper meaning emerges' },
    { age: 59, year: birthYear + 59, label: '2nd Saturn Return', planet: 'Sa', meaning: 'Harvest of 30 years of discipline & structure' },
    { age: 72, year: birthYear + 72, label: '6th Jupiter Return', planet: 'Ju', meaning: 'Elder grace, counsel & peaceful integration' },
  ];
}
