import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';

// Minimal mount. The arena canvas and WebSocket transport arrive in WG-VIEWER.
const container = document.getElementById('root');
if (!container) {
  throw new Error('Wildgrid frontend: #root element missing from index.html');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
