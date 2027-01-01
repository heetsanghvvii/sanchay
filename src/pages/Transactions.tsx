import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { schemeById, SCHEMES, summary } from '../data.ts';
import { rupees } from '../finance.ts';
import { uid, useStore, type OrderType, type PlacedOrder } from '../store.tsx';
import { Card, Empty, Field, Page, Table } from '../ui.tsx';

export function Transactions({ clientId }: { clientId?: string }) {
  const { state, clients, clientById, update } = useStore();
  const [client, setClient] = useState(clientId ?? clients[0].id), [type, setType] = useState<OrderType>('SIP'), [scheme, setScheme] = useState(''), [to, setTo] = useState(''), [amount, setAmount] = useState('5000');
  const [error, setError] = useState(''), [placed, setPlaced] = useState<PlacedOrder[] | null>(null);
  const held = summary(clientById(client) ?? clients[0]).holdings, selling = type === 'Redemption' || type === 'Switch';
  const options = selling ? held.map(h => h.scheme) : SCHEMES, from = options.some(s => s.id === scheme) ? scheme : options[0]?.id ?? '';
  const targets = SCHEMES.filter(s => s.id !== from), target = targets.some(s => s.id === to) ? to : targets[0].id;
  const who = (id: string) => clientById(id)?.name ?? 'Former demo client', what = (o: { schemeId: string; toSchemeId?: string }) => schemeById.get(o.schemeId)?.name + (o.toSchemeId ? ` to ${schemeById.get(o.toSchemeId)?.name}` : '');
  const add = (e: React.FormEvent) => {
    e.preventDefault(); const n = Number(amount);
    const inCart = state.cart.filter(o => o.clientId === client && o.schemeId === from && (o.type === 'Redemption' || o.type === 'Switch')).reduce((a, o) => a + o.amount, 0);
    const left = (held.find(h => h.scheme.id === from)?.value ?? 0) - inCart;
    if (!from) return setError('This client holds no funds, so there is nothing to sell or switch.');
    if (!(n >= 500)) return setError('Enter ₹500 or more.');
    if (selling && n > left) return setError(`Only ${rupees(Math.floor(left))} is available in this fund.`);
    setError(''); setPlaced(null);
    update(s => ({ ...s, cart: [...s.cart, { key: uid(), clientId: client, type, schemeId: from, toSchemeId: type === 'Switch' ? target : undefined, amount: n }] }));
  };
  const place = () => {
    const next = Math.max(1041, ...state.orders.map(o => Number(o.id.split('-')[1]) || 0)) + 1;
    const out = state.cart.map((o, i): PlacedOrder => ({ ...o, id: `DEMO-${next + i}`, date: '1 Jan 2027', status: 'Simulated' }));
    update(s => ({ ...s, cart: [], orders: [...[...out].reverse(), ...s.orders] })); setPlaced(out);
  };
  return <Page title="Transactions" sub="Build a cart for any client, review it, then place it as a simulation.">
    {placed && <div className="success card" role="status"><h3>Simulation complete. No real order was placed.</h3><p>Nothing went to an exchange, a fund house or a bank, and client holdings are unchanged. Demo order IDs: {placed.map(o => o.id).join(', ')}.</p></div>}
    <div className="grid half">
      <Card title="New order"><form className="form" onSubmit={add}>
        <div className="chips" role="group" aria-label="Order type">{(['SIP', 'Lumpsum', 'Redemption', 'Switch'] as const).map(t => <button type="button" key={t} aria-pressed={type === t} onClick={() => { setType(t); setError(''); }}>{t}</button>)}</div>
        <Field label="Client"><select value={client} onChange={e => { setClient(e.target.value); setError(''); }}>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label={type === 'Switch' ? 'From' : 'Scheme'}><select value={from} onChange={e => setScheme(e.target.value)}>{options.length ? options.map(s => <option key={s.id} value={s.id}>{s.name}</option>) : <option value="">No holdings</option>}</select></Field>
        {type === 'Switch' && <Field label="To"><select value={target} onChange={e => setTo(e.target.value)}>{targets.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
        <Field label={type === 'SIP' ? 'Amount each month' : 'Amount'} hint={selling && from ? `Holding worth ${rupees(held.find(h => h.scheme.id === from)?.value ?? 0)}` : undefined}><input type="number" inputMode="numeric" step="any" value={amount} onChange={e => setAmount(e.target.value)} /></Field>
        {error && <p className="error" role="alert">{error}</p>}<button className="btn">Add to cart</button></form></Card>
      <Card title={`Cart (${state.cart.length})`}>{state.cart.length ? <><ul className="rows">{state.cart.map(o => <li key={o.key}><div>{who(o.clientId)}<small>{o.type}, {what(o)}</small></div><b>{rupees(o.amount)}</b><button className="icon" aria-label={`Remove ${o.type} for ${who(o.clientId)}`} onClick={() => update(s => ({ ...s, cart: s.cart.filter(x => x.key !== o.key) }))}><Trash2 size={15} /></button></li>)}</ul>
        <p className="foot">Check the client, scheme and amount on each line. Placing is a simulation.</p><button className="btn primary" onClick={place}>Place orders</button></> : <Empty>Your cart is empty. Add an order to review it here.</Empty>}</Card>
    </div>
    <Card title="Order history" className="flush"><Table<PlacedOrder> rows={state.orders} id={o => o.id} cols={[
      { key: 'id', head: 'Order', cell: o => <span className="pan">{o.id}</span> }, { key: 'd', head: 'Date', cell: o => o.date }, { key: 'c', head: 'Client', sort: o => who(o.clientId), cell: o => who(o.clientId) },
      { key: 't', head: 'Type', sort: o => o.type, cell: o => <>{o.type}<small>{what(o)}</small></> }, { key: 'a', head: 'Amount', num: true, sort: o => o.amount, cell: o => rupees(o.amount) }, { key: 's', head: 'Status', cell: o => o.status }]} /></Card>
  </Page>;
}
