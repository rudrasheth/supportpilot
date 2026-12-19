import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { applyTheme, getInitialTheme } from './lib/theme.js';
import './styles/tokens.css';
import './styles/base.css';

// Before the first render, so a night-shift user never sees a flash of the day theme.
applyTheme(getInitialTheme());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
