# Panier du professionnel

Le panier est conservé dans MySQL et identifié par la session du professionnel. Il reste disponible après une déconnexion. Les quantités vont de 1 à 99 dans la limite du stock disponible.

## Ordre de lecture : ajouter un article

Le chemin suivi quand un professionnel ajoute un article, puis ouvre son panier :

1. `useCart.js` : donne à la fiche produit accès à la fonction `addItem`.
2. `CartContext.jsx` : `addItem` appelle le service, puis garde le panier à jour.
3. `cartService.js` : envoie la modification au serveur.
4. `CartPage.jsx` : affiche le panier.
5. `CartLine.jsx` : affiche chaque article.
6. `CartSummary.jsx` : affiche les totaux et mène à la commande.

## Fichiers

| Fichier | Responsabilité |
|---|---|
| `cartService.js` | Envoyer les modifications à l’API, repérer les quantités indisponibles pour l’affichage |
| `CartContext.jsx` et `useCart.js` | Fournir le panier du compte connecté et mettre à jour le compteur dans l’en-tête |
| `CartPage.jsx` | Afficher les lignes, les erreurs, le chargement ou le panier vide |
| `CartLine.jsx` | Afficher les prix unitaires HT et TTC, les quantités et la suppression |
| `CartSummary.jsx` | Récapituler les totaux et la TVA, ajuster les quantités, confirmer la suppression ou ouvrir la commande |

Les prix et les stocks sont relus à l’ouverture du panier. Le serveur calcule les totaux et vérifie à nouveau les disponibilités lors du paiement simulé. Un article devenu invendable peut être retiré du panier.
