/**
 * All data is made up. Fund houses, schemes, companies and people are fictional.
 * Everything on screen is worked out from two things: monthly NAVs and client purchase lots.
 */
import { cagr, percentile, sharpe, xirr } from './finance.ts';

export const TODAY = new Date(2027, 0, 1);
/** NAVs run monthly from Dec 2021 (0) to Dec 2026 (60). */
export const LAST = 60;
export const RISK_FREE = 0.065;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (i: number) => `${MONTHS[(11 + i) % 12]} ${2021 + Math.floor((11 + i) / 12)}`;
export const shortMonth = (i: number) => MONTHS[(11 + i) % 12];

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export type Group = 'Equity' | 'Hybrid' | 'Debt';
export type Risk = 'Conservative' | 'Moderate' | 'Aggressive';

export interface Scheme {
  id: string; name: string; house: string; group: Group; category: string;
  nav: number[]; r1: number; r3: number; r5: number; sharpe: number;
  /** Largest fall from a previous high over five years. */
  worstFall: number;
  expense: number; fundSize: number; trail: number;
  mix: { equity: number; debt: number; cash: number };
  top: { name: string; weight: number }[];
  score: number; parts: { r3: number; r5: number; sharpe: number; cost: number };
}

export const SCORE_WEIGHTS = { r3: 0.3, r5: 0.25, sharpe: 0.25, cost: 0.2 };

// category, group, count, yearly return, sensitivity to market, own noise, equity %, debt %, expense %, trail %, size in crore
const KINDS: [string, Group, number, number, number, number, number, number, number, number, number][] = [
  ['Large Cap', 'Equity', 4, 0.120, 1.0, 0.008, 96, 0, 1.75, 1.05, 18000],
  ['Flexi Cap', 'Equity', 4, 0.135, 1.05, 0.011, 94, 1, 1.80, 1.15, 14000],
  ['Large & Mid Cap', 'Equity', 2, 0.140, 1.1, 0.011, 96, 0, 1.85, 1.15, 9000],
  ['Mid Cap', 'Equity', 3, 0.160, 1.25, 0.015, 96, 0, 1.85, 1.20, 11000],
  ['Small Cap', 'Equity', 3, 0.170, 1.4, 0.020, 94, 0, 1.90, 1.25, 7000],
  ['ELSS Tax Saver', 'Equity', 3, 0.130, 1.05, 0.011, 97, 0, 1.85, 1.15, 6000],
  ['Index', 'Equity', 3, 0.118, 1.0, 0.001, 100, 0, 0.45, 0.20, 12000],
  ['Aggressive Hybrid', 'Hybrid', 3, 0.115, 0.75, 0.007, 72, 24, 1.85, 1.10, 8000],
  ['Balanced Advantage', 'Hybrid', 3, 0.105, 0.5, 0.006, 66, 28, 1.80, 1.10, 15000],
  ['Conservative Hybrid', 'Hybrid', 2, 0.085, 0.22, 0.004, 22, 72, 1.65, 0.90, 2500],
  ['Liquid', 'Debt', 3, 0.065, 0, 0.0003, 0, 92, 0.28, 0.08, 22000],
  ['Short Duration', 'Debt', 3, 0.070, 0, 0.0022, 0, 95, 0.95, 0.55, 6000],
  ['Corporate Bond', 'Debt', 2, 0.072, 0, 0.0028, 0, 95, 0.70, 0.40, 9000],
  ['Gilt', 'Debt', 2, 0.072, 0, 0.0075, 0, 96, 0.90, 0.45, 3000],
];
const HOUSES = ['Nilgiri', 'Sahyadri', 'Kaveri', 'Aravali', 'Konkan', 'Vindhya', 'Malabar', 'Satpura'];
const COMPANIES = ['Himadri Bank', 'Tarang Telecom', 'Suryodaya Motors', 'Gharana Foods', 'Bluewater Ports', 'Ashwin Pharma', 'Vistaar Software', 'Lotus Cement', 'Prakriti Power', 'Navdeep Finance', 'Indus Steelworks', 'Jyoti Appliances', 'Rangoli Paints', 'Setu Logistics', 'Manthan IT Services', 'Panchtatva Chemicals', 'Dhara Oil & Gas', 'Kiran Insurance'];
const BONDS = ['Government bond 2033', 'Government bond 2036', 'State loan, Maharashtra 2031', 'State loan, Gujarat 2032', 'Himadri Bank bond 2028', 'Navdeep Finance bond 2029', 'Prakriti Power bond 2030', 'Treasury bill, 182 days', 'Treasury bill, 91 days', 'Setu Logistics bond 2028', 'Bluewater Ports bond 2029', 'Kiran Insurance bond 2031'];

