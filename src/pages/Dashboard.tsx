import { useMemo } from 'react';
import { Cake, CalendarClock, Check, MessageSquare } from 'lucide-react';
import { LineChart } from '../charts.tsx';
import { aumHistory, callList, LAST, monthLabel, schemeById, summary, TODAY } from '../data.ts';
import { pct, rupees, rupeesShort } from '../finance.ts';
import { useStore } from '../store.tsx';
import { Card, Empty, Page } from '../ui.tsx';

export function Dashboard() {
  const { clients, state, update } = useStore();
  const d = useMemo(() => {
    const all = clients.map(c => ({ c, s: summary(c) })), sum = (f: (x: typeof all[0]) => number) => all.reduce((a, x) => a + f(x), 0);
    const sips = clients.flatMap(c => c.sips.map(s => ({ c, s }))), day = TODAY.getDate();
    return {
      aum: sum(x => x.s.aum), sip: sum(x => x.s.monthlySip), trail: sum(x => x.s.trail), active: all.filter(x => x.s.aum > 0).length, history: aumHistory(clients),
      started: sips.filter(x => x.s.start === LAST), stopped: sips.filter(x => x.s.stopped === LAST),
      due: sips.filter(x => x.s.stopped === null && x.s.day >= day && x.s.day < day + 7).sort((a, b) => a.s.day - b.s.day),
      birthdays: clients.filter(c => !c.isNew && c.birthMonth === TODAY.getMonth() && c.birthDay >= day && c.birthDay < day + 7),
      recent: all.filter(x => x.s.aum && x.c.lastContact <= 4).slice(0, 3),
    };
  }, [clients]);
  const calls = useMemo(() => callList(clients, state.contacted), [clients, state.contacted]);
  const growth = d.aum / d.history[0].value - 1, total = (a: { s: { amount: number } }[]) => a.reduce((x, y) => x + y.s.amount, 0);
  const byDay = [...new Set(d.due.map(x => x.s.day))].map(day => ({ day, list: d.due.filter(x => x.s.day === day) }));
  return <Page title="My business" sub="Friday, 1 January 2027. Fund prices as of 31 December 2026.">
    <div className="kpis">
      <div><span>Total AUM</span><b>{rupeesShort(d.aum)}</b><small>Up {pct(growth, 0)} in 12 months, including new money</small></div>
      <div><span>Monthly SIP inflow</span><b>{rupeesShort(d.sip)}</b><small>From {clients.reduce((a, c) => a + summary(c).activeSips.length, 0)} active SIPs</small></div>
      <div><span>Active clients</span><b>{d.active}</b><small>{rupeesShort(d.aum / d.active)} each on average</small></div>
      <div><span>Trail commission this month</span><b>{rupees(d.trail)}</b><small>{(d.trail * 12 / d.aum * 100).toFixed(2)}% of AUM a year</small></div>
    </div>
    <div className="grid two-one">
      <Card title="Call these clients first" right={<span className="muted">{calls.length} need a call</span>}>
        {calls.length ? <ul className="calls">{calls.slice(0, 5).map(n => <li key={n.client.id}>
          <div><a href={`#/clients/${n.client.id}`}>{n.client.name}</a><p>{n.reasons.join('. ')}</p></div>
          <span className="stake">{rupeesShort(n.atStake)}</span>
          <button className="btn small" onClick={() => update(s => ({ ...s, contacted: { ...s.contacted, [n.client.id]: true } }))}><Check size={15} />Called</button></li>)}</ul> : <Empty>Everyone on today's list has been called.</Empty>}
        <p className="foot">Fixed rules, in this order: a SIP stopped in the last two months, a portfolio outside the client's risk range, then no contact for 150 days.</p>
      </Card>
      <Card title="SIP book">
        <dl className="pairs"><div><dt>Started in {monthLabel(LAST)}</dt><dd>{d.started.length} <small>{rupees(total(d.started))} a month</small></dd></div>
          <div><dt>Stopped in {monthLabel(LAST)}</dt><dd className={d.stopped.length ? 'down' : ''}>{d.stopped.length} <small>{rupees(total(d.stopped))} a month</small></dd></div>
          <div><dt>Debits in the next 7 days</dt><dd>{d.due.length} <small>{rupees(total(d.due))}</small></dd></div></dl>
        <ul className="days">{byDay.map(x => <li key={x.day}><b>{x.day} Jan</b><span>{x.list.length} SIPs</span><span>{rupees(total(x.list))}</span></li>)}</ul>
      </Card>
      <Card title="AUM, last 12 months"><LineChart label="Total AUM by month over the last 12 months" labels={d.history.map(h => h.label)} tips={d.history.map(h => h.full)} format={rupeesShort} zero series={[{ name: 'AUM', colour: 'var(--accent)', values: d.history.map(h => h.value), area: true }]} /></Card>
      <Card title="Client activity"><ul className="feed">
        {d.birthdays.slice(0, 3).map(c => <li key={c.id}><Cake size={17} /><span><a href={`#/clients/${c.id}`}>{c.name}</a> has a birthday on {c.birthDay} January</span></li>)}
        {d.due.slice(0, 3).map(({ c, s }) => <li key={c.id + s.schemeId}><CalendarClock size={17} /><span><a href={`#/clients/${c.id}`}>{c.name}</a>: {rupees(s.amount)} SIP due on {s.day} January, {schemeById.get(s.schemeId)!.name}</span></li>)}
        {d.recent.map(({ c }) => <li key={c.id}><MessageSquare size={17} /><span>Portfolio review with <a href={`#/clients/${c.id}`}>{c.name}</a>, {c.lastContact} days ago</span></li>)}
      </ul></Card>
    </div>
  </Page>;
}
