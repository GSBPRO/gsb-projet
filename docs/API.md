# API GSB

Le serveur de démonstration répond sur [localhost:3000/api/health](http://localhost:3000/api/health). Les chemins ci-dessous incluent le préfixe `/api`. Remplacer les paramètres tels que `:productId` par des identifiants entiers positifs.

Le navigateur conserve le cookie de session `gsb.sid` pendant huit heures au maximum. Le compte actif, son rôle et son laboratoire éventuel sont relus côté serveur. Les trois rôles sont `Professionnel`, `Fournisseur` et `Administrateur`. Les routes métier exigent que le mot de passe provisoire ait été remplacé.

Les corps de requête sont en JSON, limités à 100 Kio, ou en `multipart/form-data` pour joindre une image. Une réussite renvoie du JSON avec le statut 200, sauf indication contraire. Les réponses 204 ont un corps vide.

## Disponibilité, session et profil

| Méthode et chemin | Accès | Données et résultat |
|---|---|---|
| `GET /api/health` | Public | `{"status":"ok","database":"ok"}` si MySQL répond |
| `GET /api/auth/session` | Public | Renvoie `{"user":null}` en l’absence de session ou le profil dans `user` |
| `POST /api/auth/login` | Public | `email`, `password`. Ouvre la session et renvoie le profil, dont `mustChangePassword` |
| `POST /api/auth/logout` | Public | Ferme la session et expire le cookie, 204 |
| `GET /api/auth/me` | Session valide | Profil courant, y compris à la première connexion |
| `PUT /api/auth/password` | Session valide | `currentPassword`, `newPassword`. Renouvelle la session et révoque les autres |
| `GET /api/me` | Trois rôles | Profil courant après remplacement du mot de passe provisoire |
| `PUT /api/me` | Trois rôles | `phone` et, pour le professionnel, `profession`, `address`, `postalCode` (5 chiffres) et `city`. Renvoie le profil actualisé |

La connexion et le changement de mot de passe disposent chacun d’une limite de dix échecs par adresse IP en quinze minutes. Un nouveau mot de passe exige au moins douze caractères, au plus 72 octets, une majuscule, une minuscule, un chiffre et un caractère spécial.

## Consultation du catalogue · trois rôles

| Méthode et chemin | Données et résultat |
|---|---|
| `GET /api/categories` | Liste des catégories actives |
| `GET /api/catalogue` | Filtres facultatifs `q` sur le nom, `categorie` par identifiant, `stock=1` pour les produits en stock. Renvoie `products`, `categories`, `laboratories` |
| `GET /api/catalogue/:id` | Fiche publiée, prix HT et TTC, TVA, stock, catégorie, laboratoire et galerie `images` |
| `GET /api/catalogue/images/:id` | Image téléversée du produit, au format `image/webp`. Pour une fiche non publiée, seuls son fournisseur et l’administrateur peuvent la lire |

Exemple de recherche combinée dans les données de démonstration, `GET /api/catalogue?q=paracetamol&categorie=3&stock=1`.

## Panier et achats · professionnel

| Méthode et chemin | Données et résultat |
|---|---|
| `GET /api/cart` | Panier du profil connecté avec `items`, `lines`, `totals`, `cartVersion` |
| `POST /api/cart/items/:productId` | Ajoute `quantity` à la quantité existante |
| `PUT /api/cart/items/:productId` | Fixe la quantité à `quantity`, entier de 1 à 99 dans la limite du stock |
| `DELETE /api/cart/items/:productId` | Retire la ligne |
| `POST /api/cart/adjust-stock` | Réduit les quantités au stock restant et retire les articles indisponibles |
| `DELETE /api/cart` | Vide le panier |
| `POST /api/orders` | `address` de 10 à 255 caractères. `simulateFailure` et `cartVersion` facultatifs. Renvoie la commande validée, 201 |
| `GET /api/orders` | Liste des commandes du professionnel, de la plus récente à la plus ancienne |
| `GET /api/orders/:orderId` | Détail avec lignes, montants, historique et livraison. Retourne 404 pour une commande d’un autre compte |

Chaque modification du panier renvoie le panier actualisé. Pour tester la conservation du panier après un refus, envoyer `{"quantity":2}` à `PUT /api/cart/items/1`, puis le corps suivant à `POST /api/orders`.

```json
{
  "address": "1 rue Exemple, 75001 Paris",
  "simulateFailure": true
}
```

Le refus renvoie 409 avec le code `PAYMENT`. Pour valider l’achat, passer `simulateFailure` à `false`. L’interface transmet la valeur `cartVersion` reçue avec le panier. L’empreinte porte sur les produits, quantités, noms, formats, laboratoires, prix HT et taux de TVA. Un changement impose de relire le panier avant de payer (`409 CART_CHANGED`). Le serveur recalcule les montants et n’accepte aucun champ bancaire.

## Propositions · fournisseur

| Méthode et chemin | Données et résultat |
|---|---|
| `GET /api/supplier/products` | Produits du laboratoire connecté, statuts et motifs de refus éventuels |
| `POST /api/supplier/products` | Fiche avec image et stock initial. Crée une proposition en attente, 201 |
| `PUT /api/supplier/products/:id` | Fiche du laboratoire. Une modification effective remet le produit en attente |
| `GET /api/supplier/products/:id/stock` | Historique des mouvements d’un produit du laboratoire |
| `POST /api/supplier/products/:id/stock` | `delta` entier non nul, `reason` obligatoire, `stockBefore` facultatif. Renvoie le nouveau `stock`, sans nouvelle validation de la fiche |

**Champs des fiches fournisseur et administrateur.** Envoyer `name`, `format`, `description`, `categoryId`, `priceHt` positif à deux décimales au plus et `vatRate` parmi `2.1`, `5.5`, `10`, `20`. Ajouter `stock` à la création et `laboratoryId` pour l’administrateur. À la modification, transmettre la `revision` reçue pour détecter une fiche devenue obsolète. Le champ fichier `image` accepte un JPEG, PNG ou WebP fixe de 3 Mio et 20 mégapixels maximum.

## Gestion des comptes · administrateur

| Méthode et chemin | Données et résultat |
|---|---|
| `GET /api/admin/users` | Filtres facultatifs `q`, `role`, `active=true` ou `active=false` |
| `POST /api/admin/users` | `email`, `firstName`, `lastName`, `role`, `temporaryPassword` et champs du rôle. Renvoie le compte créé, 201 |
| `PUT /api/admin/users/:id` | Modifie l’identité, le rôle et les champs associés |
| `PATCH /api/admin/users/:id/active` | Booléen `active`. La désactivation révoque les sessions |
| `DELETE /api/admin/users/:id` | Supprime un compte sans historique lié, 204 |

Pour un professionnel, fournir `profession` et `professionalNumber` sous forme de chaîne de 9 ou 11 chiffres. Pour un fournisseur, indiquer `supplierId` correspondant à un laboratoire actif. L’administrateur conserve son propre rôle et ne peut ni désactiver ni supprimer son compte.

## Catalogue et stocks · administrateur

| Méthode et chemin | Données et résultat |
|---|---|
| `GET /api/admin/suppliers` | Tous les laboratoires, avec leurs coordonnées et leur statut |
| `POST /api/admin/suppliers` | `name`, `email`, puis `phone` et `address` facultatifs. Renvoie le laboratoire, 201 |
| `PUT /api/admin/suppliers/:id` | Mêmes champs que la création |
| `PATCH /api/admin/suppliers/:id/active` | Booléen `active`, 204. La désactivation retire ses produits du catalogue |
| `DELETE /api/admin/suppliers/:id` | Supprime un laboratoire sans produit ni compte, 204 |
| `GET /api/admin/categories` | Toutes les catégories |
| `POST /api/admin/categories` | `name` de 1 à 60 caractères. Renvoie l’identifiant, 201 |
| `PATCH /api/admin/categories/:id` | `name` ou booléen `active`, ou les deux |
| `GET /api/admin/products` | Toutes les fiches avec catégories et laboratoires |
| `POST /api/admin/products` | Fiche complète avec stock initial et image facultative. Produit accepté, 201 |
| `PUT /api/admin/products/:id` | Modifie la fiche. Les ajustements de stock ont une route dédiée |
| `PATCH /api/admin/products/:id/active` | Booléen `active`, 204 |
| `DELETE /api/admin/products/:id` | Supprime une fiche sans dépendance, 204 |
| `POST /api/admin/products/:id/review` | `decision` vaut `accept` ou `refuse`. `reason` obligatoire en cas de refus. `revision` facultative. Réponse 204 |
| `GET /api/admin/products/:id/stock` | Historique des mouvements de stock |
| `POST /api/admin/products/:id/stock` | `delta` entier non nul, `reason` obligatoire, `stockBefore` facultatif. Renvoie le nouveau `stock` |

## Suivi des commandes · administrateur

| Méthode et chemin | Données et résultat |
|---|---|
| `GET /api/admin/orders` | Filtres facultatifs `q` sur la référence ou le client, `status` sur le statut de la commande |
| `GET /api/admin/orders/:orderId` | Détail de la commande et historique horodaté |
| `PUT /api/admin/orders/:orderId` | `status` et, pour une commande validée, `deliveryStep`. Renvoie la commande actualisée |

Une commande `Validée` commence en `En préparation`. Pour l’expédier, envoyer `{"status":"Validée","deliveryStep":"Expédiée"}`, puis mettre `deliveryStep` à `Livrée` à réception. Avant l’expédition, `{"status":"Annulée"}` restitue le stock débité une seule fois.

## Erreurs

L’interface lit `error.code` pour choisir l’action à proposer. Le champ facultatif `error.details` contient par exemple les erreurs de chaque champ ou les produits en rupture.

```json
{
  "error": {
    "code": "EMPTY",
    "message": "Votre panier est vide."
  }
}
```

| Statut HTTP | Codes fréquents | Suite à donner |
|---|---|---|
| 400 | `INVALID_JSON`, `VALIDATION`, `QUANTITY`, `ADDRESS`, `RULES` | Corriger les données saisies |
| 401 | `INVALID_CREDENTIALS`, `UNAUTHENTICATED`, `SESSION_EXPIRED` | Vérifier les identifiants ou se reconnecter |
| 403 | `PASSWORD_REQUIRED`, `FORBIDDEN`, `FORBIDDEN_ORIGIN` | Vérifier le mot de passe provisoire, le rôle ou l’origine configurée |
| 404 | `NOT_FOUND`, `PRODUCT_UNAVAILABLE` | Vérifier l’adresse et la disponibilité de la ressource |
| 409 | `STALE_PRODUCT`, `STALE_STOCK`, `CART_CHANGED`, `STOCK`, `EMPTY`, `PAYMENT`, `STATUS` | Relire l’état courant avant une nouvelle validation |
| 409 | `DUPLICATE_ACCOUNT`, `ACCOUNT_HISTORY`, `PRODUCT_USED`, `DUPLICATE_SUPPLIER`, `SUPPLIER_USED` | Corriger le doublon ou désactiver la ressource liée à un historique |
| 413 | `TOO_LARGE` | Réduire la taille du fichier ou de la requête |
| 429 | `TOO_MANY_ATTEMPTS` | Attendre avant de réessayer |
| 500 ou 503 | `INTERNAL_ERROR`, `DATABASE_UNAVAILABLE` | Consulter le journal du serveur et vérifier MySQL |
