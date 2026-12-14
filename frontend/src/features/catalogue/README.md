# Catalogue (`features/catalogue`)

Les produits actifs et validés, avec recherche (F10), catégories (F08), filtres (F11) et tri.
Les trois rôles consultent les produits publiés. Seul un professionnel peut commander.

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
| `ProductCard.jsx` + `.css` | la carte d'un produit (prix HT et TTC, stock) ; elle mène à la page du produit |
| `ProductPage.jsx` + `.css` | la page détail `/catalogue/:id`, miniatures, grande image, disponibilité et prix |
| `ProductImage.jsx` + `.css` | la photo du produit, ou une image provisoire en attendant |
| `StockBadge.jsx` + `.css` | « En stock », « Plus que X en stock » ou « Rupture de stock » |
| `ProductCardSkeleton.jsx` + `.css` | la carte « fantôme » pendant le chargement |
| `useCatalogue.js` | charge le catalogue et suit son état (chargement, erreur, succès) |
| `useCatalogueFilters.js` | la logique de la recherche, des filtres et du tri |
| `useTilt.js` | incline une carte vers la souris |
| `productService.js` | charge le catalogue et les fiches par l’API Express |

La page lit aussi les filtres dans l'adresse : `/catalogue?categorie=2` ou `/catalogue?stock=1`.
Le menu et la page lisent les données depuis MySQL à chaque ouverture. Les filtres et le tri s’appliquent localement à la liste publiée.

Le serveur calcule le prix TTC et `src/utils/price.js` assure l’affichage en euros.

Les nouvelles galeries utilisent cinq visuels : présentation sur fond blanc, carte d’informations,
mise en situation, caractéristiques et tableau de repères. Les grandes images sont en WebP ;
les miniatures de 240 pixels évitent de télécharger les cinq grandes images pour afficher les boutons.
Les anciens fichiers sont conservés. Une rotation montrant un ancien emballage n’est pas mélangée à la nouvelle galerie.

Les sources et formats sont documentés dans `docs/visuels-catalogue.json`. Les 165 prompts des
33 séries intégrées sont conservés dans `docs/visuels/prompts/`, classés par dossier produit.

Pour vérifier les images du jeu de données initial, lancer `node scripts/verify-product-galleries.mjs` depuis `frontend/`. Les photos envoyées ensuite par les formulaires sont enregistrées dans la base par le serveur.
