import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Global error handlers preventing fatal unhandled crashes
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    console.warn('Global error handled safely:', event.error || event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    console.warn('Unhandled promise rejection handled safely:', event.reason);
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

