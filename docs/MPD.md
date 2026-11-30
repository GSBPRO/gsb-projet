# Modèle Physique de Données (MPD) — GSB

Cible : **MySQL 8.0+**, moteur InnoDB, jeu de caractères `utf8mb4`.
Script de création : [`database/schema.sql`](../database/schema.sql) (13 tables), puis [`database/migrations/001_ajustements.sql`](../database/migrations/001_ajustements.sql) : **14 tables, 93 colonnes**.
Installation, sauvegarde et restauration : [`database/README.md`](../database/README.md).
Point de départ : le MLD de [`GSB_Dictionnaire_de_donnees.drawio`](GSB_Dictionnaire_de_donnees.drawio) (page 03).

## Correspondance MLD → MPD

| Élément du MLD | Traduction MySQL |
|---|---|
| Clé primaire (souligné) | `BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY` (tables d'entité) ou clé composite (associations) |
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

## Évolutions depuis le MLD (migration 001)

À reporter dans le MCD et le MLD (`GSB_Dictionnaire_de_donnees.drawio`), qui décrivent encore 13 tables.

| Table | Évolution | Pourquoi |
|---|---|---|
| `PRODUIT` | `marque` et `format` (facultatifs) | Affichés par le front |
| `PRODUIT` | `ck_produit_prix` : `prix_ht > 0` au lieu de `>= 0` | RG06 : un prix nul n'est pas un prix positif |
| `MOUVEMENT_STOCK` | `id_utilisateur` obligatoire, clé étrangère vers `UTILISATEUR` (`RESTRICT`) | F26 : savoir qui a fait le mouvement |
| `IMAGE_PRODUIT` | Nouvelle table : `id_image`, `#id_produit`, `chemin`, `miniature`, `libelle`, `ordre` | Plusieurs images par produit ; `libelle` est le texte alternatif (NF08) |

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

## Vérification

Vérifié le 30/11/2026 sur MySQL 8.4.9 :

- `schema.sql`, la migration 001 et `seed.sql` passent sans erreur ;
- un compte Fournisseur sans laboratoire et un produit à 0 € sont refusés (erreur 3819) ;
- une sauvegarde restaurée est identique : lignes et sommes de contrôle des 14 tables.
