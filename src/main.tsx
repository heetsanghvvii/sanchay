import '@fontsource-variable/hanken-grotesk';
import './style.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { StoreProvider } from './store.tsx';

createRoot(document.getElementById('root')!).render(<StoreProvider><App /></StoreProvider>);
