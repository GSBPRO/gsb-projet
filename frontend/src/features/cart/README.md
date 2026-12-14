# Panier du professionnel

Le panier est conservé dans MySQL et identifié par la session du professionnel. Il reste disponible après une déconnexion. Les quantités vont de 1 à 99 dans la limite du stock disponible.

| Fichier | Responsabilité |
|---|---|
| `cartService.js` | Envoyer les modifications à l’API, repérer les quantités indisponibles pour l’affichage |
| `CartContext.jsx` et `useCart.js` | Fournir le panier du compte connecté et mettre à jour le compteur dans l’en-tête |
| `CartPage.jsx` | Afficher les lignes, les erreurs, le chargement ou le panier vide |
| `CartLine.jsx` | Afficher les prix unitaires HT et TTC, les quantités et la suppression |
| `CartSummary.jsx` | Récapituler les totaux et la TVA, ajuster les quantités, confirmer la suppression ou ouvrir la commande |

Les prix et les stocks sont relus à l’ouverture du panier. Le serveur calcule les totaux et vérifie à nouveau les disponibilités lors du paiement simulé. Un article devenu invendable peut être retiré du panier.
