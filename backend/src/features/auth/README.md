# Connexion et profil

L’API utilise `express-session` et la table `SESSION_UTILISATEUR` de la migration `002_sessions.sql`. La variable `SESSION_SECRET` signe le cookie. Générer sa valeur selon `backend/.env.example`.

## Ordre de lecture : la connexion

Le chemin suivi par la demande quand un utilisateur clique sur « Se connecter » :

1. `authRoutes.js` : reçoit `POST /api/auth/login`, limite les tentatives et appelle `login`.
2. `authController.js` : `login` organise les étapes, puis répond au navigateur.
3. `authService.js` : `authenticate` vérifie l’e-mail et le mot de passe avec bcrypt.
4. `authRepository.js` : `findCredentials` lit le compte dans MySQL, à la demande du service.
5. `session.js` : `startSession` crée la session, puis le navigateur reçoit le cookie.

Pour les demandes suivantes, `../../middlewares/auth.js` vérifie la session et le rôle. `validators.js` contrôle les données reçues et sert à plusieurs étapes.

## Fichiers

| Fichier | Responsabilité |
|---|---|
| `authRoutes.js` | Routes, limitation des tentatives et montage de la gestion des comptes |
| `authController.js` | Entrées HTTP, renouvellement de session et réponses JSON |
| `authService.js` | Vérification bcrypt, changement obligatoire du mot de passe, profil |
| `authRepository.js` | Lecture des profils, modification du mot de passe et révocation |
| `session.js` | Cookie HttpOnly et SameSite Strict valable huit heures, stockage MySQL de la session |
| `validators.js` | Champs autorisés et formats des profils, comptes et mots de passe |
| `../../middlewares/auth.js` | Lecture du compte actif et contrôles du rôle et du mot de passe provisoire |

| Méthode et route | Accès et données |
|---|---|
| `POST /api/auth/login` | `email`, `password`. Renvoie le profil et initialise la session. |
| `GET /api/auth/session` | Renvoie `{ user }` au démarrage du front, avec `user` à `null` en l’absence de session. |
| `GET /api/auth/me` | Session valide. Renvoie aussi le profil pendant la première connexion. |
| `PUT /api/auth/password` | Session valide. Exige `currentPassword` et `newPassword`. Ferme les autres sessions. |
| `POST /api/auth/logout` | Ferme la session et expire le cookie. |
| `GET /api/me` | Compte actif ayant remplacé son mot de passe initial. |
| `PUT /api/me` | Même accès. Seuls `phone` et, pour les professionnels, `profession` peuvent changer. |

Le changement du mot de passe, la désactivation du compte ou le changement de rôle révoquent les sessions existantes. La version du compte empêche une connexion déjà en cours de rétablir les anciens droits. Les sessions expirées sont ignorées à la lecture et purgées à la prochaine ouverture de session.
