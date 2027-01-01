import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aumHistory, callList, CLIENTS, EQUITY_RANGE, goalMix, LAST, replay, schemeById, SCHEMES, SCORE_WEIGHTS, suggest, summary } from '../src/data.ts';
import { inflate, percentile, projectSip, rupees, rupeesShort, sipNeeded, xirr } from '../src/finance.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not close to ${b}`);
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

test('XIRR matches simple known cases', () => {
  near(xirr([{ years: -1, amount: -100 }, { years: 0, amount: 110 }])!, 0.10);
  near(xirr([{ years: -2, amount: -100 }, { years: 0, amount: 121 }])!, 0.10);
  near(xirr([{ years: -1, amount: -100 }, { years: 0, amount: 80 }])!, -0.20);
  assert.equal(xirr([{ years: 0, amount: 5 }]), null);
});
test('SIP growth matches the annuity formula, and step-up raises what is paid in', () => {
  const m = Math.pow(1.12, 1 / 12) - 1;
  near(projectSip({ sip: 1000, years: 10, stepUp: 0, annualReturn: 0.12 }).at(-1)!.value, 1000 * ((Math.pow(1 + m, 120) - 1) / m) * (1 + m));
  assert.equal(projectSip({ sip: 1000, years: 2, stepUp: 0.1, annualReturn: 0 }).at(-1)!.value, 12000 + 13200);
});
test('The suggested SIP really reaches the target', () => {
  const p = { years: 15, stepUp: 0.08, annualReturn: 0.1 }, target = inflate(5e6, 15, 0.06);
  near(projectSip({ ...p, sip: sipNeeded(target, p) }).at(-1)!.value, target);
});
test('Rupees use Indian grouping', () => {
  assert.equal(rupees(1234567), '₹12,34,567'); assert.equal(rupeesShort(42000000), '₹4.20 Cr'); assert.equal(rupeesShort(680000), '₹6.80 lakh'); assert.equal(rupees(-500), '-₹500');
});
test('Ranks run from 0 to 100 and ties share a rank', () => { assert.equal(percentile(1, [1, 2, 3]), 0); assert.equal(percentile(3, [1, 2, 3]), 100); assert.equal(percentile(1, [1, 1]), 50); });
test('Dashboard totals come from client holdings and sit near the brief', () => {
  const s = CLIENTS.map(summary), aum = sum(s.map(x => x.aum));
  assert.equal(CLIENTS.length, 128); assert.equal(new Set(CLIENTS.map(c => c.name)).size, 128); assert.ok(s.every(x => x.aum > 0));
  near(aumHistory(CLIENTS).at(-1)!.value, aum);
  near(aum, sum(CLIENTS.flatMap(c => Object.keys(c.lots).map(id => sum(replay(c, id).open.map(l => l.units)) * schemeById.get(id)!.nav[LAST]))));
  assert.ok(aum > 3.9e7 && aum < 4.5e7, String(aum)); assert.ok(sum(s.map(x => x.monthlySip)) > 6.2e5 && sum(s.map(x => x.monthlySip)) < 7.4e5); assert.ok(sum(s.map(x => x.trail)) > 3e4 && sum(s.map(x => x.trail)) < 4.2e4);
});
test('Selling uses the oldest units and no cost is lost', () => {
  for (const c of CLIENTS) for (const id of Object.keys(c.lots)) {
    const r = replay(c, id); near(sum(r.open.map(l => l.cost)) + sum(r.gains.map(g => g.cost)), sum(c.lots[id].map(l => l.amount)));
    if (r.gains.length && r.open.length) assert.ok(Math.max(...r.gains.map(g => g.bought)) <= Math.min(...r.open.map(l => l.month)));
  }
});
test('Fund scores: 40 funds, weights add to 1, commission plays no part', () => {
  assert.equal(SCHEMES.length, 40); near(sum(Object.values(SCORE_WEIGHTS)), 1); assert.ok(!('trail' in SCORE_WEIGHTS));
  for (const f of SCHEMES) { assert.ok(f.score >= 0 && f.score <= 100); near(Math.pow(1 + f.r5, 5), f.nav[60] / f.nav[0]); assert.equal(f.mix.equity + f.mix.debt + f.mix.cash, 100); }
});
test('Every name on the call list has a true reason, and calling removes it', () => {
  const list = callList(CLIENTS); assert.ok(list.length > 5 && list.length < 50, String(list.length));
  for (const n of list) { const e = summary(n.client).mix.equity, [lo, hi] = EQUITY_RANGE[n.client.risk]; assert.equal(n.reasons.some(r => r.includes('% equity')), e < lo || e > hi); }
  assert.equal(callList(CLIENTS, { [list[0].client.id]: true }).length, list.length - 1);
});
test('A proposal never suggests mid or small cap to cautious clients', () => {
  for (const r of ['Conservative', 'Moderate'] as const) for (const g of ['Equity', 'Hybrid', 'Debt'] as const) assert.ok(!/Mid|Small/.test(suggest(g, r).category));
});
test('Goal mixes add to 100 and hold less equity near the goal', () => {
  for (const r of ['Conservative', 'Moderate', 'Aggressive'] as const) { let last = -1; for (let y = 1; y <= 35; y++) { const m = goalMix(y, r); assert.equal(m.equity + m.hybrid + m.debt, 100); assert.ok(m.debt >= 0 && m.equity >= last); last = m.equity; } }
});
