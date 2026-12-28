import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/latin-400.css';
import '@fontsource/ibm-plex-sans-arabic/latin-600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Admin from './Admin.jsx';
import { startAnalytics } from './analytics.js';
import App from './App.jsx';
import './styles.css';

startAnalytics();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {location.pathname.startsWith('/admin') ? <Admin /> : <App />}
  </StrictMode>
);
