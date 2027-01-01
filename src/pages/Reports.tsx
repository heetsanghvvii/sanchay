import { useState } from 'react';
import { Printer } from 'lucide-react';
import { LAST, monthLabel, replay, schemeById, summary, type Gain } from '../data.ts';
import { pct, rupees } from '../finance.ts';
import { useStore } from '../store.tsx';
import { Empty, Field, Page } from '../ui.tsx';

/** Equity-heavy funds turn long term after 12 months, mixed funds after 24. Debt-heavy funds bought since April 2023 are taxed at slab rate. */
export function gainType(g: Gain) {
  const eq = schemeById.get(g.schemeId)!.mix.equity, held = g.sold - g.bought;
  if (eq >= 65) return held > 12 ? 'Long term' : 'Short term';
  if (eq <= 35 && g.bought >= 16) return 'Slab rate';
  return held > 24 ? 'Long term' : 'Short term';
}

export function Reports({ clientId }: { clientId?: string }) {
  const { clients, clientById, state: { brand } } = useStore();
  const sold = clients.find(c => c.redemptions.length)?.id ?? clients[0].id;
  const [id, setId] = useState(clientId ?? sold), [kind, setKind] = useState<'Holdings' | 'Capital gains'>('Holdings');
  const c = clientById(id) ?? clients[0], s = summary(c);
  const groups = new Map<string, Gain & { type: string }>();
  for (const g of Object.keys(c.lots).flatMap(x => replay(c, x).gains).filter(g => g.sold >= 52 && g.sold <= LAST)) {
    const type = gainType(g), key = g.schemeId + type + g.sold, was = groups.get(key);
    groups.set(key, was ? { ...was, cost: was.cost + g.cost, proceeds: was.proceeds + g.proceeds, bought: Math.min(was.bought, g.bought) } : { ...g, type });
  }
  const gains = [...groups.values()], types = ['Short term', 'Long term', 'Slab rate'].map(t => ({ t, n: gains.filter(g => g.type === t).reduce((a, g) => a + g.proceeds - g.cost, 0) })).filter(x => gains.some(g => g.type === x.t));
  return <Page title="Reports" sub="Preview a client report, then print it or save it as a PDF." actions={<button className="btn primary" onClick={() => print()}><Printer size={16} />Print or save as PDF</button>}>
    <div className="filters"><Field label="Client"><select value={id} onChange={e => setId(e.target.value)}>{clients.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <div className="chips" role="group" aria-label="Report type">{(['Holdings', 'Capital gains'] as const).map(k => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div></div>
    <article className="sheet"><header><span className="logo">{brand.initial}</span><div><b>{brand.firm}</b><small>{brand.tagline}</small></div><span>1 January 2027</span></header>
      <h1>{kind} report</h1><p>{c.name}, PAN <span className="pan">{c.pan}</span>. {kind === 'Holdings' ? 'Values as of 31 December 2026.' : 'Units sold from April to December 2026.'}</p>
      {kind === 'Holdings' ? s.holdings.length ? <div className="table-wrap"><table><thead><tr><th>Scheme</th><th className="num">Units</th><th className="num">Invested</th><th className="num">Value</th><th className="num">XIRR</th></tr></thead><tbody>{s.holdings.map(h => <tr key={h.scheme.id}><td>{h.scheme.name}</td><td className="num">{h.units.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td><td className="num">{rupees(h.invested)}</td><td className="num">{rupees(h.value)}</td><td className="num">{h.xirr === null ? 'Under 1 yr' : pct(h.xirr)}</td></tr>)}</tbody><tfoot><tr><td>Total</td><td /><td className="num">{rupees(s.invested)}</td><td className="num">{rupees(s.aum)}</td><td /></tr></tfoot></table></div> : <Empty>This client has no holdings yet.</Empty>
        : gains.length ? <><div className="table-wrap"><table><thead><tr><th>Scheme</th><th>First bought</th><th>Sold</th><th className="num">Cost</th><th className="num">Sale value</th><th className="num">Gain</th><th>Type</th></tr></thead><tbody>{gains.map(g => <tr key={g.schemeId + g.type + g.sold}><td>{schemeById.get(g.schemeId)!.name}</td><td>{monthLabel(g.bought)}</td><td>{monthLabel(g.sold)}</td><td className="num">{rupees(g.cost)}</td><td className="num">{rupees(g.proceeds)}</td><td className="num">{rupees(g.proceeds - g.cost)}</td><td>{g.type}</td></tr>)}</tbody></table></div><dl className="pairs across">{types.map(x => <div key={x.t}><dt>{x.t}</dt><dd>{rupees(x.n)}</dd></div>)}</dl></>
          : <Empty>{c.name} sold no units in this period, so there are no gains to report.</Empty>}
      <p className="legal">Made-up figures for a demo. The oldest units are treated as sold first. Gain types follow simplified rules, so this is not a tax document. Mutual fund investments are subject to market risks.</p>
    </article>
  </Page>;
}
