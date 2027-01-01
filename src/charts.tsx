import { useId, useState } from 'react';

export interface Series { name: string; colour: string; values: number[]; dashed?: boolean; area?: boolean }
interface LineProps { series: Series[]; labels: string[]; tips?: string[]; format: (n: number) => string; label: string; height?: number; zero?: boolean }

const nice = (span: number) => { const p = 10 ** Math.floor(Math.log10(span)), f = span / p; return (f < 1.5 ? 0.25 : f < 3 ? 0.5 : f < 7 ? 1 : 2) * p; };

export function LineChart({ series, labels, tips, format, label, height = 230, zero }: LineProps) {
  const [at, setAt] = useState<number | null>(null), id = useId();
  const W = 640, H = height, left = 74, right = 14, top = 12, bottom = 26;
  const all = series.flatMap(s => s.values), max0 = Math.max(...all), min0 = zero ? 0 : Math.min(...all);
  const step = nice(max0 - min0 || max0 || 1), min = zero ? 0 : Math.floor(min0 / step) * step, max = Math.ceil(max0 / step) * step;
  const n = labels.length, x = (i: number) => left + (i / (n - 1)) * (W - left - right), y = (v: number) => top + (1 - (v - min) / (max - min || 1)) * (H - top - bottom);
  const ticks: number[] = []; for (let v = min; v <= max + step / 2; v += step) ticks.push(v);
  const every = Math.ceil(n / 7);
  const path = (v: number[]) => v.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join('');
  return <div className="chart">
    {series.length > 1 && <div className="legend">{series.map(s => <span key={s.name}><i style={{ background: s.colour }} />{s.name}</span>)}</div>}
    <div className="chart-box">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}
        onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round((((e.clientX - b.left) / b.width) * W - left) / (W - left - right) * (n - 1))))); }}
        onPointerLeave={() => setAt(null)}>
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={series[0].colour} stopOpacity=".22" /><stop offset="1" stopColor={series[0].colour} stopOpacity="0" /></linearGradient></defs>
        {ticks.map(t => <g key={t}><line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className="grid" /><text x={left - 8} y={y(t) + 4} textAnchor="end">{format(t)}</text></g>)}
        {labels.map((l, i) => (i % every === 0) && <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : 'middle'}>{l}</text>)}
        {series.map(s => <g key={s.name}>
          {s.area && <path d={`${path(s.values)}L${x(n - 1)},${y(min)}L${x(0)},${y(min)}Z`} fill={`url(#${id})`} />}
          <path d={path(s.values)} fill="none" stroke={s.colour} strokeWidth="2.25" strokeLinejoin="round" strokeDasharray={s.dashed ? '5 5' : undefined} />
        </g>)}
        {at !== null && <g><line x1={x(at)} x2={x(at)} y1={top} y2={H - bottom} className="cursor" />{series.map(s => <circle key={s.name} cx={x(at)} cy={y(s.values[at])} r="4" fill={s.colour} stroke="#fff" strokeWidth="2" />)}</g>}
      </svg>
      {at !== null && <div className="tip" style={{ left: `${(x(at) / W) * 100}%`, transform: `translateX(${at > n / 2 ? '-108%' : '8%'})` }}>
        <b>{(tips ?? labels)[at]}</b>{series.map(s => <span key={s.name}>{series.length > 1 && s.name + ': '}{format(s.values[at])}</span>)}
      </div>}
    </div>
  </div>;
}

export function Donut({ parts, label }: { parts: { name: string; value: number; colour: string }[]; label: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1, R = 42, C = 2 * Math.PI * R; let off = 0;
  const shown = parts.filter(p => p.value / total >= 0.005);
  return <div className="donut">
    <svg viewBox="0 0 110 110" role="img" aria-label={`${label}: ${shown.map(p => `${p.name} ${Math.round(p.value / total * 100)}%`).join(', ')}`}>
      {shown.map(p => { const len = p.value / total * C, el = <circle key={p.name} cx="55" cy="55" r={R} fill="none" stroke={p.colour} strokeWidth="15" strokeDasharray={`${Math.max(0, len - (shown.length > 1 ? 1.5 : 0))} ${C}`} strokeDashoffset={-off} transform="rotate(-90 55 55)" />; off += len; return el; })}
    </svg>
    <ul>{shown.map(p => <li key={p.name}><i style={{ background: p.colour }} />{p.name}<b>{Math.round(p.value / total * 100)}%</b></li>)}</ul>
  </div>;
}
