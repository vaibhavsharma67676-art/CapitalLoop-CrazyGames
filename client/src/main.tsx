import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/board.css';
import './styles/responsive.css';
import './styles/animations.css';
import './styles/pages.css';
import './styles/premium-navy-theme.css';
import { App } from './App';
import { initCrazyGamesSdk, sdkLoadingStart } from './services/crazyGamesSdk';

// Queue loadingStart and initialize SDK v3 once in strict order
sdkLoadingStart();
void initCrazyGamesSdk();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
