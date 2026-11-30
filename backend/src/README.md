# Organisation du code du back GSB

**Règle :** comme dans le front, ce qui sert à une seule fonctionnalité est rangé dans son dossier `features/…`.
Ce qui sert à plusieurs fonctionnalités est rangé à côté (`middlewares/`, `config/`, `errors/`).

| Dossier | Contenu |
|---|---|
| `features/health/` | vérifie que l'API et la base répondent |
| `features/auth/` *(phase 3)* | connexion, déconnexion, session, mot de passe |
| `features/account/` *(phase 3)* | mon compte : le profil |
| `features/catalogue/` *(phase 4)* | catégories, recherche, fiches produit |
| `features/cart/` *(phase 5)* | le panier |
| `features/orders/` *(phase 6)* | les commandes et le paiement simulé |
| `features/admin/` *(phases 7 à 9)* | comptes, catalogue, stock, commandes |
| `features/supplier/` *(phase 10)* | les produits du fournisseur |
| `middlewares/` | origine autorisée (`checkOrigin.js`), adresse inconnue (`notFound.js`), erreurs en JSON (`errorHandler.js`) |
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
