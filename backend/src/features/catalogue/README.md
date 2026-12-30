# Catalogue, fournisseurs et stock

Les trois profils connectés consultent les fiches publiées. Un produit publié est actif, accepté et rattaché à une catégorie et à un laboratoire actifs. Les ruptures restent visibles dans le catalogue. Le contrôle final du stock s’effectue au moment de la commande.

## Ordre de lecture : le catalogue

Le chemin suivi quand un utilisateur ouvre le catalogue :

1. `catalogueRoutes.js` : reçoit `GET /api/catalogue` et appelle `catalogue`. La session est déjà vérifiée dans `app.js`.
2. `catalogueController.js` : `catalogue` contrôle la recherche et les filtres, puis répond au navigateur.
3. `catalogueService.js` : `listProducts` rassemble les produits, les catégories et les laboratoires, puis calcule le prix TTC.
4. `catalogueRepository.js` : `products` lit les produits dans MySQL, à la demande du service.

Pour enregistrer un produit, deux fichiers s’ajoutent : `imageUpload.js` reçoit et convertit la photo, `productValidation.js` vérifie les champs.

## Fichiers

| Fichier | Responsabilité |
|---|---|
| `catalogueRoutes.js` | Associe les routes aux contrôleurs et limite les actions selon le rôle. |
| `catalogueController.js` | Lit les paramètres HTTP, la session et le fichier envoyé, puis construit les réponses. |
| `catalogueService.js` | Applique les règles du catalogue, calcule le prix TTC avec le module de commande et gère les transactions. |
| `catalogueRepository.js` | Exécute les requêtes MySQL paramétrées. |
| `productValidation.js` | Vérifie les champs et retient les valeurs modifiables. |
| `imageUpload.js` | Contrôle le fichier et réencode les pixels en WebP. |
| `productValidation.test.js` | Vérifie les rôles, les champs numériques et le traitement des photos. |

## Publication et modification

Le fournisseur propose un produit avec un fichier `image` au format JPEG, PNG ou WebP. Les formulaires utilisent `multipart/form-data`. La session détermine le laboratoire du fournisseur. Une modification de contenu ou un remplacement d’image entraîne un nouvel examen. La décision administrative porte sur la révision affichée. Un refus est motivé et visible par le fournisseur. Les formulaires signalent un conflit si la fiche a changé entre-temps.

La migration `003_catalogue.sql` ajoute le motif de refus et la version de fiche à `PRODUIT`. Elle ajoute aussi le contenu WebP à `IMAGE_PRODUIT`. Les photos envoyées sont limitées à 3 Mo et 20 mégapixels, puis réduites à 1 280 pixels de côté maximum. Le serveur lit l’image après contrôle des droits sur `GET /api/catalogue/images/:id`. Les images du jeu d’essai utilisent les fichiers fournis dans `frontend/public/produits`.

## Stock

L’administrateur ajuste tous les stocks. Le fournisseur ajuste ceux de son laboratoire, sans nouvelle validation de la fiche. Le produit d’un autre laboratoire répond « introuvable ».

Le formulaire transmet la variation, le motif et le stock observé. La transaction verrouille le produit, contrôle le stock courant et écrit le mouvement avec l’identifiant du compte connecté. Le stock après chaque mouvement se retrouve en soustrayant les variations plus récentes au stock actuel. Une commande, un panier ou un mouvement existant empêche la suppression du produit. L’administrateur peut le désactiver.

Depuis `backend/`, lancer `node --test src/features/catalogue/productValidation.test.js` pour les contrôles unitaires. Les parcours avec base de test figurent dans `test/parcours.test.js`.
