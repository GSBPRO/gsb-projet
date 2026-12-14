# Espace fournisseur (`features/supplier`)

Un fournisseur propose et suit SES produits (F28 à F30, F32). Réservé au rôle **Fournisseur**.

| Fichier | Rôle |
|---|---|
| `SupplierProductsPage.jsx` | `/fournisseur/produits` : ses produits uniquement, avec le statut En attente / Accepté / Refusé et le motif d'un refus (F28, F32) |
| `SupplierProductFormPage.jsx` | `/fournisseur/produits/nouveau` (proposition avec image, F29) et `/:id` (modification, F30) |
| `SupplierPages.css` | styles de ces pages |

Le formulaire (`ProductForm`) et les services (`productManagementService.js`) sont dans `features/catalogue/` : l'administrateur s'en sert aussi.

## À savoir
- Une proposition est créée **En attente** et n'apparaît au catalogue qu'une fois acceptée par un administrateur, si la fiche, le laboratoire et la catégorie sont actifs (RG15, F12 et F31).
- Modifier le nom, la description, le conditionnement, la catégorie, le prix, la TVA ou l'image remet le produit en attente (F30).
- Le serveur détermine le laboratoire grâce à la session. Le catalogue publié est commun mais les propositions privées et la modification des fiches sont réservées au laboratoire concerné et aux administrateurs.
- Le serveur valide les fichiers JPEG, PNG et WebP de 3 Mo et 20 mégapixels maximum. Il les convertit en WebP et conserve les images dans MySQL.
