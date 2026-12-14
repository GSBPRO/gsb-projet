# Mon compte (`features/account`)

L'espace personnel, commun aux trois profils (professionnel, fournisseur, administrateur) : consulter et modifier ses informations (F05) et changer son mot de passe.

| Fichier | Rôle |
|---|---|
| `AccountPage.jsx` + `.css` | la page `/compte` : informations en lecture, formulaire de profil, changement de mot de passe |
| `useProfileForm.js` | la logique du formulaire de profil : valeurs, vérification, envoi |

Le formulaire de mot de passe (`PasswordForm`) vit dans `features/auth/` car il sert aussi à la première connexion.

## À savoir
- Chaque compte peut modifier son téléphone. Les professionnels de santé peuvent aussi modifier leur profession. L’API limite les champs acceptés selon le rôle.
- Pour changer son mot de passe, il faut redonner l'ancien.
- Le serveur enregistre les informations dans MySQL et hache le nouveau mot de passe avec bcrypt. Un changement révoque les autres sessions du compte.

## Données personnelles (RGPD)
| Donnée | Pourquoi | Combien de temps | Qui y accède |
|---|---|---|---|
| Téléphone, profession | joindre l'utilisateur, contexte professionnel | durée de vie du compte | l'utilisateur et l'administrateur |
