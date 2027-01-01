import { useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { go } from '../App.tsx';
import { Donut } from '../charts.tsx';
import { EQUITY_RANGE, monthLabel, schemeById, summary, TODAY, type Client, type Holding, type Risk } from '../data.ts';
import { pct, rupees, rupeesShort } from '../finance.ts';
import { newClient, uid, useStore } from '../store.tsx';
import { Card, Dialog, Empty, Field, MIX, Page, Signed, Table } from '../ui.tsx';

export const contactText = (c: Client) => c.lastContact === 0 ? 'Today' : new Date(TODAY.getTime() - c.lastContact * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function Clients() {
  const { clients } = useStore(), [q, setQ] = useState(''), [risk, setRisk] = useState('All'), [adding, setAdding] = useState(false);
  const rows = clients.filter(c => (risk === 'All' || c.risk === risk) && (c.name + ' ' + c.city).toLowerCase().includes(q.trim().toLowerCase()));
  return <Page title="Clients" sub={`${rows.length} of ${clients.length} clients, ${rupeesShort(rows.reduce((a, c) => a + summary(c).aum, 0))} in total`} actions={<button className="btn primary" onClick={() => setAdding(true)}><Plus size={17} />Onboard client</button>}>
    <div className="filters"><label className="search"><Search size={17} /><input aria-label="Search clients" placeholder="Search by name or city" value={q} onChange={e => setQ(e.target.value)} /></label>
      <div className="chips" role="group" aria-label="Risk profile">{['All', 'Conservative', 'Moderate', 'Aggressive'].map(x => <button key={x} aria-pressed={risk === x} onClick={() => setRisk(x)}>{x}</button>)}</div></div>
    <Card className="flush"><Table<Client> rows={rows} id={c => c.id} onRow={c => go('clients/' + c.id)} first={{ key: 'aum', desc: true }} empty="No client matches. Try a shorter name or another risk profile." cols={[
      { key: 'name', head: 'Name', sort: c => c.name, cell: c => <><a href={`#/clients/${c.id}`}>{c.name}</a><small>{c.city}</small></> },
      { key: 'pan', head: 'PAN', cell: c => <span className="pan">{c.pan}</span> },
      { key: 'aum', head: 'AUM', num: true, sort: c => summary(c).aum, cell: c => rupees(summary(c).aum) },
      { key: 'sips', head: 'Active SIPs', num: true, sort: c => summary(c).activeSips.length, cell: c => summary(c).activeSips.length },
      { key: 'risk', head: 'Risk profile', sort: c => ['Conservative', 'Moderate', 'Aggressive'].indexOf(c.risk), cell: c => c.risk },
      { key: 'contact', head: 'Last contact', num: true, sort: c => -c.lastContact, cell: c => contactText(c) },
    ]} /></Card>
    {adding && <Onboard onClose={() => setAdding(false)} />}
  </Page>;
}

const STEPS = ['Personal', 'PAN', 'Bank', 'Nominee', 'Done'];
function Onboard({ onClose }: { onClose: () => void }) {
  const { update } = useStore(), [step, setStep] = useState(0), [done, setDone] = useState<Client | null>(null);
  const [f, setF] = useState({ name: '', city: '', risk: 'Moderate' as Risk, nominee: '', relation: 'Spouse' });
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) return setStep(step + 1);
    const c = newClient(f.name.trim(), f.city.trim(), f.risk, 'AB••••••4F');
    update(s => ({ ...s, added: [c, ...s.added] })); setDone(c); setStep(4);
  };
  return <Dialog title="Onboard client" onClose={onClose}>
    <p className="notice">Simulation. No real KYC. Please don't enter real personal details.</p>
    <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i < step ? 'past' : ''} aria-current={i === step ? 'step' : undefined}>{s}</li>)}</ol>
    {done ? <div className="success"><h3>{done.name} is on your client list</h3><p>Nothing was sent to a KYC agency or a bank. The next step would be a goal and a first order.</p>
      <div className="actions"><button className="btn" onClick={() => go('goals/' + done.id)}>Set a goal</button><button className="btn primary" onClick={() => go('clients/' + done.id)}>Open client</button></div></div>
      : <form onSubmit={next}>
        {step === 0 && <><Field label="Full name"><input required autoFocus pattern=".*\S.*" maxLength={60} value={f.name} onChange={set('name')} placeholder="Made-up name" /></Field><Field label="City"><input required pattern=".*\S.*" maxLength={40} value={f.city} onChange={set('city')} /></Field>
          <Field label="Risk profile"><select value={f.risk} onChange={set('risk')}><option>Conservative</option><option>Moderate</option><option>Aggressive</option></select></Field></>}
        {step === 1 && <Field label="PAN" hint="Filled with a sample, so no real PAN is needed. Only the masked form is kept."><input readOnly value="ABCDE1234F" /></Field>}
        {step === 2 && <><Field label="Account number" hint="Sample details. Nothing here is saved."><input readOnly value="000000001234" /></Field><Field label="IFSC"><input readOnly value="DEMO0000001" /></Field></>}
        {step === 3 && <><Field label="Nominee name"><input required autoFocus maxLength={60} value={f.nominee} onChange={set('nominee')} placeholder="Made-up name" /></Field><Field label="Relationship"><select value={f.relation} onChange={set('relation')}><option>Spouse</option><option>Child</option><option>Parent</option><option>Sibling</option></select></Field></>}
        <div className="actions end">{step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button>}<button className="btn primary">{step === 3 ? 'Finish simulation' : 'Continue'}</button></div>
      </form>}
  </Dialog>;
}