function buildSchemes(): Scheme[] {
  const r = rng(2026);
  // One shared market path, so equity funds fall and rise together as they do in real life.
  const raw = Array.from({ length: LAST }, () => gauss(r) * 0.038);
  raw[8] = -0.085; raw[9] = -0.05; raw[33] = -0.07; raw[38] = -0.055;
  // Each calendar year is pulled towards average so no single year looks like a lottery win.
  const yearAvg = raw.map((_, i) => { const y = Math.floor(i / 12) * 12; return raw.slice(y, y + 12).reduce((a, b) => a + b, 0) / 12; });
  const market = raw.map((x, i) => x - yearAvg[i] + [0.003, 0.001, -0.002, -0.003, 0.001][Math.floor(i / 12)]);
  const out: Scheme[] = [];
  let h = 0;
  for (const [category, group, count, ret, beta, noise, eq, debt, exp, trail, size] of KINDS) {
    for (let i = 0; i < count; i++) {
      const house = HOUSES[h++ % HOUSES.length];
      const edge = category === 'Index' ? (r() - 0.5) * 0.002 : gauss(r) * (group === 'Debt' ? 0.003 : 0.014);
      const nav = [group === 'Debt' ? 1000 + r() * 1500 : 20 + r() * 180];
      if (category !== 'Liquid' && group === 'Debt') nav[0] = 15 + r() * 40;
      const moves: number[] = [];
      for (let m = 0; m < LAST; m++) {
        const move = (ret + edge) / 12 + market[m] * beta + gauss(r) * noise;
        moves.push(move); nav.push(nav[m] * (1 + move));
      }
      let high = nav[0], worstFall = 0;
      for (const n of nav) { high = Math.max(high, n); worstFall = Math.min(worstFall, n / high - 1); }
      const pool = eq >= 50 ? COMPANIES : BONDS, start = Math.floor(r() * pool.length);
      let w = eq >= 50 ? 7 + r() * 2.5 : 10 + r() * 4;
      const top = Array.from({ length: 10 }, (_, k) => {
        const row = { name: pool[(start + k) % pool.length], weight: +w.toFixed(1) };
        w *= 0.88 + r() * 0.07; return row;
      });
      out.push({
        id: `f${out.length + 1}`, name: `${house} ${category} Fund`, house, group, category, nav,
        r1: nav[60] / nav[48] - 1, r3: cagr(nav[24], nav[60], 3), r5: cagr(nav[0], nav[60], 5),
        sharpe: sharpe(moves.slice(-36), RISK_FREE), worstFall,
        expense: +(exp * (0.88 + r() * 0.24)).toFixed(2), fundSize: Math.round(size * (0.35 + r() * 1.3)), trail,
        mix: { equity: eq, debt, cash: 100 - eq - debt }, top, score: 0, parts: { r3: 0, r5: 0, sharpe: 0, cost: 0 },
      });
    }
  }
  // Each fund is ranked only against its own group. Commission is left out of the score on purpose.
  for (const f of out) {
    const peers = out.filter(x => x.group === f.group);
    f.parts = {
      r3: percentile(f.r3, peers.map(x => x.r3)), r5: percentile(f.r5, peers.map(x => x.r5)),
      sharpe: percentile(f.sharpe, peers.map(x => x.sharpe)), cost: percentile(-f.expense, peers.map(x => -x.expense)),
    };
    f.score = Math.round(f.parts.r3 * SCORE_WEIGHTS.r3 + f.parts.r5 * SCORE_WEIGHTS.r5 + f.parts.sharpe * SCORE_WEIGHTS.sharpe + f.parts.cost * SCORE_WEIGHTS.cost);
  }
  return out;
}
export const SCHEMES = buildSchemes();
export const schemeById = new Map(SCHEMES.map(s => [s.id, s]));

