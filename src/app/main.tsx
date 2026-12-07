import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.css';
import { App } from './App';
import { boot } from './boot';

const root = document.getElementById('root');
if (!root) throw new Error('#root missing');
if (import.meta.env.DEV && new URLSearchParams(location.search).has('scrolldemo')) {
  // Dev-only driver demo; removed from production builds.
  void import('./dev/ScrollDemo').then(({ ScrollDemo }) => createRoot(root).render(<ScrollDemo />));
} else {
  boot();
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
