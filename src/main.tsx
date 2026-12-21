/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Two self-hosted OFL families. Big Shoulders (a condensed American grotesque drawn for Chicago,
// with an optical-size axis) sets every heading, name and number; Public Sans (a plain, sturdy
// sans drawn for US public services) sets everything people read at length.
import '@fontsource-variable/big-shoulders/opsz.css';
import '@fontsource-variable/public-sans/wght.css';
import '@fontsource-variable/public-sans/wght-italic.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><App /></StrictMode>);