export interface Lot { month: number; amount: number }
export interface Sip { schemeId: string; amount: number; day: number; start: number; stopped: number | null }
export interface Redemption { schemeId: string; month: number; share: number }
export interface Client {
  id: string; name: string; pan: string; city: string; risk: Risk;
  birthDay: number; birthMonth: number; lastContact: number; // days ago
  lots: Record<string, Lot[]>; sips: Sip[]; redemptions: Redemption[]; isNew?: boolean;
}

const NAMED: [string, string, Risk][] = [
  ['Meera Kulkarni', 'Pune', 'Moderate'], ['Arjun Nair', 'Kochi', 'Aggressive'], ['Farida Shaikh', 'Mumbai', 'Conservative'],
  ['Rohan Deshmukh', 'Nashik', 'Aggressive'], ['Lakshmi Iyer', 'Chennai', 'Moderate'], ['Gurpreet Singh', 'Ludhiana', 'Moderate'],
  ['Ananya Bose', 'Kolkata', 'Aggressive'], ['Joseph Fernandes', 'Panaji', 'Conservative'], ['Kavita Joshi', 'Ahmedabad', 'Moderate'], ['Imran Qureshi', 'Hyderabad', 'Aggressive'],
];
const FIRST = ['Aditi', 'Bhavesh', 'Chitra', 'Dev', 'Esha', 'Faisal', 'Gauri', 'Harish', 'Ishita', 'Jatin', 'Komal', 'Lalit', 'Maya', 'Nikhil', 'Omkar', 'Pooja', 'Rahul', 'Sneha', 'Tanvi', 'Uday', 'Varsha', 'Yash', 'Zoya'];
const SURNAME = ['Patil', 'Mehta', 'Rao', 'Khan', 'Das', 'Pillai', 'Chopra', 'Jain', 'Thomas', 'Yadav', 'Shetty', 'Bhatt', 'Gill'];
const CITIES = ['Mumbai', 'Thane', 'Pune', 'Nagpur', 'Surat', 'Indore', 'Bengaluru', 'Jaipur'];
const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
export const maskPan = (pan: string) => pan.slice(0, 2) + '••••••' + pan.slice(-2);

const MENU: Record<Risk, string[]> = {
  Conservative: ['Conservative Hybrid', 'Short Duration', 'Corporate Bond', 'Liquid', 'Balanced Advantage'],
  Moderate: ['Balanced Advantage', 'Flexi Cap', 'Aggressive Hybrid', 'Large Cap', 'Short Duration', 'Index'],
  Aggressive: ['Flexi Cap', 'Mid Cap', 'Small Cap', 'Large & Mid Cap', 'Large Cap', 'ELSS Tax Saver'],
};

