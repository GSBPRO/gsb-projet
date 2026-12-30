# Commandes et suivi

Le professionnel se connecte puis consulte ses commandes et leur livraison fictive. L’administrateur suit et modifie les commandes depuis `/admin/commandes`.

## Ordre de lecture : passer une commande

Le chemin suivi quand un professionnel valide sa commande :

1. `CheckoutPage.jsx` : affiche le récapitulatif et le formulaire.
2. `useCheckoutForm.js` : `handleSubmit` vérifie l’adresse, puis lance la commande.
3. `orderService.js` : `createOrder` envoie la commande au serveur.
4. `ConfirmationPage.jsx` : affiche la référence de la commande.
5. `OrdersPage.jsx` : affiche l’historique, chargé par `useOrders.js`.
6. `OrderDetailPage.jsx` : affiche une commande et son suivi avec `DeliveryTracking.jsx`.

## Fichiers

| Fichier | Responsabilité |
|---|---|
| `orderService.js` | Appeler l’API pour l’achat, l’historique et l’administration des commandes |
| `orderStatus.js` et `OrderStatusBadge.jsx` | Indiquer le statut par un libellé et une couleur |
| `useOrders.js` | Charger les commandes du professionnel ou le détail d’une commande |
| `useCheckoutForm.js` et `CheckoutPage.jsx` | Valider l’adresse, envoyer l’empreinte du panier et lancer le paiement simulé |
| `ConfirmationPage.jsx` | Afficher la référence de la commande |
| `OrdersPage.jsx` et `OrderDetailPage.jsx` | Consulter les articles et prix enregistrés à l’achat, la livraison et les événements horodatés |
| `DeliveryTracking.jsx` | Suivre la préparation, l’expédition et la livraison |

Le formulaire recueille uniquement l’adresse de livraison et le choix de simuler un échec. La commande et le stock sont enregistrés ensemble par le serveur. Une commande validée peut être annulée avant l’expédition. Les articles retournent alors en stock une seule fois.
