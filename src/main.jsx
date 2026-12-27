import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth';
import { ViewProvider } from './i18n';
import './pwa';
import './fonts.css';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode><HashRouter><ViewProvider><AuthProvider><App /></AuthProvider></ViewProvider></HashRouter></React.StrictMode>
);