export function buildClients(seed: number): Client[] {
  const r = rng(seed), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  return Array.from({ length: 128 }, (_, i) => {
    const [name, city, risk] = NAMED[i] ?? [
      `${FIRST[(i * 7) % FIRST.length]} ${SURNAME[(i * 5 + Math.floor(i / 23)) % SURNAME.length]}`, pick(CITIES),
      (r() < 0.25 ? 'Conservative' : r() < 0.55 ? 'Moderate' : 'Aggressive') as Risk];
    const big = i < 10 ? 2.6 : 1;
    const lots: Record<string, Lot[]> = {}, sips: Sip[] = [], redemptions: Redemption[] = [];
    // A few clients hold funds that no longer suit their stated risk, so the review list has real work in it.
    const menu = MENU[r() < 0.07 ? (risk === 'Conservative' ? 'Aggressive' : 'Conservative') : risk];
    const kinds = [...menu].sort(() => r() - 0.5).slice(0, i < 10 ? 4 : 1 + Math.floor(r() * 3));
    // Most moderate clients start with a hybrid fund.
    if (menu === MENU.Moderate && r() < 0.9 && !kinds.some(k => /Hybrid|Balanced/.test(k))) kinds[0] = r() < 0.5 ? 'Balanced Advantage' : 'Aggressive Hybrid';
    kinds.forEach((kind, k) => {
      const id = pick(SCHEMES.filter(s => s.category === kind)).id;
      const start = 14 + Math.floor(r() * 47);
      lots[id] = [];
      if (k === 0 || r() < 0.4) lots[id].push({ month: start, amount: Math.round((24 + r() * 118) * big) * 1000 });
      if (k === 0 || r() < 0.45) {
        const sip: Sip = { schemeId: id, amount: pick([1500, 2000, 2500, 3000, 5000, 7000]) * (i < 10 ? 2 : 1) + (r() < 0.25 ? 1000 : 0), day: pick([1, 3, 5, 7, 10, 15, 20, 25]), start, stopped: null };
        const stop = start + 4 + Math.floor(r() * 40);
        if (r() < 0.16 && stop <= LAST) sip.stopped = stop;
        for (let m = start; m <= (sip.stopped === null ? LAST : sip.stopped - 1); m++) lots[id].push({ month: m, amount: sip.amount });
        sips.push(sip);
      }
      if (!lots[id].length) delete lots[id];
      else if (start < 44 && r() < 0.14) redemptions.push({ schemeId: id, month: 52 + Math.floor(r() * 8), share: 0.2 + Math.round(r() * 3) / 10 });
    });
    const pan = Array.from({ length: 5 }, () => L[Math.floor(r() * L.length)]).join('') + String(1000 + Math.floor(r() * 9000)) + L[Math.floor(r() * L.length)];
    return { id: `c${i + 1}`, name, city, risk, pan: maskPan(pan), birthDay: i === 4 ? 3 : 1 + Math.floor(r() * 28), birthMonth: i === 4 ? 0 : Math.floor(r() * 12), lastContact: 2 + Math.floor(Math.pow(r(), 2.2) * 190), lots, sips, redemptions };
  });
}
export const CLIENTS = buildClients(315);

export interface OpenLot { month: number; units: number; cost: number }
export interface Gain { schemeId: string; bought: number; sold: number; cost: number; proceeds: number }

/** Replays purchases and redemptions, oldest units sold first. */
export function replay(c: Client, schemeId: string, upTo = LAST): { open: OpenLot[]; gains: Gain[]; redeemed: { month: number; amount: number }[] } {
  const nav = schemeById.get(schemeId)!.nav;
  const open: OpenLot[] = [], gains: Gain[] = [], redeemed: { month: number; amount: number }[] = [];
  const buys = [...(c.lots[schemeId] ?? [])].sort((a, b) => a.month - b.month);
  for (let m = 0; m <= upTo; m++) {
    for (const b of buys) if (b.month === m) open.push({ month: m, units: b.amount / nav[m], cost: b.amount });
    for (const s of c.redemptions.filter(x => x.schemeId === schemeId && x.month === m)) {
      let left = open.reduce((a, l) => a + l.units, 0) * s.share;
      redeemed.push({ month: m, amount: left * nav[m] });
      while (left > 1e-9 && open.length) {
        const lot = open[0], take = Math.min(left, lot.units), cost = lot.cost * (take / lot.units);
        gains.push({ schemeId, bought: lot.month, sold: m, cost, proceeds: take * nav[m] });
        lot.units -= take; lot.cost -= cost; left -= take;
        if (lot.units < 1e-9) open.shift();
      }
    }
  }
  return { open, gains, redeemed };
}

