# Organisation du code du front GSB

**Règle :** ce qui sert à une seule fonctionnalité est rangé dans son dossier `features/…`.
Ce qui sert à plusieurs fonctionnalités est rangé dans `components/`.

| Dossier | Contenu |
|---|---|
| `features/auth/` | la connexion (page, formulaire, session, protection des pages) |
| `features/layout/` | l'espace professionnel : en-tête, onglets à gélule, mise en page |
| `features/home/` | la page d'accueil et ses effets (fond, particules, gélules, molécule 3D) |
| `features/catalogue/` | le catalogue : recherche, catégories, filtres, tri, cartes produit et page détail d'un produit |
| `features/cart/` | le panier : ajout, quantités, totaux HT / TVA / TTC, contrôle de stock |
| `features/orders/` | les commandes : validation, confirmation, historique, détail, suivi de livraison |
| `features/account/` | mon compte : profil et mot de passe (commun aux trois profils) |
| `features/admin/` | l'espace administrateur : commandes, produits, stock, validation, catégories, comptes |
| `features/supplier/` | l'espace fournisseur : ses produits et ses propositions |
| `features/loader/` | l'écran de chargement (molécule de petits points) |
| `components/ui/` | les briques réutilisées partout : bouton, champ, liste déroulante, tableau, pastille de statut, titre de page, états de chargement, logo, apparition animée |
| `components/icons/` | les icônes SVG |
| `components/effects/` | le fond liquide, utilisé par la connexion et le loader |
| `pages/` | les pages simples sans fonctionnalité propre (introuvable) |
| `utils/api.js` | envoi des requêtes à Express, gestion des erreurs et des sessions expirées |
| `utils/` | les petits outils partagés (prix, dates, chargement de données `useLoader`) |
| `styles/` | les couleurs GSB (`tokens.css`) et le style de base (`global.css`) |
| `App.jsx` | la liste des adresses du site et la page affichée pour chacune |
| `main.jsx` | le démarrage de l'application |

Dans chaque fichier, les imports sont toujours dans le même ordre :
bibliothèques → éléments d'autres dossiers du projet → fichiers du même dossier → CSS.
