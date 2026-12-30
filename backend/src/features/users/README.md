# Gestion des comptes

Toutes les routes exigent le profil Administrateur. Le compte créé doit changer son mot de passe à la première connexion.

## Ordre de lecture : la création d’un compte

Le chemin suivi quand un administrateur crée un compte :

1. `userRoutes.js` : reçoit `POST /api/admin/users`, vérifie la session et le rôle Administrateur, puis appelle `create`.
2. `userController.js` : `create` transmet la demande au service, puis répond au navigateur.
3. `userService.js` : `createUser` vérifie les champs avec `../auth/validators.js`, hache le mot de passe provisoire avec bcrypt et ouvre la transaction.
4. `userRepository.js` : `insertUser` enregistre le compte dans MySQL, puis `insertProfessional` ajoute le profil si c’est un professionnel.

Ces routes sont branchées dans `../auth/authRoutes.js`. La modification, la désactivation et la suppression suivent le même ordre.

## Routes

| Méthode et route | Données et résultat |
|---|---|
| `GET /api/admin/users` | Liste des comptes, filtres facultatifs `q`, `role` et `active`. |
| `POST /api/admin/users` | `firstName`, `lastName`, `email`, `role`, `temporaryPassword` et les champs propres au profil. |
| `PUT /api/admin/users/:id` | Informations du compte et profil. Impossible de changer son propre rôle. |
| `PATCH /api/admin/users/:id/active` | Booléen `active`. La désactivation ferme les sessions du compte. |
| `DELETE /api/admin/users/:id` | Suppression si aucun historique ne dépend du compte. Sinon, proposer la désactivation. |

Pour un professionnel, renseigner `profession` et `professionalNumber` (9 ou 11 chiffres). Pour un fournisseur, `supplierId` identifie un laboratoire actif de `GET /api/admin/suppliers`.

`userRoutes.js` contrôle le rôle. `userController.js` reçoit les requêtes. `userService.js` vérifie les dépendances, lance les transactions et journalise les opérations validées. `userRepository.js` exécute les requêtes MySQL. Les lectures de comptes et la révocation des sessions sont communes avec `../auth/authRepository.js`.