export interface Holding { scheme: Scheme; units: number; invested: number; value: number; xirr: number | null }
function yearsSince(month: number) { return (LAST - month) / 12; }

function holdingsOf(c: Client): Holding[] {
  return Object.keys(c.lots).map(id => {
    const scheme = schemeById.get(id)!, { open, redeemed } = replay(c, id);
    const units = open.reduce((a, l) => a + l.units, 0), value = units * scheme.nav[LAST];
    const flows = [
      ...c.lots[id].map(l => ({ years: -yearsSince(l.month), amount: -l.amount })),
      ...redeemed.map(x => ({ years: -yearsSince(x.month), amount: x.amount })), { years: 0, amount: value }];
    // Under a year, a yearly rate would mislead, so it is left blank.
    const first = Math.min(...c.lots[id].map(l => l.month));
    return { scheme, units, invested: open.reduce((a, l) => a + l.cost, 0), value, xirr: LAST - first >= 12 ? xirr(flows) : null };
  }).sort((a, b) => b.value - a.value);
}

export interface Summary { holdings: Holding[]; aum: number; invested: number; monthlySip: number; activeSips: Sip[]; trail: number; mix: { equity: number; debt: number; cash: number } }
const cache = new WeakMap<Client, Summary>();
export function summary(c: Client): Summary {
  const hit = cache.get(c); if (hit) return hit;
  const holdings = holdingsOf(c), aum = holdings.reduce((a, h) => a + h.value, 0);
  const activeSips = c.sips.filter(s => s.stopped === null);
  const share = (k: 'equity' | 'debt' | 'cash') => aum ? holdings.reduce((a, h) => a + h.value * h.scheme.mix[k], 0) / aum : 0;
  const out = {
    holdings, aum, invested: holdings.reduce((a, h) => a + h.invested, 0), activeSips,
    monthlySip: activeSips.reduce((a, s) => a + s.amount, 0),
    trail: holdings.reduce((a, h) => a + h.value * h.scheme.trail / 100 / 12, 0),
    mix: { equity: share('equity'), debt: share('debt'), cash: share('cash') },
  };
  cache.set(c, out); return out;
}

/** Month-end AUM for the last 12 months and the month before them. */
export function aumHistory(clients: Client[]) {
  return Array.from({ length: 13 }, (_, k) => {
    const m = LAST - 12 + k;
    const value = clients.reduce((a, c) => a + Object.keys(c.lots).reduce((b, id) => b + replay(c, id, m).open.reduce((x, l) => x + l.units, 0) * schemeById.get(id)!.nav[m], 0), 0);
    return { label: shortMonth(m), full: monthLabel(m), value };
  });
}

/** How much equity suits each risk profile. A starting rule, shown to the distributor. */
export const EQUITY_RANGE: Record<Risk, [number, number]> = { Conservative: [0, 50], Moderate: [30, 85], Aggressive: [65, 100] };

export interface Nudge { client: Client; reasons: string[]; weight: number; atStake: number }
/** Plain, visible rules decide who to call. No model, so the distributor can see and argue with every reason. */
export function callList(clients: Client[], contactedToday: Record<string, boolean> = {}): Nudge[] {
  return clients.flatMap(c => {
    const s = summary(c), reasons: string[] = []; let weight = 0;
    if (!s.aum || contactedToday[c.id]) return [];
    const stop = c.sips.find(x => x.stopped !== null && x.stopped >= LAST - 1);
    if (stop) { reasons.push(`Stopped a ${'₹' + stop.amount.toLocaleString('en-IN')} SIP in ${monthLabel(stop.stopped!)}`); weight += 50; }
    const [lo, hi] = EQUITY_RANGE[c.risk];
    if (s.mix.equity < lo || s.mix.equity > hi) { reasons.push(`${Math.round(s.mix.equity)}% equity, but ${c.risk.toLowerCase()} suits ${lo} to ${hi}%`); weight += 30; }
    if (c.lastContact > 150) { reasons.push(`No contact for ${c.lastContact} days`); weight += 20; }
    return reasons.length ? [{ client: c, reasons, weight, atStake: s.aum }] : [];
  }).sort((a, b) => b.weight - a.weight || b.atStake - a.atStake);
}

