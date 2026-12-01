import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { init } from './state/store';
import './styles.css';

init().finally(() => createRoot(document.getElementById('root')!).render(<App />));
