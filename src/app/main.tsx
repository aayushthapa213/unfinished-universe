import { Profiler, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.css';
import { App } from './App';
import { boot } from './boot';
import { startIntroIfNeeded } from './intro';

declare global {
  interface Window {
    __uuRenders?: number;
  }
}
const countRender = () => {
  window.__uuRenders = (window.__uuRenders ?? 0) + 1;
};

const root = document.getElementById('root');
if (!root) throw new Error('#root missing');
if (import.meta.env.DEV && new URLSearchParams(location.search).has('scrolldemo')) {
  // Dev-only driver demo; removed from production builds.
  void import('./dev/ScrollDemo').then(({ ScrollDemo }) => createRoot(root).render(<ScrollDemo />));
} else {
  boot();
  startIntroIfNeeded();
  // Dev only: React commit count for the e2e "no render per frame" check. Production renders App directly.
  const counted = import.meta.env.DEV ? (
    <Profiler id="app" onRender={countRender}>
      <App />
    </Profiler>
  ) : (
    <App />
  );
  createRoot(root).render(<StrictMode>{counted}</StrictMode>);
}
