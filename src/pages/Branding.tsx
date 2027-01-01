import { useState } from 'react';
import { CLIENTS, schemeById, summary } from '../data.ts';
import { pct, rupees } from '../finance.ts';
import { DEFAULT_BRAND, useStore } from '../store.tsx';
import { Card, Field, Page } from '../ui.tsx';

const COLOURS = ['#2f2b7a', '#0f5c5a', '#7a1f3d', '#1f4e8c', '#8a4b12', '#23272f'];
export function Branding() {
  const { state, update, reset } = useStore(), b = state.brand, [preview, setPreview] = useState(true), [sure, setSure] = useState(false);
  const put = (x: Partial<typeof b>) => update(s => ({ ...s, brand: { ...s.brand, ...x } })), c = CLIENTS[0], s = summary(c), gain = s.aum - s.invested;
  return <Page title="Branding" sub="Your clients see your firm, not ours. Changes apply everywhere straight away.">
    <div className="grid half">
      <Card title="Your firm"><div className="form">
        <Field label="Firm name"><input maxLength={28} value={b.firm} onChange={e => put({ firm: e.target.value })} /></Field><Field label="Tagline"><input maxLength={40} value={b.tagline} onChange={e => put({ tagline: e.target.value })} /></Field>
        <Field label="Logo initial"><input maxLength={2} value={b.initial} onChange={e => put({ initial: e.target.value.toUpperCase() })} /></Field>
        <div className="field"><span>Main colour</span><div className="swatches">{COLOURS.map(x => <button key={x} aria-label={`Use colour ${x}`} aria-pressed={b.colour === x} style={{ background: x }} onClick={() => put({ colour: x })} />)}<input type="color" aria-label="Pick any colour" value={b.colour} onChange={e => put({ colour: e.target.value })} /></div></div>
        <label className="check"><input type="checkbox" checked={preview} onChange={e => setPreview(e.target.checked)} />Client app preview</label>
        <div className="actions"><button className="btn" onClick={() => put(DEFAULT_BRAND)}>Use the original look</button>{sure ? <button className="btn danger" onClick={() => { reset(); setSure(false); }}>Yes, clear everything I added</button> : <button className="btn" onClick={() => setSure(true)}>Reset the demo</button>}</div>
      </div></Card>
      {preview && <div className="phone-wrap"><div className="phone" aria-label="Client app preview"><div className="phone-top"><span className="logo">{b.initial}</span><div><b>{b.firm}</b><small>{b.tagline}</small></div></div>
        <div className="phone-hero"><small>Hello {c.name.split(' ')[0]}, your investments are worth</small><b>{rupees(s.aum)}</b><small>{gain >= 0 ? 'Up' : 'Down'} {rupees(Math.abs(gain))} ({pct(Math.abs(gain / s.invested))}) on {rupees(s.invested)}</small></div>
        <h3>Your funds</h3><ul className="rows tight">{s.holdings.slice(0, 3).map(h => <li key={h.scheme.id}><div>{h.scheme.name}</div><b>{rupees(h.value)}</b></li>)}</ul>
        <h3>Your SIPs</h3><ul className="rows tight">{s.activeSips.map(x => <li key={x.schemeId}><div>{schemeById.get(x.schemeId)!.category}<small>Day {x.day} of each month</small></div><b>{rupees(x.amount)}</b></li>)}</ul></div></div>}
    </div>
  </Page>;
}