export function ClientDetail({ id }: { id: string }) {
  const { clientById, state, update } = useStore(), c = clientById(id);
  const [note, setNote] = useState(''), [edit, setEdit] = useState<string | null>(null), [task, setTask] = useState(''), [due, setDue] = useState('2027-01-08');
  if (!c) return <Page title="Client not found"><Empty>This client isn't on your list. <a href="#/clients">See all clients</a></Empty></Page>;
  const s = summary(c), notes = state.notes[id] ?? [], tasks = state.tasks[id] ?? [], [lo, hi] = EQUITY_RANGE[c.risk], off = s.aum > 0 && (s.mix.equity < lo || s.mix.equity > hi);
  const setNotes = (n: typeof notes) => update(x => ({ ...x, notes: { ...x.notes, [id]: n } })), setTasks = (t: typeof tasks) => update(x => ({ ...x, tasks: { ...x.tasks, [id]: t } }));
  const saveNote = (e: React.FormEvent) => { e.preventDefault(); if (!note.trim()) return;
    setNotes(edit ? notes.map(n => n.id === edit ? { ...n, text: note.trim() } : n) : [{ id: uid(), text: note.trim(), date: '1 Jan 2027' }, ...notes]); setNote(''); setEdit(null); };
  const gain = s.aum - s.invested;
  return <Page title={c.name} sub={<>{c.city}. {c.risk} risk. PAN <span className="pan">{c.pan}</span>. Last contact {contactText(c).toLowerCase() === 'today' ? 'today' : contactText(c)}.</>}
    actions={<><a className="btn" href={`#/reports/${id}`}>Report</a><a className="btn" href={`#/goals/${id}`}>Plan a goal</a><a className="btn primary" href={`#/orders/${id}`}>New order</a></>}>
    <div className="kpis"><div><span>Current value</span><b>{rupees(s.aum)}</b></div><div><span>Invested</span><b>{rupees(s.invested)}</b></div><div><span>Gain</span><b className={gain >= 0 ? 'up' : 'down'}>{rupees(gain)}</b>{s.invested > 0 && <small>{pct(gain / s.invested)} in total</small>}</div><div><span>Monthly SIP</span><b>{rupees(s.monthlySip)}</b></div></div>
    <div className="grid two-one">
      <Card title="Holdings" className="flush"><Table<Holding> rows={s.holdings} id={h => h.scheme.id} first={{ key: 'v', desc: true }} empty="No holdings yet. Place a simulated order or plan a goal." cols={[
        { key: 'n', head: 'Scheme', sort: h => h.scheme.name, cell: h => <><a href={`#/funds`}>{h.scheme.name}</a><small>{h.scheme.category}</small></> },
        { key: 'i', head: 'Invested', num: true, sort: h => h.invested, cell: h => rupees(h.invested) }, { key: 'v', head: 'Current value', num: true, sort: h => h.value, cell: h => rupees(h.value) },
        { key: 'x', head: 'XIRR', num: true, sort: h => h.xirr ?? -9, cell: h => <Signed n={h.xirr} text={h.xirr === null ? '' : pct(h.xirr)} /> }]} /></Card>
      <Card title="Asset mix">{s.aum ? <><Donut label="Asset mix" parts={[{ name: 'Equity', value: s.mix.equity, colour: MIX.equity }, { name: 'Debt', value: s.mix.debt, colour: MIX.debt }, { name: 'Cash', value: s.mix.cash, colour: MIX.cash }]} />
        <p className={off ? 'notice' : 'foot'}>{off ? `Outside the usual range. ${c.risk} suits ${lo} to ${hi}% equity.` : `Inside the ${lo} to ${hi}% equity range for ${c.risk.toLowerCase()} risk.`}</p></> : <Empty>Shown once the client holds a fund.</Empty>}</Card>
      <Card title="SIPs">{c.sips.length ? <ul className="rows">{c.sips.map(x => <li key={x.schemeId}><div>{schemeById.get(x.schemeId)!.name}<small>{x.stopped === null ? `Day ${x.day} of each month, since ${monthLabel(x.start)}` : `Stopped in ${monthLabel(x.stopped)}`}</small></div><b className={x.stopped === null ? '' : 'muted'}>{rupees(x.amount)}</b></li>)}</ul> : <Empty>No SIPs yet.</Empty>}</Card>
      <Card title="Tasks"><ul className="tasks">{tasks.map(t => <li key={t.id}><label><input type="checkbox" checked={t.done} onChange={() => setTasks(tasks.map(x => x.id === t.id ? { ...x, done: !x.done } : x))} /><span className={t.done ? 'done' : ''}>{t.text}<small>Due {new Date(t.due + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small></span></label><button className="icon" aria-label={`Delete task: ${t.text}`} onClick={() => setTasks(tasks.filter(x => x.id !== t.id))}><Trash2 size={15} /></button></li>)}</ul>
        <form className="inline" onSubmit={e => { e.preventDefault(); if (!task.trim()) return; setTasks([...tasks, { id: uid(), text: task.trim(), due, done: false }]); setTask(''); }}><input aria-label="New task" placeholder="Add a task" value={task} onChange={e => setTask(e.target.value)} /><input aria-label="Due date" type="date" required value={due} onChange={e => setDue(e.target.value)} /><button className="btn">Add</button></form></Card>
      <Card title="Notes" className="wide"><form className="inline" onSubmit={saveNote}><input aria-label="Note" placeholder="What did you discuss?" value={note} onChange={e => setNote(e.target.value)} /><button className="btn">{edit ? 'Save' : 'Add note'}</button></form>
        <ul className="rows">{notes.map(n => <li key={n.id}><div>{n.text}<small>{n.date}</small></div><button className="icon" aria-label="Edit note" onClick={() => { setEdit(n.id); setNote(n.text); }}><Pencil size={15} /></button><button className="icon" aria-label="Delete note" onClick={() => { setNotes(notes.filter(x => x.id !== n.id)); if (edit === n.id) { setEdit(null); setNote(''); } }}><Trash2 size={15} /></button></li>)}</ul></Card>
    </div>
  </Page>;
}
