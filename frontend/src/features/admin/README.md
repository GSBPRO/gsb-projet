# Espace administrateur (`features/admin`)

Tout ce que fait l'administrateur : commandes, produits, stock, validation, catégories et comptes (F01, F21 à F27, F31, F33).
Réservé au rôle **Administrateur** (`ProtectedRoute roles=…` dans `App.jsx`). Express vérifie les droits à chaque opération.

## Ordre de lecture : la gestion des comptes

Le chemin suivi quand un administrateur crée un compte :

1. `AdminAccountsPage.jsx` : affiche la liste des comptes et ouvre le formulaire.
2. `UserForm.jsx` : recueille les informations du compte et les fait vérifier.
3. `adminUserService.js` : `validateUser` vérifie les champs, puis `createUser` envoie la demande au serveur.

Pour les produits, le stock, la validation et les catégories, partir de la page concernée, puis lire `adminCatalogueService.js`. La page des commandes utilise `../orders/orderService.js`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `AdminOrdersPage.jsx` | `/admin/commandes` : toutes les commandes, filtre, changement de statut et de livraison (F24, F25, F36) |
| `AdminProductsPage.jsx` | `/admin/produits` : tous les produits avec leur stock, activer / désactiver, supprimer sans historique (F23, F27, F33) |
| `AdminProductFormPage.jsx` | `/admin/produits/nouveau` et `/admin/produits/:id` : création et modification (réutilise `catalogue/ProductForm`) |
| `StockPanel.jsx` | ajustement du stock avec motif et historique des mouvements (F26), aussi utilisé par `supplier` |
| `AdminValidationPage.jsx` | `/admin/validation` : accepter ou refuser (avec motif) les produits proposés par les fournisseurs (F31) |
| `AdminCategoriesPage.jsx` | `/admin/categories` : ajouter, renommer, désactiver (F22) |
| `AdminAccountsPage.jsx` + `UserForm.jsx` | `/admin/comptes` : créer, modifier, activer / désactiver un compte (F01, F21) |
| `AdminSuppliersPage.jsx` + `SupplierForm.jsx` | `/admin/laboratoires` : ajouter, modifier, activer / désactiver, supprimer un laboratoire partenaire |
| `adminSupplierService.js` | laboratoires partenaires |
| `adminCatalogueService.js` | suppression, validation, catégories |
| `adminUserService.js` | comptes utilisateurs |
| `validationTones.js` | couleur de la pastille selon le statut de validation (aussi utilisé par `supplier`) |
| `AdminPages.css` | styles communs aux pages admin |

## À savoir
- Le serveur contrôle les données, le rôle et la version de la proposition examinée. Les ajustements sont enregistrés avec leur motif et leur auteur au cours de la même transaction que le changement de stock.
- Un produit présent dans une commande ne peut pas être supprimé, seulement désactivé (F27).
- Une commande annulée est définitive et remet les produits en stock ; le stock baisse une seule fois, à la création de la commande (RG17).
- Désactiver un laboratoire retire ses produits du catalogue. Un laboratoire lié à un produit ou à un compte ne peut pas être supprimé.
- L'administrateur ne peut pas désactiver son propre compte.
- Le serveur stocke les mots de passe sous forme de hachages bcrypt (NF01).

## Données personnelles (RGPD)
| Donnée | Pourquoi | Combien de temps | Qui y accède |
|---|---|---|---|
| Nom, email, fonction des comptes | gérer les accès | pendant la vie du compte | administrateurs |
