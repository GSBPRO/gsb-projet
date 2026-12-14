# Connexion (`features/auth`)

Le serveur Express vérifie la connexion et conserve la session dans MySQL. Un cookie HttpOnly accompagne les requêtes. [Routes et règles de session](../../../../backend/src/features/auth/README.md)

| Fichier | Rôle |
|---|---|
| `LoginPage.jsx` + `.css` | l'écran de connexion (formulaire, œil du mot de passe, bouton goutte) |
| `useLoginForm.js` | la logique du formulaire : valeurs, vérification, envoi, redirection |
| `validators.js` | vérifie les formats de l'e-mail, du mot de passe et du téléphone |
| `authService.js` | interroge l’API pour la session, le profil et le mot de passe |
| `roles.js` | les trois profils (Professionnel, Fournisseur, Administrateur), leur page d'accueil et leur libellé |
| `ChangePasswordPage.jsx` | la page de première connexion : mot de passe à changer avant tout (F04, RG04) |
| `PasswordForm.jsx` + `.css`, `usePasswordForm.js` | le formulaire de changement de mot de passe (aussi utilisé dans « Mon compte ») |
| `AuthContext.jsx` | garde l'utilisateur connecté pour toute l'application |
| `useAuth.js` | raccourci pour lire l'utilisateur connecté |
| `ProtectedRoute.jsx` | renvoie vers la connexion si on n'est pas connecté, vers le changement de mot de passe s'il est provisoire, vers son accueil si le profil ne convient pas |

Les comptes de démonstration sont créés par `npm run comptes-demo` depuis `backend/`. Le contexte React interroge `/api/auth/session` à chaque chargement. Une réponse 401 sur une route protégée ferme l’espace dans le navigateur.
