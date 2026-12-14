import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import LiquidBackground from '../../components/effects/LiquidBackground.jsx';
import Logo from '../../components/ui/Logo.jsx';
import { homePathFor } from './roles.js';
import PasswordForm from './PasswordForm.jsx';
import useAuth from './useAuth.js';
import './LoginPage.css';

// Page affichée à la première connexion : le mot de passe provisoire doit être changé avant tout (F04, RG04).
// Elle réutilise le décor de la connexion. Aucune autre page n'est accessible tant que ce n'est pas fait.
export default function ChangePasswordPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState(false);

  // Pas connecté : cette page n'a aucun sens, retour à la connexion.
  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  // Rien à changer (ou déjà fait) : on va à sa page d'accueil.
  if (!user.mustChangePassword) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  return (
    <div className="login">
      <LiquidBackground />
      <main className="login__content">
        <header className="login__header">
          <Logo />
          <p className="login__eyebrow">Première connexion</p>
          <h1 className="login__title">
            Choisissez votre
            <br />
            mot de passe.
          </h1>
        </header>
        {/* onDone : une fois le mot de passe changé, on envoie l'utilisateur sur la page d'accueil de son profil. */}
        <PasswordForm onDone={() => navigate(homePathFor(user.role), { replace: true })} submitLabel="Enregistrer et continuer" />
        <footer className="login__footer">
          {logoutError && <p className="login__error" role="alert">La déconnexion a échoué. Réessayez.</p>}
          <button
            type="button"
            className="login__link"
            onClick={async () => setLogoutError(!await logout())}
          >
            Se déconnecter
          </button>
        </footer>
      </main>
    </div>
  );
}
