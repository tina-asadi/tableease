import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import './css/base.css';
import './css/oldcss.css';
import './css/newcss.css';
import './css/landing.css';
import './css/home.css';
import './css/calm.css';
import './css/read.css';
import './css/extra.css';

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>
);
