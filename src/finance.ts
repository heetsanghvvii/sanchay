/** Pure money maths. No React, no data, so it can be tested on its own. */

export interface Flow { years: number; amount: number }

/** Yearly return that makes dated cash flows net to zero. Money in is negative. */
export function xirr(flows: Flow[]): number | null {
  if (!flows.some(f => f.amount < 0) || !flows.some(f => f.amount > 0)) return null;
  const npv = (r: number) => flows.reduce((s, f) => s + f.amount / Math.pow(1 + r, f.years), 0);
  let lo = -0.95, hi = 5;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

export const cagr = (start: number, end: number, years: number) => Math.pow(end / start, 1 / years) - 1;

/** Yearly Sharpe ratio from monthly returns. */
export function sharpe(monthly: number[], riskFree: number): number {
  const mean = monthly.reduce((a, b) => a + b, 0) / monthly.length;
  const variance = monthly.reduce((a, b) => a + (b - mean) ** 2, 0) / (monthly.length - 1);
  return (mean * 12 - riskFree) / (Math.sqrt(variance) * Math.sqrt(12));
}

export interface PlanInput { sip: number; years: number; stepUp: number; annualReturn: number; lumpsum?: number }
export interface PlanPoint { year: number; invested: number; value: number }

/** Month-by-month SIP growth. Paid at the start of each month; rises by stepUp every 12 months. */
export function projectSip({ sip, years, stepUp, annualReturn, lumpsum = 0 }: PlanInput): PlanPoint[] {
  const m = Math.pow(1 + annualReturn, 1 / 12) - 1;
  let value = lumpsum, invested = lumpsum, pay = sip;
  const out: PlanPoint[] = [{ year: 0, invested, value }];
  for (let y = 1; y <= years; y++) {
    for (let k = 0; k < 12; k++) { value = (value + pay) * (1 + m); invested += pay; }
    out.push({ year: y, invested, value });
    pay *= 1 + stepUp;
  }
  return out;
}

export const inflate = (amount: number, years: number, rate: number) => amount * Math.pow(1 + rate, years);

/** Starting SIP needed to reach a target. The final value scales with the SIP, so one pass is enough. */
export function sipNeeded(target: number, input: Omit<PlanInput, 'sip'>): number {
  const fromLump = projectSip({ ...input, sip: 0 }).at(-1)!.value;
  const perRupee = projectSip({ ...input, sip: 1, lumpsum: 0 }).at(-1)!.value;
  return Math.max(0, (target - fromLump) / perRupee);
}

/** Share of values at or below v, 0 to 100. Ties share the same rank. */
export function percentile(v: number, all: number[]): number {
  if (all.length < 2) return 50;
  const below = all.filter(x => x < v).length, same = all.filter(x => x === v).length;
  return ((below + (same - 1) / 2) / (all.length - 1)) * 100;
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const rupees = (n: number) => (n < 0 ? '-' : '') + '₹' + inr.format(Math.abs(Math.round(n)));
export function rupeesShort(n: number): string {
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(2)} lakh`;
  return rupees(n);
}
export const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;
