import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { BirthProfileProvider } from './context/BirthProfileContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <ToastProvider>
      <LanguageProvider>
        <AuthProvider>
          <BirthProfileProvider>
            <App />
          </BirthProfileProvider>
        </AuthProvider>
      </LanguageProvider>
    </ToastProvider>
  </ErrorBoundary>
);
