# Recette de GSB du 14 décembre 2026

**Les huit scénarios prioritaires du cahier des charges ont été vérifiés** sur une base MySQL de test séparée. Les essais utilisent exclusivement les données fictives de GSB.

## Contrôle de la livraison du 14 décembre

Une installation neuve sous Windows avec Node.js 24.21.0 et MySQL 8.4.11 a servi pour ce contrôle. Les données de démonstration et les données de test sont dans deux bases séparées. Les résultats d’intégration initiale avec Node.js 25.9.0 sont conservés plus bas.

| Vérification | Résultat observé |
|---|---|
| Catalogue dans Chrome | 40 produits, prix dans l’ordre TTC, saisie de « serum » sans accent et sélection du stock. La fiche comporte cinq images. Les critères restent présents après le fil d’Ariane, le bouton Retour et l’actualisation. Une recherche sans résultat puis la réinitialisation rendent les 40 produits. |
| Largeur de la page | Aucun débordement horizontal du catalogue à 320, 390, 912 et 1 024 pixels. Fiche, paiement et suivi contrôlés à 390 pixels. |
| Quantité | Avec 99 unités dans le panier et un stock supérieur, la fiche explique que le plafond par article est atteint. |
| Récapitulatif | Conditionnement et laboratoire visibles. La modification du laboratoire à prix constant interrompt la validation et ne débite aucun article. Après actualisation du panier, la commande passe. |
| Paiement fictif et suivi | Après un refus simulé, le même panier permet une seconde tentative. Une fois la commande annulée par l’administrateur, son lien de confirmation ouvre le détail actualisé. |

L’export de la base de démonstration a été restauré dans une troisième base isolée. Les sommes de contrôle des 15 tables correspondent. L’état de départ contient 40 produits, 200 images, quatre comptes fictifs et aucune commande. Les comptes, les secrets et la copie SQL locale restent hors de l’archive des sources.

Le [planning](Planning.md) précise les validations restantes, dont la répétition collective sur le poste du jury.

## Compléments du 30 décembre

Contrôle sur une base neuve, avec Node.js 22.23.2, MySQL 8.4 et Chrome à 1 366 et 390 pixels.

| Vérification | Résultat observé |
|---|---|
| Laboratoires partenaires | L’administrateur ajoute, modifie, désactive et supprime un laboratoire. Un laboratoire désactivé disparaît du catalogue avec ses produits. La suppression d’un laboratoire utilisé est refusée. |
| Stock du fournisseur | Le fournisseur ajuste le stock de son produit avec un motif. La fiche reste acceptée. Le produit d’un autre laboratoire est introuvable. |
| Adresse du professionnel | L’adresse enregistrée dans « Mon compte » est proposée à la validation de la commande. Un code postal incomplet est refusé. |
| Visuels | Six avis clients inventés retirés. La base contient 194 visuels. |
| Dépendances | Vite 8.4.6 corrige la vulnérabilité signalée par `npm audit` sur la version 8.3.5. |

Firefox et Edge n’ont pas été relancés à cette date.

## Parcours vérifiés

| Cas | Manipulation | Résultat observé |
|---|---|---|
| Première connexion | L’administrateur crée un professionnel. Celui-ci utilise son mot de passe provisoire | Le catalogue reste inaccessible avant le changement. Le nouveau mot de passe fonctionne après déconnexion |
| Achat valide | Ajouter deux articles à 10,05 € HT avec une TVA de 10 %, puis valider deux fois en parallèle | Une seule commande à 22,12 € TTC. Deux unités déduites, panier vide et une référence dans l’historique |
| Stock insuffisant | Placer deux articles dans le panier et faire passer le stock disponible à un | Refus de la commande, stock conservé à un, deux articles encore dans le panier |
| Historique privé | Consulter la même référence depuis deux comptes professionnels | Seul le propriétaire peut ouvrir le détail. La liste de l’autre compte reste vide |
| Accès administrateur | Ouvrir la gestion des comptes comme professionnel, puis la gestion des commandes comme fournisseur | Refus de l’API dans les deux cas. Le catalogue publié reste accessible aux trois rôles |
| Proposition fournisseur | Déposer une fiche illustrée, la refuser avec un motif, la modifier puis l’accepter | La fiche devient visible dans le catalogue après acceptation. Le fournisseur consulte la décision |
| Paiement simulé | Simuler un échec puis une réussite. Essayer un champ de paiement supplémentaire | L’échec conserve le panier. Le champ supplémentaire est refusé. La réussite enregistre un statut et une référence fictive |
| Livraison | Choisir successivement « Expédiée » et « Livrée » depuis l’administration | Le professionnel retrouve le dernier état. L’annulation est refusée après expédition |

