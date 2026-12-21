import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/syne/latin-500';
import '@fontsource/syne/latin-700';
import '@fontsource/manrope/latin-400';
import '@fontsource/manrope/latin-500';
import '@fontsource/manrope/latin-700';
import App from './App';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
