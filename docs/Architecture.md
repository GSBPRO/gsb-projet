# Architecture de GSB

Le site compilé et les routes de l’API sont servis par Express à la même adresse. En développement, Vite sert les pages et transmet les requêtes `/api` vers Express. Les composants React délèguent les échanges au service de chaque fonctionnalité.

```mermaid
flowchart LR
  subgraph Navigateur
    E["Écrans React"] --> S["Services des fonctionnalités"]
    S --> A["Client HTTP partagé"]
  end
  subgraph Serveur
    A -->|"/api"| R["Express · routes"]
    R --> P["Session et droits"]
    P --> C["Contrôleur"]
    C --> L["Service métier"]
    L --> D["Requêtes SQL paramétrées"]
  end
  D --> B[("MySQL 8.4")]
  P --> B
```

[Plan du code React](../frontend/src/README.md) · [Plan du code Express](../backend/src/README.md) · [Contrats des routes](API.md)

## Pages et responsabilités

| Profil | Point d’entrée | Composants et opérations |
|---|---|---|
| Visiteur | `/connexion`, `/informations` | `LoginPage`, informations sur la démonstration et la confidentialité |
| Première connexion | `/mot-de-passe` | `ChangePasswordPage` impose le remplacement du mot de passe provisoire |
| Tous les profils connectés | `/compte`, `/catalogue`, `/catalogue/:productId` | `AccountPage`, `CataloguePage`, `ProductPage` et leurs services |
| Professionnel | `/accueil`, `/panier`, `/commande`, `/commandes` | `CartProvider`, `CartPage`, `CheckoutPage`, `ConfirmationPage`, `OrdersPage`, `OrderDetailPage` |
| Fournisseur | `/fournisseur/produits` | `SupplierProductsPage`, `SupplierProductFormPage` et image de la proposition, ajustement du stock |
| Administrateur | `/admin/commandes`, `/admin/comptes`, `/admin/laboratoires`, `/admin/produits`, `/admin/categories`, `/admin/validation` | Comptes, laboratoires, produits, catégories, validation des propositions, ajustement de stock, commandes et livraison |

Le contexte d’authentification interroge `GET /api/auth/session` à l’ouverture. Il indique à React quel menu afficher. Le serveur lit l’identité depuis la session et vérifie le rôle, l’état du compte et la propriété des données. Changer d’adresse dans le navigateur ne donne aucun droit supplémentaire.

## Exemple d’achat

```mermaid
sequenceDiagram
    participant P as Professionnel
    participant R as React
    participant E as Express
    participant M as MySQL
    P->>R: Valider le panier
    R->>E: POST /api/orders avec adresse et version du panier
    E->>M: Ouvrir la transaction et verrouiller le panier et les produits
    E->>E: Contrôler les quantités, le prix et la disponibilité
    alt Stock insuffisant ou panier modifié
        E->>M: Annuler la transaction
        E-->>R: 409 avec la cause
        R-->>P: Afficher les lignes à vérifier
    else Paiement simulé accepté
        E->>M: Figer les prix, saisir la commande et débiter le stock
        E->>M: Écrire les mouvements, le paiement et la livraison
        E->>M: Vider le panier et valider la transaction
        E-->>R: 201 avec référence et totaux
        R-->>P: Ouvrir la confirmation
    end
```

Les montants sont calculés en centimes. La TVA est arrondie sur le prix unitaire avant multiplication par la quantité. Une commande garde son libellé et ses prix d’origine après modification du catalogue. Le verrouillage du panier empêche un double débit lors de deux validations concurrentes. L’annulation avant expédition restitue le stock une seule fois.

## Stockage et déploiement

Les 40 galeries initiales sont livrées avec l’application dans `frontend/public/produits`. Le serveur décode les nouvelles images, les convertit en WebP et conserve leur contenu dans `IMAGE_PRODUIT`. Une sauvegarde de la base doit donc accompagner les sources de l’application.

La démonstration utilise un poste local avec Node.js et MySQL. Le serveur écoute sur `127.0.0.1`. Les fichiers de configuration et les sauvegardes contenant des données restent hors du dépôt. [Installation et restauration](../database/README.md)
