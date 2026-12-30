# Soutenance GSB · De la proposition à la livraison

**Fil conducteur.** Un laboratoire propose un produit. GSB décide de sa publication. Un professionnel en commande deux exemplaires, puis suit la livraison. La démonstration montre comment les trois profils travaillent sur les mêmes données.

## Préparer la démonstration

Sur le poste de présentation, suivre le [guide d’installation](../README.md). Utiliser la version compilée servie par Express sur [localhost:3000](http://localhost:3000), avec MySQL en local et `FRONT_ORIGIN=http://localhost:3000`. Vérifier que [le contrôle de disponibilité](http://localhost:3000/api/health) indique `ok` pour le service et la base.

Préparer trois profils de navigateur distincts pour conserver trois sessions. Dans un même navigateur, les onglets partagent le cookie de connexion. Les comptes proviennent du [script de démonstration](../backend/scripts/creer-comptes-demo.js). Garder les mots de passe hors du dépôt et de la projection.

| Rôle | Identifiant | Point de départ |
|---|---|---|
| Fournisseur | marc.dubois@aster-demo.fr | Mes produits |
| Administrateur | admin@gsb-demo.fr | Validation |
| Professionnel | lina.martin@gsb-demo.fr | Catalogue |

## Déroulé proposé · 6 minutes

1. **Fournisseur · 1 min.** Cliquer sur **Proposer un produit**. Saisir « Sels Démo Aster », « Boîte de 10 sachets », une courte description, la catégorie « Produits pharmaceutiques », 10 € HT, une TVA fictive de 10 % et un stock de 5. Joindre [l’image locale](../frontend/public/produits/p04-sels-de-rehydratation/principal.webp). Envoyer puis montrer le statut **En attente**. Pour une répétition, ajouter un numéro au nom.
2. **Publication · 1 min.** Rechercher le produit dans le catalogue de Lina et constater son absence. Dans **Validation**, l’administrateur contrôle la proposition puis clique sur **Accepter**. Actualiser le catalogue de Lina. La fiche apparaît avec 5 unités et un prix de 11 € TTC.
3. **Achat · 2 min.** Partir d’un panier vide. Ajouter 2 unités et montrer 20 € HT, 2 € de TVA et 22 € TTC. Cliquer sur **Passer commande** et utiliser l’adresse fictive « 1 rue Exemple, 75001 Paris ». Simuler d’abord un échec du paiement. Vérifier que le panier est conservé. Décocher la simulation d’échec et valider. Relever la référence et retrouver le même achat dans **Mes commandes**.
4. **Stock et livraison · 1 min.** Avec le compte administrateur, vérifier dans **Produits** le stock de 3. Dans **Commandes**, rechercher la référence, ouvrir **Détail et historique**, choisir **Expédiée** et enregistrer. Actualiser la commande de Lina pour afficher le suivi. Passer à **Livrée**, enregistrer puis vérifier la dernière étape chez Lina.
5. **Explication technique · 1 min.** Montrer une fonction de [validation de commande](../backend/src/features/orders/orderService.js) et le [test de double validation](../backend/test/parcours.test.js). Relier ce code au résultat visible. Le stock est débité une fois et le panier est vidé dans la même transaction.

Si le jury demande la première connexion, utiliser le compte `paul.durand@gsb-demo.fr` tant que son mot de passe provisoire est encore actif, ou créer un nouveau professionnel de démonstration depuis **Comptes**.

## Prise de parole de Rezki pendant la publication

> Je m’occupe du catalogue. Je cherche « sels demo » sans accent. Lina ne voit pas encore la nouvelle fiche, car elle attend la décision de l’administrateur. Une fois la fiche acceptée, j’actualise la page et je relance la recherche. Je peux filtrer les produits en stock, ouvrir la fiche et vérifier le prix de 11 € TTC avant de passer au panier.

1. Dans [`CataloguePage.jsx`](../frontend/src/features/catalogue/CataloguePage.jsx), montrer comment la page réunit la recherche, les catégories et les cartes.
2. Ouvrir [`getCatalogue()`](../frontend/src/features/catalogue/productService.js). Cette fonction demande la liste au serveur avec `GET /api/catalogue`.
3. Montrer la condition [`PUBLISHED`](../backend/src/features/catalogue/catalogueRepository.js). Le serveur exige une fiche active et acceptée, une catégorie active et un laboratoire actif. C’est pourquoi Lina ne voyait pas encore la proposition.
4. Dans [`catalogueFilters.js`](../frontend/src/features/catalogue/catalogueFilters.js), montrer comment `normalize` retire les accents. Les filtres se combinent sur la liste reçue. Le tri utilise le prix TTC affiché.
5. Ouvrir [`ProductPage.jsx`](../frontend/src/features/catalogue/ProductPage.jsx) et montrer les miniatures, le prix et la quantité disponible. Revenir au catalogue. [`useCatalogueFilters.js`](../frontend/src/features/catalogue/useCatalogueFilters.js) conserve les critères dans l’adresse. Terminer en ajoutant deux unités au panier de Rayan.

## Onze questions possibles du jury

1. **Quel problème résout GSB ?** Une proposition de laboratoire, sa validation, les commandes et les stocks sont suivis dans la même application. Chaque intervenant retrouve les opérations qui le concernent.
2. **Pourquoi une API entre React et MySQL ?** React présente les écrans. Express identifie l’utilisateur, contrôle les droits et applique les règles métier. Les identifiants de connexion à MySQL restent sur le serveur.
3. **Comment le serveur reconnaît-il le compte ?** Après vérification du mot de passe avec bcrypt, il crée une session. Un cookie signé et HttpOnly relie le navigateur à cette session enregistrée dans MySQL.
4. **Qui peut consulter une commande ?** L’API limite la recherche au profil professionnel de la session. Une commande d’un autre client est introuvable. L’administrateur utilise une route dédiée pour consulter toutes les commandes.
5. **Pourquoi séparer panier et commande ?** Le panier est modifiable et suit les prix actuels. La ligne de commande conserve le nom, les prix et le taux appliqués lors de l’achat, même si la fiche change ensuite.
6. **Comment calculez-vous la TVA ?** Le serveur travaille en centimes et arrondit le TTC unitaire avant de multiplier par la quantité. Il additionne les écarts entre TTC et HT pour chaque taux de TVA.
7. **Que se passe-t-il lors d’un double clic ?** Le serveur verrouille le panier dans une transaction. La première validation le vide. La seconde retrouve un panier vide et ne crée aucune seconde commande.
8. **Que se passe-t-il si le stock devient insuffisant ?** La transaction échoue. Le stock et le panier sont conservés. Le professionnel peut ajuster les quantités avant de réessayer.
9. **Comment éviter un double remboursement du stock ?** L’administrateur peut annuler avant l’expédition. Le serveur verrouille la commande et lit son statut. Si elle est déjà annulée, il ne recrédite aucun produit.
10. **Que simulez-vous ?** Le paiement enregistre un résultat fictif et la livraison suit des étapes mises à jour par l’administrateur. La démonstration se déroule sans carte bancaire ni transporteur externe.
11. **Pourquoi désactiver un laboratoire au lieu de le supprimer ?** Ses produits et ses comptes y sont rattachés par des clés étrangères. La désactivation les retire du catalogue en gardant l’historique. MySQL refuse la suppression tant qu’un lien existe.

## Plan de secours local

- **Avant le passage**, conserver sur le PC les dépendances installées, le dossier `frontend/dist`, la configuration locale et une sauvegarde de la base de démonstration. Tester le parcours avec le réseau externe coupé.
- **Si la page ne s’ouvre plus**, vérifier MySQL, relancer `npm start` depuis `backend`, puis contrôler `/api/health`. En cas de perte de connexion, rouvrir les sessions.
- **Si la base est indisponible**, utiliser une restauration préparée sur une instance de secours, puis ajuster la configuration de l’API avant de la relancer. Consulter le [guide MySQL](../database/README.md).
- **Si le service reste indisponible**, ouvrir le [prototype HTML](maquettes/GSB_Canva_Prototype_interactif.html) en précisant au jury qu’il s’agit de la maquette. Présenter le code et les [résultats de recette](Recette.md) pour expliquer les traitements réalisés par le serveur.
