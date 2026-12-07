import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fraunces/latin-400';
import '@fontsource/fraunces/latin-600';
import '@fontsource/space-grotesk/latin-400';
import '@fontsource/space-grotesk/latin-500';
import '@fontsource/space-grotesk/latin-700';
import App from './App';
import './style.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
