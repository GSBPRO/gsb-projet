# Connexion (`features/auth`)

Le serveur Express vérifie la connexion et conserve la session dans MySQL. Un cookie HttpOnly accompagne les requêtes. [Routes et règles de session](../../../../backend/src/features/auth/README.md)

## Ordre de lecture : la connexion

Le chemin suivi quand un utilisateur clique sur « Se connecter » :

1. `LoginPage.jsx` : affiche le formulaire.
2. `useLoginForm.js` : `handleSubmit` vérifie les champs avec `validators.js`, puis lance la connexion.
3. `useAuth.js` : donne accès à la fonction `login` du contexte.
4. `AuthContext.jsx` : `login` appelle le service, puis garde l’utilisateur connecté.
5. `authService.js` : envoie `POST /api/auth/login` au serveur.
6. `roles.js` : donne la page d’accueil du profil pour la redirection.
7. `ProtectedRoute.jsx` : contrôle l’accès à chaque page protégée.

Si le mot de passe est provisoire, la suite est `ChangePasswordPage.jsx`, `PasswordForm.jsx`, puis `usePasswordForm.js`.

## Fichiers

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
