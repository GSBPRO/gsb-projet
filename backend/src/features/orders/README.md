# Panier, commandes et livraison

Les contrôleurs utilisent le compte authentifié par la session. Le panier et l’historique d’un professionnel sont sélectionnés par son identifiant de profil.

## Ordre de lecture : passer une commande

Le chemin suivi quand un professionnel valide sa commande :

1. `orderRoutes.js` : reçoit `POST /api/orders`, vérifie le rôle Professionnel et appelle `createOrder`.
2. `orderController.js` : `createOrder` transmet la demande au service, puis répond au navigateur.
3. `orderService.js` : `createOrder` organise toutes les étapes dans une seule transaction.
4. `orderRules.js` : `validateCheckout` vérifie l’adresse et les champs reçus.
5. `cartRepository.js` : verrouille et lit le panier dans MySQL.
6. `cartService.js` : `describeCart` prépare les lignes du panier et ses totaux.
7. `price.js` : calcule les prix TTC et les totaux.
8. `orderRepository.js` : enregistre la commande, le stock, le paiement simulé et la livraison.

Pour le panier seul, l’ordre est plus court : `orderRoutes.js`, `orderController.js`, `cartService.js`, puis `cartRepository.js`.

## Fichiers

| Fichier | Responsabilité |
|---|---|
| `orderRoutes.js`, `orderController.js` | Définir les routes, les rôles et les paramètres acceptés |
| `cartService.js`, `cartRepository.js` | Relire les prix et les stocks, gérer le panier persistant, verrouiller ses écritures |
| `price.js` | Calculer le TTC unitaire puis les totaux en centimes |
| `orderService.js`, `orderRepository.js` | Enregistrer l’achat, les lignes, les mouvements, le paiement simulé, la livraison et l’historique |
| `orderRules.js`, `orderRules.test.js` | Vérifier les entrées et les transitions, tester les règles et les montants |

## Parcours professionnel

- `GET /api/cart` fournit les lignes, les totaux et l’empreinte `cartVersion`. `DELETE /api/cart` vide le panier.
- Sur `/api/cart/items/:productId`, `POST` ajoute une quantité, `PUT` définit la quantité et `DELETE` supprime la ligne. Les deux premières opérations reçoivent par exemple `{"quantity":2}`. `POST /api/cart/adjust-stock` ramène les lignes au stock disponible.
- `POST /api/orders` reçoit `address` et, facultativement, `simulateFailure` et `cartVersion`. L’interface transmet l’empreinte du récapitulatif. Une modification du panier ou du prix déclenche une nouvelle lecture avant validation.
- `GET /api/orders` et `GET /api/orders/:orderId` fournissent les commandes du professionnel. Une commande d’un autre client renvoie 404.

La validation verrouille le panier et vérifie ses lignes en base. Elle crée la commande et son historique, enregistre les prix appliqués et les quantités, ajuste le stock puis vide le panier dans une seule transaction. Une erreur annule tout. La simulation de paiement ne demande aucune donnée bancaire.

## Parcours administrateur

- `GET /api/admin/orders` accepte les filtres facultatifs `status` et `q`. Le détail est aussi disponible via `GET /api/admin/orders/:orderId`.
- `PUT /api/admin/orders/:orderId` accepte par exemple `{"status":"Validée","deliveryStep":"Expédiée"}` puis la livraison peut passer à `Livrée`. Chaque changement est horodaté.
- Avant expédition, `{"status":"Annulée"}` annule la commande et recrédite les articles débités. La lecture de la commande sous verrou rend une seconde annulation sans effet.

Les tests de calcul et de validation se lancent depuis `backend` avec `node --test src/features/orders/orderRules.test.js`.
