import { useState } from 'react';
import { Info, Search } from 'lucide-react';
import { Donut, LineChart } from '../charts.tsx';
import { monthLabel, SCHEMES, SCORE_WEIGHTS, talkingPoints, type Scheme } from '../data.ts';
import { pct } from '../finance.ts';
import { Card, Dialog, MIX, Page, Table } from '../ui.tsx';

const nav = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PARTS = [['r3', '3-year return'], ['r5', '5-year return'], ['sharpe', 'Sharpe ratio (return for risk)'], ['cost', 'Low cost']] as const;

export function Funds() {
  const [q, setQ] = useState(''), [group, setGroup] = useState('All'), [cat, setCat] = useState('All'), [open, setOpen] = useState<Scheme | null>(null), [how, setHow] = useState(false);
  const cats = [...new Set(SCHEMES.filter(s => group === 'All' || s.group === group).map(s => s.category))];
  const rows = SCHEMES.filter(s => (group === 'All' || s.group === group) && (cat === 'All' || s.category === cat) && s.name.toLowerCase().includes(q.trim().toLowerCase()));
  return <Page title="Fund explorer" sub={`${rows.length} of ${SCHEMES.length} schemes. All fund houses are fictional.`} actions={<button className="btn" onClick={() => setHow(true)}><Info size={16} />How the score works</button>}>
    <div className="filters"><label className="search"><Search size={17} /><input aria-label="Search funds" placeholder="Search schemes" value={q} onChange={e => setQ(e.target.value)} /></label>
      <div className="chips" role="group" aria-label="Fund group">{['All', 'Equity', 'Hybrid', 'Debt'].map(x => <button key={x} aria-pressed={group === x} onClick={() => { setGroup(x); setCat('All'); }}>{x}</button>)}</div>
      <select aria-label="Category" value={cat} onChange={e => setCat(e.target.value)}><option value="All">All categories</option>{cats.map(c => <option key={c}>{c}</option>)}</select></div>
    <Card className="flush"><Table<Scheme> rows={rows} id={s => s.id} onRow={setOpen} first={{ key: 'score', desc: true }} empty="No scheme matches. Clear the search or pick another category." cols={[
      { key: 'name', head: 'Scheme', sort: s => s.name, cell: s => <><button className="link" onClick={() => setOpen(s)}>{s.name}</button><small>{s.category}</small></> },
      { key: 'score', head: 'Score', num: true, sort: s => s.score, cell: s => <span className="score"><i style={{ width: s.score * 0.4 }} />{s.score}</span> },
      { key: 'nav', head: 'NAV', num: true, sort: s => s.nav[60], cell: s => nav(s.nav[60]) },
      ...(['r1', 'r3', 'r5'] as const).map(k => ({ key: k, head: { r1: '1 yr', r3: '3 yr', r5: '5 yr' }[k], num: true, sort: (s: Scheme) => s[k], cell: (s: Scheme) => pct(s[k]) })),
      { key: 'sh', head: 'Sharpe', num: true, sort: s => s.sharpe, cell: s => s.sharpe.toFixed(2) }, { key: 'ex', head: 'Expense', num: true, sort: s => s.expense, cell: s => s.expense.toFixed(2) + '%' },
      { key: 'size', head: 'Fund AUM', num: true, sort: s => s.fundSize, cell: s => `₹${s.fundSize.toLocaleString('en-IN')} Cr` },
    ]} /></Card>
    {how && <Dialog title="How the score works" onClose={() => setHow(false)}><p>Each fund is ranked from 0 to 100 against others in its own group (equity, hybrid or debt). The four ranks are then weighted:</p>
      <ul className="rows">{PARTS.map(([k, n]) => <li key={k}><div>{n}</div><b>{SCORE_WEIGHTS[k] * 100}%</b></li>)}</ul>
      <p className="notice">The commission you earn is never part of the score.</p><p className="foot">The score sorts past numbers. It does not predict returns or say a fund suits a client. Liquid and gilt funds share the debt group, so compare them with care.</p></Dialog>}
    {open && <Detail f={open} onClose={() => setOpen(null)} />}
  </Page>;
}

function Detail({ f, onClose }: { f: Scheme; onClose: () => void }) {
  const t = talkingPoints(f), labels = f.nav.map((_, i) => String(2021 + Math.floor((11 + i) / 12)));
  return <Dialog side title={f.name} onClose={onClose}>
    <p className="muted">{f.category}. NAV {nav(f.nav[60])}. Score {f.score} out of 100.</p>
    <LineChart label={`NAV of ${f.name} over five years`} labels={labels} tips={f.nav.map((_, i) => monthLabel(i))} format={n => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: n < 100 ? 1 : 0 })} series={[{ name: 'NAV', colour: 'var(--accent)', values: f.nav, area: true }]} />
    <div className="points"><div><h3>Strengths</h3><ul>{t.good.map(x => <li key={x}>{x}</li>)}</ul></div><div><h3>Concerns</h3><ul>{t.bad.map(x => <li key={x}>{x}</li>)}</ul></div></div>
    <p className="foot">Written by fixed rules from the numbers on this page, not by AI.</p>
    <h3>What makes up the score</h3><ul className="bars">{PARTS.map(([k, n]) => <li key={k}><span>{n}</span><div><i style={{ width: f.parts[k] + '%' }} /></div><b>{Math.round(f.parts[k])}</b></li>)}</ul>
    <h3>Where the money is</h3><Donut label="Asset mix" parts={[{ name: 'Equity', value: f.mix.equity, colour: MIX.equity }, { name: 'Debt', value: f.mix.debt, colour: MIX.debt }, { name: 'Cash', value: f.mix.cash, colour: MIX.cash }]} />
    <h3>Top 10 holdings</h3><ul className="rows tight">{f.top.map(x => <li key={x.name}><div>{x.name}</div><b>{x.weight.toFixed(1)}%</b></li>)}</ul>
    <p className="notice">You earn about {f.trail.toFixed(2)}% a year in trail commission on this fund. Shown here so you can tell the client.</p>
  </Dialog>;
}
