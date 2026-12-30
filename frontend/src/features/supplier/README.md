# Espace fournisseur (`features/supplier`)

Un fournisseur propose et suit SES produits (F28 à F30, F32). Réservé au rôle **Fournisseur**.

## Ordre de lecture : proposer un produit

Le chemin suivi quand un fournisseur propose un produit :

1. `SupplierProductsPage.jsx` : affiche ses produits et leur statut.
2. `SupplierProductFormPage.jsx` : ouvre le formulaire de proposition.
3. `../catalogue/ProductForm.jsx` : affiche les champs du produit.
4. `../catalogue/useProductForm.js` : vérifie les champs et la photo.
5. `../catalogue/productManagementService.js` : `saveProduct` envoie la proposition au serveur.

## Fichiers

| Fichier | Rôle |
|---|---|
| `SupplierProductsPage.jsx` | `/fournisseur/produits` : ses produits uniquement, avec le statut En attente / Accepté / Refusé et le motif d'un refus (F28, F32) |
| `SupplierProductFormPage.jsx` | `/fournisseur/produits/nouveau` (proposition avec image, F29) et `/:id` (modification, F30, et ajustement du stock) |
| `SupplierPages.css` | styles de ces pages |

Le formulaire (`ProductForm`) et les services (`productManagementService.js`) sont dans `features/catalogue/` : l'administrateur s'en sert aussi.

## À savoir
- Une proposition est créée **En attente** et n'apparaît au catalogue qu'une fois acceptée par un administrateur, si la fiche, le laboratoire et la catégorie sont actifs (RG15, F12 et F31).
- Modifier le nom, la description, le conditionnement, la catégorie, le prix, la TVA ou l'image remet le produit en attente (F30).
- Le stock s'ajuste avec un motif (`../admin/StockPanel.jsx`), sans nouvelle validation. Le serveur refuse le produit d'un autre laboratoire (RG14).
- Le serveur détermine le laboratoire grâce à la session. Le catalogue publié est commun mais les propositions privées et la modification des fiches sont réservées au laboratoire concerné et aux administrateurs.
- Le serveur valide les fichiers JPEG, PNG et WebP de 3 Mo et 20 mégapixels maximum. Il les convertit en WebP et conserve les images dans MySQL.