## Reproduire les tests

Depuis la racine d’une copie installée, avec une base de recette séparée initialisée selon le [guide](../database/README.md).

```powershell
npm test --prefix backend
node --test frontend/test/catalogueFilters.test.js
npm run test:api --prefix backend
node frontend/scripts/verify-product-galleries.mjs --all
npm run build --prefix frontend
npm audit --prefix backend
npm audit --prefix frontend
```

- **15 tests unitaires** réussis sur les formats, les droits du profil, les laboratoires, les quantités, les calculs et les transitions. Les suites SQL sont lancées à part.
- **4 tests du catalogue React** réussis sur les filtres, le tri TTC, les paramètres d’adresse et la remise à zéro.
- **13 tests d’intégration** réussis dans le décompte de Node, tests parents et sous-tests inclus. La recette vérifie aussi la conservation d’un panier avant changement de rôle, la révocation d’une session et la double annulation d’une commande.
- **40 galeries** vérifiées avec 194 visuels et 165 miniatures. Compilation Vite réussie. Le module 3D de l’accueil dépasse 500 ko après minification. Il se charge à l’ouverture de l’accueil professionnel.
- **Deux audits npm** sans vulnérabilité signalée au jour du contrôle.

[Scénarios d’achat](../backend/test/parcours.test.js) · [Scénarios de compte](../backend/test/auth-api.test.js)

## Essais dans le navigateur lors de l’intégration initiale

Les essais automatisés ont ouvert l’application compilée, rempli les formulaires et suivi les liens. Les tailles correspondent à des fenêtres de navigateur en pixels CSS.

| Environnement | Parcours | Résultat |
|---|---|---|
| Chrome, 1 366 et 390 px | Achat, panier, confirmation, actualisation du détail, compte, administration, fournisseur | Réussi |
| Edge, 820 px | Achat complet, historique et écrans des trois profils | Réussi |
| Firefox, 390 px | Achat complet, historique et écrans des trois profils | Réussi |
| Chrome, 390 px | Proposition avec image, refus, correction, acceptation et ajustement du stock | Réussi |
| Chrome, clavier | Saisie du compte, tabulation, validation avec Entrée et fermeture du menu avec Échap | Réussi |

Les contrôles ont relevé des listes trop larges et des liens dont le nom accessible différait du texte affiché. Après correction, le nouveau passage sur les pages contrôlées à 390 px ne relève plus de débordement horizontal du document ni de violation automatisée axe sur les règles WCAG A et AA testées.

Lighthouse 13.8 sur la page de connexion locale compilée donne **100/100** pour chacune des quatre catégories analysées et une mesure LCP de 0,9 s. Cette mesure ponctuelle porte sur la connexion. Les essais réels du jury dépendront de la machine et de la charge.

## Installation et retour arrière

L’installation a été rejouée sur une deuxième instance MySQL vide du même PC. Les bases de démonstration et de test ont reçu chacune les données prévues. Une seconde tentative d’installation a été refusée avant modification d’une base existante. Une exportation a été restaurée dans une base de vérification distincte. Les sommes de contrôle des 15 tables correspondent.

L’équipe doit encore répéter la présentation sur le poste retenu et consigner sa validation. [Scénario de soutenance](Soutenance.md)
