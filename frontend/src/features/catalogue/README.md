# Catalogue (`features/catalogue`)

Les produits actifs et validés, avec recherche (F10), catégories (F08), filtres (F11) et tri.
Les trois rôles consultent les produits publiés. Seul un professionnel peut commander.

## Ordre de lecture : le catalogue

Le chemin suivi quand un utilisateur ouvre le catalogue, puis un produit :

1. `CataloguePage.jsx` : assemble la page.
2. `useCatalogue.js` : lance le chargement des données.
3. `productService.js` : demande le catalogue au serveur.
4. `useCatalogueFilters.js` : lit la sélection dans l’adresse et l’applique avec `catalogueFilters.js`.
5. `ProductGrid.jsx` : affiche la grille.
6. `ProductCard.jsx` : affiche chaque produit.
7. `ProductPage.jsx` : affiche la fiche détaillée.

Pour créer ou modifier un produit, lire `ProductForm.jsx`, `useProductForm.js`, puis `productManagementService.js`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `productManagementService.js` | création, modification et liste de tous les produits (utilisé par l'admin et les fournisseurs) |
| `ProductForm.jsx` + `.css`, `useProductForm.js` | le formulaire produit, partagé par l'admin et le fournisseur |
| `imageUpload.js` | contrôle et aperçu du fichier avant envoi |
| `CataloguePage.jsx` + `.css` | la page : charge les données et assemble les morceaux ci-dessous |
| `CatalogueBanner.jsx` + `.css` | le bandeau glacé en haut de la page |
| `CatalogueMenu.jsx` + `.css` | le méga-menu qui se déplie sous l'onglet « Catalogue » de l'en-tête |
| `catalogueMenuCards.js` | construit les cartes du menu (une par catégorie + « En stock ») avec leur lien filtré |
| `CatalogueFilters.jsx` + `.css` | les filtres : laboratoire, uniquement en stock, tout effacer |
| `CatalogueToolbar.jsx` + `.css` | le titre, le nombre de produits, la recherche et le tri |
| `CategoryChips.jsx` + `.css` | les catégories en pastilles cliquables |
| `ProductGrid.jsx` + `.css` | la grille, et les états chargement / erreur / aucun résultat |
| `ProductCard.jsx` + `.css` | la carte d’un produit avec son prix TTC et une indication en cas de rupture |
| `ProductPage.jsx` + `.css` | la page détail `/catalogue/:id`, miniatures, grande image, disponibilité et prix |
| `ProductImage.jsx` + `.css` | la photo du produit, ou une image provisoire en attendant |
| `StockBadge.jsx` + `.css` | « En stock », « Plus que X en stock » ou « Rupture de stock » |
| `ProductCardSkeleton.jsx` + `.css` | la carte « fantôme » pendant le chargement |
| `useCatalogue.js` | charge le catalogue et suit son état (chargement, erreur, succès) |
| `catalogueFilters.js` | lecture et écriture des paramètres, recherche, filtres et tri |
| `useCatalogueFilters.js` | synchronise la sélection avec l’adresse du catalogue |
| `useTilt.js` | incline une carte vers la souris |
| `productService.js` | charge le catalogue et les fiches par l’API Express |

Le menu ouvre par exemple `/catalogue?categorie=2` ou `/catalogue?stock=1`. On peut combiner la recherche (`q`), la catégorie (`categorie`), le laboratoire (`laboratoire`), la disponibilité (`stock=1`) et le tri (`tri=price-asc`, `price-desc` ou `name`). La fiche reprend ces paramètres pour que le retour par le fil d’Ariane ou le navigateur restaure la sélection. « Effacer les filtres » revient à `/catalogue` et rétablit l’ordre initial.

Le menu et la page chargent les données publiées à chaque ouverture. Les filtres et le tri s’appliquent localement. Le tri par prix utilise le TTC affiché sur les cartes, y compris si les taux de TVA diffèrent.

Depuis `frontend/`, lancer `node --test test/catalogueFilters.test.js` pour vérifier la recherche, le tri, les paramètres du menu et la réinitialisation.

Le serveur calcule le prix TTC et `src/utils/price.js` assure l’affichage en euros.

Les nouvelles galeries utilisent cinq visuels : présentation sur fond blanc, carte d’informations,
mise en situation, caractéristiques et tableau de repères. Les grandes images sont en WebP ;
les miniatures de 240 pixels évitent de télécharger les cinq grandes images pour afficher les boutons.
Les galeries des produits 1 à 6 comptent quatre visuels : les avis clients inventés ont été retirés.
Les autres anciens fichiers sont conservés. Une rotation montrant un ancien emballage n’est pas mélangée à la nouvelle galerie.

Les sources et formats sont documentés dans `docs/visuels-catalogue.json`. Les 165 prompts des
33 séries intégrées sont conservés dans `docs/visuels/prompts/`, classés par dossier produit.

Pour vérifier les images du jeu de données initial, lancer `node scripts/verify-product-galleries.mjs` depuis `frontend/`. Les photos envoyées ensuite par les formulaires sont enregistrées dans la base par le serveur.
