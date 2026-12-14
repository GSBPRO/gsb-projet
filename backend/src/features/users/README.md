# Gestion des comptes

Toutes les routes exigent le profil Administrateur. Le compte créé doit changer son mot de passe à la première connexion.

| Méthode et route | Données et résultat |
|---|---|
| `GET /api/admin/users` | Liste des comptes, filtres facultatifs `q`, `role` et `active`. |
| `POST /api/admin/users` | `firstName`, `lastName`, `email`, `role`, `temporaryPassword` et les champs propres au profil. |
| `PUT /api/admin/users/:id` | Informations du compte et profil. Impossible de changer son propre rôle. |
| `PATCH /api/admin/users/:id/active` | Booléen `active`. La désactivation ferme les sessions du compte. |
| `DELETE /api/admin/users/:id` | Suppression si aucun historique ne dépend du compte. Sinon, proposer la désactivation. |

Pour un professionnel, renseigner `profession` et `professionalNumber` (9 ou 11 chiffres). Pour un fournisseur, `supplierId` identifie un laboratoire actif de `GET /api/admin/suppliers`.

`userRoutes.js` contrôle le rôle. `userController.js` reçoit les requêtes. `userService.js` vérifie les dépendances, lance les transactions et journalise les opérations validées. `userRepository.js` exécute les requêtes MySQL. Les lectures de comptes et la révocation des sessions sont communes avec `../auth/authRepository.js`.
