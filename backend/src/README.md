# Organisation du code du back GSB

**Règle :** comme dans le front, ce qui sert à une seule fonctionnalité est rangé dans son dossier `features/…`.
Ce qui sert à plusieurs fonctionnalités est rangé à côté (`middlewares/`, `config/`, `errors/`).

## Ordre de lecture

1. `server.js` : démarre le serveur.
2. `app.js` : reçoit chaque demande et la dirige vers la bonne fonctionnalité.
3. [features/auth](features/auth/README.md) : connexion et session.
4. `middlewares/auth.js` : vérifie la session et le rôle.
5. [features/users](features/users/README.md) : gestion des comptes.
6. [features/catalogue](features/catalogue/README.md) : produits et stock.
7. [features/suppliers](features/suppliers/README.md) : laboratoires partenaires.
8. [features/orders](features/orders/README.md) : panier et commandes.

Chaque dossier détaille son ordre dans son `README.md`.

## Dossiers

| Dossier | Contenu |
|---|---|
| `features/health/` | vérifie que l'API et la base répondent |
| [features/auth](features/auth/README.md) | connexion, déconnexion, session, mot de passe et profil |
| [features/users](features/users/README.md) | gestion des comptes par l’administrateur |
| [features/catalogue](features/catalogue/README.md) | catégories, recherche, photos, stock, espace fournisseur et validation |
| [features/suppliers](features/suppliers/README.md) | gestion des laboratoires partenaires par l’administrateur |
| [features/orders](features/orders/README.md) | panier, commandes, paiement simulé, annulation et suivi de livraison |
| `middlewares/` | session et rôle (`auth.js`), origine autorisée (`checkOrigin.js`), adresse inconnue (`notFound.js`), erreurs en JSON (`errorHandler.js`) |
| `config/` | `.env` (`env.js`), connexion MySQL (`database.js`), journal (`logger.js`) |
| `errors/` | les erreurs prévues : statut, code, message (`HttpError.js`) |
| `app.js` | configure Express et branche les fonctionnalités |
| `server.js` | démarre le serveur et supprime les vieux journaux |

## Les couches (NF10)

Dans chaque fonctionnalité, **un fichier par couche**. Une requête les traverse dans cet ordre :

| Fichier | Rôle | Ne fait jamais |
|---|---|---|
| `xxxRoutes.js` | associe une URL et une méthode HTTP à ses middlewares et à son contrôleur | de logique |
| `xxxController.js` | lit la requête, vérifie les entrées, renvoie le JSON | de SQL |
| `xxxService.js` | applique les règles de gestion, ouvre les transactions | de lecture de `req` / `res` |
| `xxxRepository.js` | exécute les requêtes SQL paramétrées | de règle métier |

Une couche inutile n'est pas créée : `health` n'a ni service ni repository.

Dans chaque fichier, les imports sont toujours dans le même ordre :
bibliothèques → éléments d'autres dossiers du projet → fichiers du même dossier.
