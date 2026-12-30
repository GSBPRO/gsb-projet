# Modèle Physique de Données (MPD) — GSB

La base de démonstration utilise **MySQL 8.4**, le moteur InnoDB et le jeu de caractères `utf8mb4`. Après les quatre migrations, elle contient **14 tables métier et une table de sessions, soit 101 colonnes et 17 clés étrangères**.

Le [MCD, le MLD et le dictionnaire](Merise.md) décrivent les entités, leurs cardinalités et les attributs de chaque relation. Les trois pages du [modèle éditable Draw.io](GSB_Dictionnaire_de_donnees.drawio) reprennent cette version.

## Ordre des scripts

| Étape | Script | Résultat cumulé |
|---|---|---|
| Schéma initial | [Création de la base](../database/schema.sql) | 13 tables, 84 colonnes |
| 001 | [Galeries et traçabilité](../database/migrations/001_ajustements.sql) | 14 tables, 93 colonnes |
| 002 | [Sessions des utilisateurs](../database/migrations/002_sessions.sql) | 15 tables, 98 colonnes |
| 003 | [Images et suivi des propositions](../database/migrations/003_catalogue.sql) | 15 tables, 101 colonnes |
| 004 | [Retrait des avis clients inventés](../database/migrations/004_visuels.sql) | Structure inchangée, données seulement |

Le script initial sert à créer une base neuve. Pour une base existante, sauvegarder les données puis appliquer uniquement les migrations manquantes dans l’ordre. [Installation, sauvegarde et restauration](../database/README.md)

## Correspondance MLD → MPD

| Élément du MLD | Traduction MySQL |
|---|---|
| Clé primaire | `BIGINT UNSIGNED AUTO_INCREMENT` pour les entités métier, clé composite pour les associations et `BINARY(32)` pour la session |
| Clé étrangère (`#`) | `FOREIGN KEY` nommée `fk_*` |
| Unicité `[UQ]` | `UNIQUE` nommée `uq_*` |
| Facultatif | colonne `NULL` |
| `BOOLEAN` | `BOOLEAN` (`TINYINT(1)`) |
| `ENUM` | `ENUM(...)` aux valeurs du dictionnaire |
| Prix, TVA | `DECIMAL(10,2)` pour les montants, `DECIMAL(5,2)` pour les taux |

## Choix de conception

- **Prix TTC non stocké** dans `PRODUIT` : calculé à l'affichage (RG07).
- **Figement à l'achat** dans `LIGNE_COMMANDE` : nom, prix HT, TVA et prix TTC unitaires sont copiés. Une modification ultérieure du produit n'altère pas les commandes passées.
- **Un seul fournisseur par produit** : `PRODUIT.id_fournisseur NOT NULL`.
- **Rattachement fournisseur** : `UTILISATEUR.id_fournisseur` est obligatoire pour le rôle `Fournisseur` et `NULL` sinon. Garanti par la contrainte `ck_utilisateur_fournisseur`.
- **Un panier par professionnel** : `PANIER.id_professionnel` est unique.
- **Au plus un paiement et une livraison par commande** : `uq_paiement_commande` et `uq_livraison_commande`.
- **Mot de passe** : colonne `mot_de_passe_hash` uniquement, jamais de mot de passe en clair (NF01).
- **Suppressions** : les produits et catégories utilisés ne peuvent pas être supprimés (`ON DELETE RESTRICT`). Les `actif` servent à désactiver (F21, F23). Les paniers et lignes de panier suivent le compte (`CASCADE`).

## Évolutions du modèle

| Table | Évolution | Pourquoi |
|---|---|---|
| `PRODUIT` | `marque` et `format` (facultatifs) | Affichés par le front |
| `PRODUIT` | `ck_produit_prix` : `prix_ht > 0` au lieu de `>= 0` | RG06 : un prix nul n'est pas un prix positif |
| `MOUVEMENT_STOCK` | `id_utilisateur` obligatoire, clé étrangère vers `UTILISATEUR` (`RESTRICT`) | F26 : savoir qui a fait le mouvement |
| `IMAGE_PRODUIT` | `id_image`, `#id_produit`, `chemin`, `miniature`, `libelle`, `ordre` | Plusieurs images par produit, avec un texte alternatif (NF08) |
| `UTILISATEUR` | `version_session` | Révoquer les sessions précédentes lors d’un changement du mot de passe, du rôle ou d’une désactivation |
| `SESSION_UTILISATEUR` | `empreinte`, `#id_utilisateur`, `expiration`, `donnees` | Retrouver la session par son empreinte SHA-256, lier la session au compte et limiter sa durée à huit heures |
| `IMAGE_PRODUIT` | `contenu_webp` facultatif, de type `MEDIUMBLOB` | Inclure les nouvelles photos dans les transactions et les sauvegardes. Les visuels du jeu initial sont servis par le front. |
| `PRODUIT` | `motif_refus` et `version_fiche` | Expliquer le refus au fournisseur et détecter une modification concurrente de la fiche |

- **Cardinalités** : un produit a 0 à n images, une image appartient à 1 produit ; un utilisateur fait 0 à n mouvements, un mouvement est fait par 1 utilisateur.
- **`IMAGE_PRODUIT`** : deux images d'un même produit ne peuvent pas avoir la même place (`uq_image_produit_ordre`). Les images sont supprimées avec le produit (`CASCADE`).
- **`fk_utilisateur_fournisseur`** : `ON UPDATE RESTRICT` (dans `schema.sql`), car MySQL 8 interdit une cascade sur une colonne utilisée dans un `CHECK`.
- **Laboratoire GSB** : `id_fournisseur` reste obligatoire ; les produits propres à GSB sont rattachés au fournisseur « Laboratoire GSB » (RG05).
- **Comptes d'un laboratoire** : un laboratoire a 0 à n comptes Fournisseur (avant : au moins un). Un compte peut être créé plus tard, et GSB est géré par ses administrateurs.

## Contraintes non exprimées en SQL

Ces règles sont à contrôler dans l'application, dans une transaction :

- Une commande contient **au moins une ligne**.
- Un compte Fournisseur **ne gère que les produits de son laboratoire** (contrôle des droits par `id_fournisseur`).
- Le **stock ne se décrémente qu'une fois** par commande (RG17) et le total de commande correspond à la somme des lignes.

## Vérification du modèle

Le 14 décembre 2026, la comparaison avec `INFORMATION_SCHEMA.COLUMNS` et `INFORMATION_SCHEMA.KEY_COLUMN_USAGE` de la base de test a confirmé les 101 noms de colonnes et les 17 liens du MLD. Cette requête permet de contrôler le nombre de tables et de colonnes de la base sélectionnée.

```sql
SELECT COUNT(DISTINCT TABLE_NAME) AS nombre_tables, COUNT(*) AS nombre_colonnes
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE();
```

### Contrôles historiques de la migration 001

Vérifié le 30/11/2026 sur MySQL 8.4.9 :

- `schema.sql`, la migration 001 et `seed.sql` passent sans erreur ;
- un compte Fournisseur sans laboratoire et un produit à 0 € sont refusés (erreur 3819) ;
- une sauvegarde restaurée est identique : lignes et sommes de contrôle des 14 tables.
