import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import './styles/base.css';
import './styles/panel.css';
import './styles/stage.css';
import App from './App.jsx';
import PresentView from './PresentView.jsx';
import { PRESENT_QUERY } from './lib/sync.js';

const isPresent = window.location.search.includes(PRESENT_QUERY);
document.body.classList.toggle('is-present', isPresent);
if (isPresent) document.title = 'Proyector · Cuenta regresiva';

createRoot(document.getElementById('root')).render(
  <StrictMode>{isPresent ? <PresentView /> : <App />}</StrictMode>,
);
