# Laboratoires partenaires

L’administrateur crée, modifie, désactive ou supprime les laboratoires. Toutes les routes exigent le profil Administrateur. Un compte Fournisseur se crée ensuite dans [la gestion des comptes](../users/README.md), rattaché à un laboratoire actif.

## Ordre de lecture : la création d’un laboratoire

1. `supplierRoutes.js` : reçoit `POST /api/admin/suppliers`, vérifie la session et le rôle, puis appelle `create`.
2. `supplierController.js` : `create` transmet la demande au service, puis répond au navigateur.
3. `supplierService.js` : `createSupplier` fait vérifier les champs, enregistre et journalise l’opération.
4. `supplierValidation.js` : `readSupplier` contrôle les champs et retient les valeurs autorisées.
5. `supplierRepository.js` : `insertSupplier` écrit la ligne dans MySQL.

## Règles

- L’e-mail de contact est unique.
- Désactiver un laboratoire retire ses produits du catalogue sans rien supprimer.
- La suppression est refusée si un produit ou un compte dépend du laboratoire.
