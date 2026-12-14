import { createContext, useEffect, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import * as authService from './authService.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  // On attend la réponse du serveur avant de décider s'il faut rediriger vers la connexion.
  useEffect(() => {
    if (status !== 'loading') return;
    const controller = new AbortController();
    authService.restoreSession(controller.signal).then((account) => {
      if (controller.signal.aborted) return;
      setUser(account);
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [status]);

  useEffect(() => {
    const clearSession = () => setUser(null);
    window.addEventListener('gsb:unauthorized', clearSession);
    return () => window.removeEventListener('gsb:unauthorized', clearSession);
  }, []);

  async function login(email, password) {
    const account = await authService.login(email, password);
    setUser(account);
    return account;
  }

  // Si une déconnexion intervient pendant l'enregistrement, sa réponse ne doit pas rouvrir l'espace.
  function refreshAccount(account) {
    setUser((current) => current && current.id === account.id ? account : current);
  }

  async function changePassword(currentPassword, newPassword) {
    refreshAccount(await authService.changePassword(currentPassword, newPassword));
  }

  async function updateProfile(fields) {
    refreshAccount(await authService.updateProfile(fields));
  }

  async function logout() {
    try {
      await authService.logout();
      setUser(null);
      return true;
    } catch {
      return false;
    }
  }

  if (status === 'loading') return <p className="page-state" role="status">Vérification de la session…</p>;
  if (status === 'error') {
    return (
      <main className="page-state page-state--error">
        <p role="alert">Impossible de vérifier la session. Vérifiez la connexion au serveur.</p>
        <Button onClick={() => setStatus('loading')}>Réessayer</Button>
      </main>
    );
  }
  return (
    <AuthContext.Provider value={{ user, login, logout, changePassword, updateProfile, refreshAccount }}>
      {children}
    </AuthContext.Provider>
  );
}
