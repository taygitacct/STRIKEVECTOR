import { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const BongoBossDesktopOverlay = lazy(() =>
  import('./components/BongoBossShell.tsx').then((m) => ({
    default: m.BongoBossDesktopOverlay,
  })),
);

const isBongoPetWindow =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('bongoPet') === '1';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    {isBongoPetWindow ? (
      <Suspense fallback={null}>
        <BongoBossDesktopOverlay />
      </Suspense>
    ) : (
      <App />
    )}
  </ErrorBoundary>,
);

if (
  import.meta.env.PROD &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
) {
  window.addEventListener(
    'load',
    () => {
      navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    },
    { once: true },
  );
}
