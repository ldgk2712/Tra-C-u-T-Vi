import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-serif-display/wght.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import './index.css';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { ProfilesProvider } from './contexts/ProfilesContext';
import { ToastProvider } from './contexts/ToastContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <ProfilesProvider>
          <App />
        </ProfilesProvider>
      </AuthProvider>
    </ToastProvider>
  </StrictMode>,
);
