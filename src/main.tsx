import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource/marcellus/400.css';
import '@fontsource/barlow-semi-condensed/500.css';
import '@fontsource/barlow-semi-condensed/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/fight.css';
import './styles/gear.css';
import './styles/skills.css';
import './styles/collection.css';
import './styles/games.css';
import './styles/wide.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
