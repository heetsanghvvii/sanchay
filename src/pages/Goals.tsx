import { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { LineChart } from '../charts.tsx';
import { ASSUMED, blended, goalMix, suggest, type Risk } from '../data.ts';
import { inflate, pct, projectSip, rupees, rupeesShort, sipNeeded } from '../finance.ts';
import { uid, useStore, type Goal } from '../store.tsx';
import { Card, Field, Page } from '../ui.tsx';

const KINDS: Record<string, { target: number; years: number }> = { Retirement: { target: 2e7, years: 20 }, "Child's education": { target: 4e6, years: 12 }, Home: { target: 3e6, years: 7 }, Custom: { target: 1e6, years: 5 } };

export function plan(g: Omit<Goal, 'id'>, risk: Risk) {
  const mix = goalMix(g.years, risk), rate = blended(mix), target = g.inflation ? inflate(g.target, g.years, ASSUMED.inflation) : g.target;
  const input = { years: g.years, stepUp: g.stepUp / 100, annualReturn: rate }, points = projectSip({ ...input, sip: g.sip });
  return { mix, rate, target, points, end: points.at(-1)!, need: Math.ceil(sipNeeded(target, input) / 100) * 100 };
}

export function Goals({ clientId }: { clientId?: string }) {
  const { clients, state, update, clientById } = useStore();
  const saved = state.goals.find(g => g.clientId === clientId);
  const [g, setG] = useState<Omit<Goal, 'id'>>(saved ?? { clientId: clientId ?? 'c1', kind: 'Retirement', target: 2e7, years: 20, sip: 20000, stepUp: 10, inflation: true });
  const [proposal, setProposal] = useState(false), [note, setNote] = useState('');
  const c = clientById(g.clientId) ?? clients[0], p = useMemo(() => plan(g, c.risk), [g, c.risk]);
  const put = (x: Partial<Goal>) => { setG({ ...g, ...x }); setNote(''); }, num = (v: string, lo: number, hi: number) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const gap = p.end.value - p.target, ok = gap >= 0;
  const chart = <LineChart label="Projected value against the target, by year" labels={p.points.map(x => x.year === 0 ? 'Now' : 'Yr ' + x.year)} format={rupeesShort} zero series={[
    { name: 'Projected value', colour: 'var(--accent)', values: p.points.map(x => x.value), area: true }, { name: 'Money put in', colour: '#8a91a0', values: p.points.map(x => x.invested) }, { name: 'Target', colour: '#d98e2b', values: p.points.map(() => p.target), dashed: true }]} />;
  if (proposal) return <Proposal g={g} p={p} name={c.name} risk={c.risk} chart={chart} back={() => setProposal(false)} />;
  return <Page title="Goals & proposals" sub="Work out a monthly SIP with the client, then print the proposal.">
    <div className="grid one-two">
      <Card title="The goal"><div className="form">
        <Field label="Client"><select value={g.clientId} onChange={e => put({ clientId: e.target.value })}>{clients.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Goal"><select value={g.kind} onChange={e => put({ kind: e.target.value, ...KINDS[e.target.value] })}>{Object.keys(KINDS).map(k => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Target in today's money" hint={rupeesShort(g.target)}><input type="number" inputMode="numeric" min={10000} step={10000} value={g.target || ''} onChange={e => put({ target: num(e.target.value, 0, 1e10) })} /></Field>
        <Field label={`Years to go: ${g.years}`}><input type="range" min={1} max={35} value={g.years} onChange={e => put({ years: +e.target.value })} /></Field>
        <Field label="Monthly SIP" hint={rupees(g.sip)}><input type="number" inputMode="numeric" min={500} step={500} value={g.sip || ''} onChange={e => put({ sip: num(e.target.value, 0, 1e7) })} /></Field>
        <Field label={`Raise the SIP each year by: ${g.stepUp}%`}><input type="range" min={0} max={25} value={g.stepUp} onChange={e => put({ stepUp: +e.target.value })} /></Field>
        <label className="check"><input type="checkbox" checked={g.inflation} onChange={e => put({ inflation: e.target.checked })} />Adjust the target for {pct(ASSUMED.inflation, 0)} inflation</label>
      </div></Card>
      <Card title={ok ? 'On track' : 'Short of the goal'} right={<span className="muted">{c.name}, {c.risk.toLowerCase()} risk</span>}>
        <p className="verdict">{ok ? <>This plan reaches about <b>{rupeesShort(p.end.value)}</b>, which is {rupeesShort(gap)} more than the target.</> : <>This plan reaches about <b>{rupeesShort(p.end.value)}</b>, which is <b className="down">{rupeesShort(-gap)} short</b>. Starting at <b>{rupees(p.need)}</b> a month would get there.</>}</p>
        {!ok && p.need <= 1e7 && <button className="btn" onClick={() => put({ sip: p.need })}>Use {rupees(p.need)}</button>}
        {chart}
        <dl className="pairs across"><div><dt>Target in {g.years} years</dt><dd>{rupeesShort(p.target)}</dd></div><div><dt>Money put in</dt><dd>{rupeesShort(p.end.invested)}</dd></div><div><dt>Assumed return</dt><dd>{pct(p.rate)} a year</dd></div></dl>
        <p className="foot">Assumed return, not a promise. Equity {pct(ASSUMED.equity, 0)}, hybrid {pct(ASSUMED.hybrid, 0)}, debt {pct(ASSUMED.debt)}, blended {p.mix.equity} / {p.mix.hybrid} / {p.mix.debt}.</p>
        <div className="actions end"><span role="status" className="muted">{note}</span><button className="btn" onClick={() => { update(s => ({ ...s, goals: [{ ...g, id: uid() }, ...s.goals.filter(x => x.clientId !== g.clientId)] })); setNote(`Saved to ${c.name}`); }}>Save to client</button><button className="btn primary" disabled={!g.sip || !g.target} onClick={() => { setProposal(true); scrollTo(0, 0); }}>Generate proposal</button></div>
      </Card>
    </div>
  </Page>;
}

function Proposal({ g, p, name, risk, chart, back }: { g: Omit<Goal, 'id'>; p: ReturnType<typeof plan>; name: string; risk: Risk; chart: React.ReactNode; back: () => void }) {
  const { brand } = useStore().state;
  const rows = ([['Equity', p.mix.equity], ['Hybrid', p.mix.hybrid], ['Debt', p.mix.debt]] as const).filter(r => r[1] > 0).map(([k, w]) => ({ k, w, f: suggest(k, risk) }));
  const trail = rows.reduce((a, r) => a + r.w / 100 * r.f.trail, 0);
  return <><div className="toolbar"><button className="btn" onClick={back}>Back to the plan</button><button className="btn primary" onClick={() => print()}><Printer size={16} />Print or save as PDF</button></div>
    <article className="sheet"><header><span className="logo">{brand.initial}</span><div><b>{brand.firm}</b><small>{brand.tagline}</small></div><span>1 January 2027</span></header>
      <h1>{g.kind} plan for {name}</h1>
      <p>A SIP of <b>{rupees(g.sip)}</b> a month{g.stepUp > 0 && <>, rising {g.stepUp}% each year</>}, for <b>{g.years} years</b>. At an assumed {pct(p.rate)} a year it would reach about <b>{rupeesShort(p.end.value)}</b>, against a target of <b>{rupeesShort(p.target)}</b>{g.inflation && <> ({rupeesShort(g.target)} in today's money)</>}.</p>
      {p.end.value < p.target && <p className="notice">This plan falls {rupeesShort(p.target - p.end.value)} short. Starting at {rupees(p.need)} a month would meet the target.</p>}
      <h2>Suggested split</h2><div className="table-wrap"><table><thead><tr><th>Type</th><th>Example scheme (fictional)</th><th className="num">Share</th><th className="num">Each month</th></tr></thead><tbody>{rows.map(r => <tr key={r.k}><td>{r.k}</td><td>{r.f.name}</td><td className="num">{r.w}%</td><td className="num">{rupees(g.sip * r.w / 100)}</td></tr>)}</tbody></table></div>
      <h2>How it could grow</h2>{chart}
      <h2>What this assumes</h2><ul><li>Equity returns {pct(ASSUMED.equity, 0)} a year, hybrid {pct(ASSUMED.hybrid, 0)} and debt {pct(ASSUMED.debt)}. Real returns will move up and down, and could be lower.</li>{g.inflation && <li>Prices rise {pct(ASSUMED.inflation, 0)} a year.</li>}<li>Every SIP is paid on time, and nothing is withdrawn early. Tax is not included.</li><li>The split follows {name}'s {risk.toLowerCase()} risk profile and the years left.</li></ul>
      <p className="legal"><b>Commission:</b> {brand.firm} would earn trail commission from the fund houses, about {trail.toFixed(2)}% a year on this split.<br /><b>Risk:</b> Mutual fund investments are subject to market risks. Read all scheme related documents carefully. Past performance does not guarantee future returns. This is a demo with made-up funds and is not investment advice.</p>
    </article></>;
}