/** Facts a distributor can say out loud, taken straight from the numbers. */
export function talkingPoints(f: Scheme) {
  const good: string[] = [], bad: string[] = [], peers = SCHEMES.filter(s => s.group === f.group), g = f.group.toLowerCase();
  const p = (n: number) => `${(n * 100).toFixed(1)}%`;
  if (f.parts.r3 >= 65) good.push(`${p(f.r3)} a year over 3 years, ahead of most ${g} funds here`);
  if (f.parts.r3 <= 35) bad.push(`${p(f.r3)} a year over 3 years, behind most ${g} funds here`);
  if (f.parts.r5 >= 65) good.push(`${p(f.r5)} a year over 5 years, so the lead is not only recent`);
  if (f.parts.r5 <= 35) bad.push(`${p(f.r5)} a year over 5 years is low for the group`);
  if (f.parts.sharpe >= 65) good.push(`Sharpe ratio of ${f.sharpe.toFixed(2)}: good return for the risk taken`);
  if (f.parts.sharpe <= 35) bad.push(`Sharpe ratio of ${f.sharpe.toFixed(2)}: investors took more risk for each bit of return`);
  const avg = peers.reduce((a, x) => a + x.expense, 0) / peers.length;
  if (f.expense < avg * 0.85) good.push(`Costs ${f.expense}% a year, against a ${g} average of ${avg.toFixed(2)}%`);
  if (f.expense > avg * 1.1) bad.push(`Costs ${f.expense}% a year, against a ${g} average of ${avg.toFixed(2)}%`);
  if (f.worstFall < -0.15) bad.push(`Fell ${p(-f.worstFall)} from a high at its worst. Ask if the client could sit through that`);
  if (f.worstFall > -0.02) good.push(`Largest fall in 5 years was ${p(-f.worstFall)}`);
  const ten = f.top.reduce((a, t) => a + t.weight, 0);
  if (ten > 62) bad.push(`Top 10 holdings make up ${ten.toFixed(0)}% of the fund`);
  if (!good.length) good.push(`Near the middle of ${g} funds here on every measure`);
  if (!bad.length) bad.push('Nothing stands out in these numbers. Past returns still say little about the future');
  return { good, bad };
}

/** Starting mix for a goal: less equity as the goal gets closer. */
export function goalMix(years: number, risk: Risk) {
  const base = years <= 3 ? 10 : years <= 5 ? 35 : years <= 10 ? 60 : 75;
  const equity = Math.max(0, Math.min(85, base + (risk === 'Aggressive' ? 10 : risk === 'Conservative' ? -20 : 0)));
  const hybrid = Math.min(20, 100 - equity);
  return { equity, hybrid, debt: 100 - equity - hybrid };
}
export const ASSUMED = { equity: 0.11, hybrid: 0.09, debt: 0.065, inflation: 0.06 };
export const blended = (m: { equity: number; hybrid: number; debt: number }) => (m.equity * ASSUMED.equity + m.hybrid * ASSUMED.hybrid + m.debt * ASSUMED.debt) / 100;
/** The fund type is set by the client's risk profile first. The score only picks between funds of that type. */
const FITS: Record<Group, Record<Risk, string>> = {
  Equity: { Conservative: 'Large Cap', Moderate: 'Flexi Cap', Aggressive: 'Large & Mid Cap' },
  Hybrid: { Conservative: 'Conservative Hybrid', Moderate: 'Balanced Advantage', Aggressive: 'Aggressive Hybrid' },
  Debt: { Conservative: 'Short Duration', Moderate: 'Short Duration', Aggressive: 'Corporate Bond' },
};
export const suggest = (g: Group, risk: Risk) => SCHEMES.filter(s => s.category === FITS[g][risk]).sort((a, b) => b.score - a.score)[0];
