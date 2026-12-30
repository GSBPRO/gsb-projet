# GSB · Boutique des professionnels de santé

GSB est un projet de BTS SIO SLAM. Un fournisseur propose une fiche produit, un administrateur la valide, puis un professionnel de santé peut commander et suivre sa livraison. La base MySQL conserve les comptes, paniers, commandes et mouvements de stock. Le paiement et la livraison sont simulés.

**Remise le 31 décembre 2026.** Cette livraison complète la version intégrée de `gsb/finition-bts`. La [sauvegarde du code du 30 novembre](https://github.com/GSBPRO/gsb-projet/tree/561e099aec530d5020f38bbcb6c55254e9566804) reste disponible séparément.

## Installer la démonstration

Prévoir Node.js 24 à jour ou Node.js 25, npm et **MySQL 8.4** démarré localement sur le port 3306. Le script demande le mot de passe du compte MySQL `root` pour créer une base et un utilisateur. Si une base `gsb` existe déjà, consulter d’abord le [guide de mise à jour](database/README.md).

Extraire l’archive de livraison ou ouvrir la copie Git de la branche `livraison/gsb-bts-2026-12-14`. Depuis le dossier contenant ce README, installer les deux parties de l’application et préparer les comptes de démonstration.

```powershell
npm ci --prefix frontend
npm run build --prefix frontend
Set-Location backend
npm ci
npm run installer
npm run comptes-demo
npm start
```

Ouvrir [la boutique](http://localhost:3000) et vérifier [l’état du serveur et de MySQL](http://localhost:3000/api/health). Express sert les pages compilées et les 50 routes de l’API. Pour relancer la démonstration, démarrer MySQL puis exécuter `npm start` depuis `backend`. Une recompilation du front est nécessaire après une modification de ses sources.

L’installateur crée une base neuve `gsb`, applique quatre migrations, charge 40 produits et 194 visuels, puis génère le compte SQL limité et le fichier local `backend/.env`. Le script des comptes demande les mots de passe dans le terminal. En présence d’une base existante ou d’un autre port, suivre le [guide de mise à jour et de sauvegarde](database/README.md).

| Compte de démonstration | Parcours |
|---|---|
| `lina.martin@gsb-demo.fr` | Rechercher un article, le commander et consulter son historique |
| `paul.durand@gsb-demo.fr` | Changer le mot de passe provisoire avant de consulter le catalogue |
| `marc.dubois@aster-demo.fr` | Proposer ou modifier une fiche du laboratoire Aster, ajuster son stock |
| `admin@gsb-demo.fr` | Vérifier les propositions, les comptes, les laboratoires, les stocks et les commandes |

## Développer et tester

En développement, régler `FRONT_ORIGIN=http://localhost:5173` dans `backend/.env`. Depuis la racine, lancer `npm run dev --prefix backend` et `npm run dev --prefix frontend` dans deux terminaux. Ouvrir [le site Vite](http://localhost:5173). Pour repasser à la version compilée, rétablir `FRONT_ORIGIN=http://localhost:3000` et relancer Express.

```powershell
npm test --prefix backend
node --test frontend/test/catalogueFilters.test.js
node frontend/scripts/verify-product-galleries.mjs --all
npm audit --prefix backend
npm audit --prefix frontend
```

Pour la recette, depuis `backend`, lancer une seule fois `npm run installer -- --test` puis `npm run test:api`. Le second environnement utilise `gsb_test` et `.env.test`. Les tests génèrent leurs comptes et articles temporaires.

## Dossier de BTS

| Besoin | Documents |
|---|---|
| Comprendre les besoins | [Cahier des charges](docs/Cahier_des_charges_GSB.docx) · [Avenant et répartition à trois](docs/Avenant.md) · [Maquettes et prototype](docs/maquettes/) |
| Expliquer le code | [Architecture et parcours](docs/Architecture.md) · [API](docs/API.md) · [React](frontend/src/README.md) · [Express](backend/src/README.md) |
| Présenter les données | [MCD, MLD et dictionnaire](docs/Merise.md) · Images : [dictionnaire](docs/GSB_Dictionnaire_de_donnees.png), [MCD](docs/GSB_MCD.png), [MLD](docs/GSB_MLD.png) · [Modèle Draw.io](docs/GSB_Dictionnaire_de_donnees.drawio) · [MPD](docs/MPD.md) |
| Suivre le projet | [Diagramme de Gantt](docs/GSB_Gantt.png) · [Planning et avancement](docs/Planning.md) · [Suivi de l’équipe](docs/suivi-equipe.html) · [Tickets GitHub](https://github.com/GSBPRO/gsb-projet/issues) |
| Vérifier et présenter | [Recette](docs/Recette.md) · [Démonstration et questions du jury](docs/Soutenance.md) · [Données de démonstration](docs/Donnees.md) |

## Application du 14 décembre

![Accueil du professionnel de santé avec le compte de démonstration](docs/captures/accueil.png)

[Fiche produit et prix TTC](docs/captures/fiche.png) · [Gestion du stock sur téléphone](docs/captures/stock-mobile.png)

## Aperçu des maquettes d’origine

![Maquettes ordinateur](docs/maquettes/apercu-canva-desktop.png)

![Maquettes mobile](docs/maquettes/apercu-canva-mobile.png)
