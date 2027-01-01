import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CLIENTS, type Client, type Risk } from './data.ts';

export type OrderType = 'SIP' | 'Lumpsum' | 'Redemption' | 'Switch';
export interface Order { key: string; clientId: string; type: OrderType; schemeId: string; toSchemeId?: string; amount: number }
export interface PlacedOrder extends Order { id: string; date: string; status: 'Simulated' | 'Demo: completed' | 'Demo: rejected' }
export interface Note { id: string; text: string; date: string }
export interface Task { id: string; text: string; due: string; done: boolean }
export interface Goal { id: string; clientId: string; kind: string; target: number; years: number; sip: number; stepUp: number; inflation: boolean }
export interface Brand { firm: string; tagline: string; colour: string; initial: string }

export interface State {
  brand: Brand; added: Client[]; notes: Record<string, Note[]>; tasks: Record<string, Task[]>;
  cart: Order[]; orders: PlacedOrder[]; goals: Goal[]; contacted: Record<string, boolean>;
}
export const DEFAULT_BRAND: Brand = { firm: 'Sanchay', tagline: 'Savings, looked after', colour: '#2f2b7a', initial: 'S' };
const START: State = {
  brand: DEFAULT_BRAND, added: [], cart: [], contacted: {},
  notes: { c1: [{ id: 'n1', text: 'Wants to keep two years of expenses in debt funds before her sabbatical.', date: '14 Aug 2026' }] },
  tasks: { c1: [{ id: 't1', text: 'Send the retirement proposal', due: '2027-01-08', done: false }], c2: [{ id: 't2', text: 'Ask about a top-up after his bonus', due: '2027-01-15', done: false }] },
  orders: [
    { key: 'o1', id: 'DEMO-1041', clientId: 'c2', type: 'SIP', schemeId: 'f13', amount: 5000, date: '28 Dec 2026', status: 'Demo: completed' },
    { key: 'o2', id: 'DEMO-1040', clientId: 'c5', type: 'Lumpsum', schemeId: 'f27', amount: 75000, date: '22 Dec 2026', status: 'Demo: completed' },
    { key: 'o3', id: 'DEMO-1039', clientId: 'c8', type: 'Redemption', schemeId: 'f33', amount: 40000, date: '17 Dec 2026', status: 'Demo: rejected' },
  ],
  goals: [{ id: 'g1', clientId: 'c1', kind: 'Retirement', target: 20000000, years: 18, sip: 25000, stepUp: 8, inflation: true }],
};
const KEY = 'sanchay-demo-v1';

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object' && saved.brand && Array.isArray(saved.orders)) return { ...START, ...saved };
  } catch { /* a damaged save falls back to the starting demo */ }
  return START;
}

interface Store { state: State; clients: Client[]; clientById: (id: string) => Client | undefined; update: (fn: (s: State) => State) => void; reset: () => void }
const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage is blocked: the demo still runs, it just won't be remembered */ } }, [state]);
  const value = useMemo<Store>(() => {
    const clients = [...state.added, ...CLIENTS];
    return { state, clients, clientById: id => clients.find(c => c.id === id), update: setState, reset: () => setState(START) };
  }, [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const uid = () => Math.random().toString(36).slice(2, 9);
export function newClient(name: string, city: string, risk: Risk, pan: string): Client {
  return { id: 'n' + uid(), name, city, risk, pan, birthDay: 0, birthMonth: 0, lastContact: 0, lots: {}, sips: [], redemptions: [], isNew: true };
}
