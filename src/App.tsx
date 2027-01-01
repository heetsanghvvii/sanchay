import { useEffect, useState } from 'react';
import { BarChart3, FileText, Goal as GoalIcon, LayoutDashboard, Menu, Palette, ShoppingCart, Users } from 'lucide-react';
import { useStore } from './store.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { ClientDetail, Clients } from './pages/Clients.tsx';
import { Funds } from './pages/Funds.tsx';
import { Goals } from './pages/Goals.tsx';
import { Transactions } from './pages/Transactions.tsx';
import { Branding } from './pages/Branding.tsx';
import { Reports } from './pages/Reports.tsx';

const NAV = [
  ['', 'My business', LayoutDashboard], ['clients', 'Clients', Users], ['funds', 'Fund explorer', BarChart3], ['goals', 'Goals & proposals', GoalIcon],
  ['orders', 'Transactions', ShoppingCart], ['reports', 'Reports', FileText], ['branding', 'Branding', Palette],
] as const;
export const go = (path: string) => { location.hash = '/' + path; };

/** White or near-black, whichever reads better on the chosen colour. */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#15171c' : '#ffffff';
}

export function App() {
  const { state } = useStore(), { brand } = state;
  const read = () => location.hash.replace(/^#\/?/, '').split('/');
  const [[page, id], setRoute] = useState(read), [menu, setMenu] = useState(false);
  useEffect(() => { const f = () => { setRoute(read()); setMenu(false); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => {
    const s = document.documentElement.style, on = textOn(brand.colour);
    s.setProperty('--accent', brand.colour); s.setProperty('--on-accent', on);
    // A light brand colour can't carry text on white, so links fall back to ink.
    s.setProperty('--accent-text', on === '#ffffff' ? brand.colour : '#15171c');
  }, [brand.colour]);
  return <>
    <div className="banner">Demo prototype. Made-up data, no real transactions.</div>
    <div className="shell">
      <aside className={menu ? 'open' : ''}>
        <div className="brand"><span className="logo">{brand.initial}</span><div><b>{brand.firm}</b><small>{brand.tagline}</small></div>
          <button className="menu" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu(!menu)}><Menu size={20} /></button></div>
        <nav>{NAV.map(([path, name, Icon]) => <a key={path} href={'#/' + path} aria-current={page === path ? 'page' : undefined}><Icon size={18} />{name}{path === 'orders' && state.cart.length > 0 && <em>{state.cart.length}</em>}</a>)}</nav>
      </aside>
      <main>{page === 'clients' ? (id ? <ClientDetail key={id} id={id} /> : <Clients />) : page === 'funds' ? <Funds /> : page === 'goals' ? <Goals key={id ?? ''} clientId={id} />
        : page === 'orders' ? <Transactions key={id ?? ''} clientId={id} /> : page === 'reports' ? <Reports key={id ?? ''} clientId={id} /> : page === 'branding' ? <Branding /> : <Dashboard />}</main>
    </div>
  </>;
}
