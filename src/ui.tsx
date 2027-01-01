import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';

export const MIX = { equity: 'var(--accent)', hybrid: '#d98e2b', debt: '#2a9d8f', cash: '#b4bac6' };

export function Page({ title, sub, actions, children }: { title: string; sub?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return <section className="page"><header className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="actions">{actions}</div>}</header>{children}</section>;
}
export function Card({ title, right, children, className = '' }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return <div className={'card ' + className}>{title && <div className="card-head"><h2>{title}</h2>{right}</div>}{children}</div>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

export function Dialog({ title, onClose, children, side }: { title: string; onClose: () => void; children: ReactNode; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} className={side ? 'drawer' : 'modal'} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
    <div className="dialog-in"><div className="card-head"><h2>{title}</h2><button className="icon" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{children}</div>
  </dialog>;
}

export interface Col<T> { key: string; head: string; num?: boolean; sort?: (r: T) => number | string; cell: (r: T) => ReactNode }
export function Table<T>({ cols, rows, id, onRow, first, empty = 'Nothing here yet.' }: { cols: Col<T>[]; rows: T[]; id: (r: T) => string; onRow?: (r: T) => void; first?: { key: string; desc: boolean }; empty?: string }) {
  const [by, setBy] = useState(first ?? { key: '', desc: false });
  const col = cols.find(c => c.key === by.key);
  const sorted = col?.sort ? [...rows].sort((a, b) => { const x = col.sort!(a), y = col.sort!(b); return (x < y ? -1 : x > y ? 1 : 0) * (by.desc ? -1 : 1); }) : rows;
  if (!rows.length) return <Empty>{empty}</Empty>;
  return <div className="table-wrap"><table><thead><tr>{cols.map(c => <th key={c.key} className={c.num ? 'num' : ''} aria-sort={by.key === c.key && c.sort ? (by.desc ? 'descending' : 'ascending') : undefined}>
    {c.sort ? <button onClick={() => setBy({ key: c.key, desc: by.key === c.key ? !by.desc : !!c.num })}>{c.head}{by.key === c.key && (by.desc ? <ArrowDown size={13} /> : <ArrowUp size={13} />)}</button> : c.head}</th>)}</tr></thead>
    <tbody>{sorted.map(r => <tr key={id(r)} className={onRow ? 'click' : ''} onClick={onRow && (e => { if (!(e.target as HTMLElement).closest('a,button,input')) onRow(r); })}>{cols.map(c => <td key={c.key} className={c.num ? 'num' : ''}>{c.cell(r)}</td>)}</tr>)}</tbody></table></div>;
}
export const Signed = ({ n, text }: { n: number | null; text: string }) => n === null ? <span className="muted" title="Held for under a year, so a yearly rate would mislead">Under 1 yr</span> : <span className={n >= 0 ? 'up' : 'down'}>{text}</span>;
