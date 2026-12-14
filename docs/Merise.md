# Modèles de données GSB

Le schéma de décembre 2026 comprend **14 tables métier et une table de sessions**. Les trois pages du [fichier Draw.io](GSB_Dictionnaire_de_donnees.drawio) présentent le dictionnaire, le MCD et le MLD. Le [modèle physique](MPD.md) détaille les contraintes MySQL et les migrations.

## Modèle conceptuel de données

### Comptes, produits et stocks

Un utilisateur a un seul rôle. Un professionnel possède son propre profil. Un compte fournisseur dépend d’un laboratoire, qui peut exister avant la création du premier compte. Les mouvements de stock indiquent à la fois le produit et l’auteur de l’opération.

```mermaid
erDiagram
    UTILISATEUR ||--o| PROFESSIONNEL_SANTE : possede
    UTILISATEUR ||--o{ SESSION_UTILISATEUR : ouvre
    FOURNISSEUR |o--o{ UTILISATEUR : rattache
    FOURNISSEUR ||--o{ PRODUIT : fournit
    CATEGORIE ||--o{ PRODUIT : classe
    PRODUIT ||--o{ IMAGE_PRODUIT : illustre
    PRODUIT ||--o{ MOUVEMENT_STOCK : enregistre
    UTILISATEUR ||--o{ MOUVEMENT_STOCK : effectue
```

### Du panier à la livraison

Chaque professionnel dispose d’au plus un panier. Une commande validée comporte au moins un produit et une entrée d’historique initiale. La commande et sa livraison ont chacune leur statut.

```mermaid
erDiagram
    PROFESSIONNEL_SANTE ||--o| PANIER : possede
    PANIER }o--o{ PRODUIT : contient
    PROFESSIONNEL_SANTE ||--o{ COMMANDE : passe
    COMMANDE }o--|{ PRODUIT : comporte
    COMMANDE ||--|{ HISTORIQUE_STATUT : historise
    COMMANDE ||--o| PAIEMENT_SIMULE : regle
    COMMANDE ||--o| LIVRAISON_FICTIVE : expedie
```

L’association **Contenir** porte la quantité et la date d’ajout au panier. L’association **Comporter** conserve la quantité, le nom du produit et les montants unitaires de l’achat, y compris le taux de TVA. Un changement ultérieur du catalogue ne modifie donc pas les anciennes commandes.

## Modèle logique de données

Les clés primaires sont en **gras**. Le préfixe `#` signale une clé étrangère. Deux attributs en gras sur une même ligne forment une clé primaire composée. Les associations Contenir et Comporter deviennent respectivement `PANIER_PRODUIT` et `LIGNE_COMMANDE`.

| Relation | Attributs |
|---|---|
| `UTILISATEUR` | **`id_utilisateur`**, `email`, `mot_de_passe_hash`, `nom`, `prenom`, `telephone`, `type_compte`, `actif`, `doit_changer_mdp`, `date_creation`, `#id_fournisseur`, `version_session` |
| `SESSION_UTILISATEUR` | **`empreinte`**, `#id_utilisateur`, `expiration`, `donnees` |
| `PROFESSIONNEL_SANTE` | **`id_professionnel`**, `#id_utilisateur`, `type_profession`, `numero_professionnel`, `adresse`, `ville`, `code_postal` |
| `FOURNISSEUR` | **`id_fournisseur`**, `raison_sociale`, `email_contact`, `telephone`, `adresse`, `actif` |
| `CATEGORIE` | **`id_categorie`**, `nom`, `description`, `actif` |
| `PRODUIT` | **`id_produit`**, `#id_categorie`, `#id_fournisseur`, `nom`, `marque`, `format`, `description`, `image_url`, `prix_ht`, `taux_tva`, `stock_disponible`, `statut_validation`, `actif`, `motif_refus`, `version_fiche` |
| `IMAGE_PRODUIT` | **`id_image`**, `#id_produit`, `chemin`, `miniature`, `libelle`, `ordre`, `contenu_webp` |
| `MOUVEMENT_STOCK` | **`id_mouvement`**, `#id_produit`, `#id_utilisateur`, `variation`, `motif`, `date_mouvement` |
| `PANIER` | **`id_panier`**, `#id_professionnel`, `date_creation`, `date_modification` |
| `PANIER_PRODUIT` | **`#id_panier`**, **`#id_produit`**, `quantite`, `date_ajout` |
| `COMMANDE` | **`id_commande`**, `#id_professionnel`, `reference_commande`, `date_commande`, `statut`, `total_ht`, `total_tva`, `total_ttc`, `adresse_livraison` |
| `LIGNE_COMMANDE` | **`#id_commande`**, **`#id_produit`**, `nom_produit`, `quantite`, `prix_ht_unitaire`, `taux_tva`, `prix_ttc_unitaire` |
| `HISTORIQUE_STATUT` | **`id_historique`**, `#id_commande`, `statut`, `date_statut`, `commentaire` |
| `PAIEMENT_SIMULE` | **`id_paiement`**, `#id_commande`, `reference_simulation`, `statut`, `date_paiement` |
| `LIVRAISON_FICTIVE` | **`id_livraison`**, `#id_commande`, `numero_suivi_fictif`, `statut`, `date_expedition`, `date_livraison` |

## Dictionnaire des données

Les 101 colonnes reprennent les noms et les types du schéma installé après les migrations 001 à 003. PK désigne une clé primaire, FK une référence vers une autre table et UQ une contrainte d’unicité. Un champ facultatif accepte `NULL`.

### UTILISATEUR

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_utilisateur` | `BIGINT UNSIGNED` | Identifiant unique du compte | PK |
| `email` | `VARCHAR(255)` | Adresse électronique de connexion | UQ |
| `mot_de_passe_hash` | `VARCHAR(255)` | Empreinte bcrypt du mot de passe | — |
| `nom` | `VARCHAR(100)` | Nom de famille de l'utilisateur | — |
| `prenom` | `VARCHAR(100)` | Prénom de l'utilisateur | — |
| `telephone` | `VARCHAR(20)` | Numéro de téléphone de contact | facultatif |
| `type_compte` | `ENUM` | Rôle du compte, détermine les droits | Professionnel / Administrateur / Fournisseur |
| `actif` | `BOOLEAN` | Indique si le compte peut se connecter | — |
| `doit_changer_mdp` | `BOOLEAN` | Changement obligatoire à la première connexion | — |
| `date_creation` | `DATETIME` | Date de création du compte | — |
| `id_fournisseur` | `BIGINT UNSIGNED` | Laboratoire obligatoire pour le rôle Fournisseur, absent pour les autres rôles | FK → FOURNISSEUR, facultatif |
| `version_session` | `INT UNSIGNED` | Version des droits et des identifiants, utilisée pour révoquer les sessions | — |

### SESSION_UTILISATEUR

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `empreinte` | `BINARY(32)` | Empreinte SHA-256 de l’identifiant de session | PK |
| `id_utilisateur` | `BIGINT UNSIGNED` | Compte authentifié | FK → UTILISATEUR |
| `expiration` | `DATETIME(3)` | Date et heure limites en UTC, à la milliseconde | — |
| `donnees` | `JSON` | Paramètres du cookie, identifiant du compte et version de la session | — |

### PROFESSIONNEL_SANTE

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_professionnel` | `BIGINT UNSIGNED` | Identifiant unique du professionnel | PK |
| `id_utilisateur` | `BIGINT UNSIGNED` | Compte utilisateur associé | FK → UTILISATEUR, UQ |
| `type_profession` | `VARCHAR(100)` | Médecin, pharmacien, etc. | — |
| `numero_professionnel` | `VARCHAR(50)` | Identifiant professionnel RPPS (11 chiffres) ou ADELI (9 chiffres) | UQ |
| `adresse` | `VARCHAR(255)` | Adresse du cabinet ou de l'établissement | facultatif |
| `ville` | `VARCHAR(100)` | Ville d'exercice | facultatif |
| `code_postal` | `VARCHAR(10)` | Code postal | facultatif |

### FOURNISSEUR

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_fournisseur` | `BIGINT UNSIGNED` | Identifiant unique du fournisseur | PK |
| `raison_sociale` | `VARCHAR(150)` | Nom commercial de l'entreprise | — |
| `email_contact` | `VARCHAR(255)` | Adresse email de contact du fournisseur | UQ |
| `telephone` | `VARCHAR(20)` | Numéro de téléphone du fournisseur | facultatif |
| `adresse` | `VARCHAR(255)` | Adresse du siège du fournisseur | facultatif |
| `actif` | `BOOLEAN` | Indique si le fournisseur est autorisé à vendre | — |

### CATEGORIE

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_categorie` | `BIGINT UNSIGNED` | Identifiant unique de la catégorie | PK |
| `nom` | `VARCHAR(100)` | Nom de la catégorie de produits | UQ |
| `description` | `TEXT` | Texte de présentation de la catégorie | facultatif |
| `actif` | `BOOLEAN` | Indique si la catégorie est visible dans le catalogue | — |

### PRODUIT

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_produit` | `BIGINT UNSIGNED` | Identifiant unique du produit | PK |
| `id_categorie` | `BIGINT UNSIGNED` | Catégorie à laquelle appartient le produit | FK → CATEGORIE |
| `id_fournisseur` | `BIGINT UNSIGNED` | Fournisseur unique proposant le produit (obligatoire) | FK → FOURNISSEUR |
| `nom` | `VARCHAR(150)` | Nom du médicament | — |
| `marque` | `VARCHAR(100)` | Marque commerciale | facultatif |
| `format` | `VARCHAR(100)` | Présentation du produit et conditionnement | facultatif |
| `description` | `TEXT` | Description détaillée du produit | facultatif |
| `image_url` | `VARCHAR(500)` | Lien vers l'image du produit | facultatif |
| `prix_ht` | `DECIMAL(10,2)` | Prix hors taxes | strictement positif |
| `taux_tva` | `DECIMAL(5,2)` | Taux de TVA appliqué | de 0 à 100 |
| `stock_disponible` | `INT` | Quantité disponible en stock simulé | positif ou nul |
| `statut_validation` | `ENUM` | État de validation du produit fournisseur | En attente / Accepté / Refusé |
| `actif` | `BOOLEAN` | Activation de la fiche dans le catalogue | — |
| `motif_refus` | `VARCHAR(200)` | Motif communiqué au fournisseur après un refus | facultatif |
| `version_fiche` | `INT UNSIGNED` | Version contrôlée avant d’enregistrer une modification concurrente | — |

### IMAGE_PRODUIT

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_image` | `BIGINT UNSIGNED` | Identifiant du visuel | PK |
| `id_produit` | `BIGINT UNSIGNED` | Fiche à laquelle appartient le visuel | FK → PRODUIT |
| `chemin` | `VARCHAR(500)` | Chemin du fichier ou URL de la route qui sert le visuel | — |
| `miniature` | `VARCHAR(500)` | Chemin de la miniature | facultatif |
| `libelle` | `VARCHAR(255)` | Texte alternatif du visuel | — |
| `ordre` | `INT` | Position dans la galerie de la fiche | positif et unique par produit |
| `contenu_webp` | `MEDIUMBLOB` | Données WebP d’une image déposée depuis le formulaire | facultatif |

### MOUVEMENT_STOCK

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_mouvement` | `BIGINT UNSIGNED` | Identifiant unique du mouvement | PK |
| `id_produit` | `BIGINT UNSIGNED` | Produit concerné par le mouvement | FK → PRODUIT |
| `id_utilisateur` | `BIGINT UNSIGNED` | Compte à l’origine du mouvement de stock | FK → UTILISATEUR |
| `variation` | `INT` | Quantité ajoutée ou retirée du stock (positive ou négative) | non nulle |
| `motif` | `VARCHAR(150)` | Raison du mouvement de stock | — |
| `date_mouvement` | `DATETIME` | Date du mouvement | — |

### PANIER

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_panier` | `BIGINT UNSIGNED` | Identifiant unique du panier | PK |
| `id_professionnel` | `BIGINT UNSIGNED` | Professionnel propriétaire du panier | FK → PROFESSIONNEL_SANTE, UQ |
| `date_creation` | `DATETIME` | Date de création du panier | — |
| `date_modification` | `DATETIME` | Date de dernière modification du panier | — |

### PANIER_PRODUIT

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_panier` | `BIGINT UNSIGNED` | Panier concerné | PK, FK → PANIER |
| `id_produit` | `BIGINT UNSIGNED` | Produit ajouté au panier | PK, FK → PRODUIT |
| `quantite` | `INT` | Quantité du produit dans le panier | strictement positive |
| `date_ajout` | `DATETIME` | Date d'ajout du produit au panier | — |

### COMMANDE

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_commande` | `BIGINT UNSIGNED` | Identifiant unique de la commande | PK |
| `id_professionnel` | `BIGINT UNSIGNED` | Professionnel ayant passé la commande | FK → PROFESSIONNEL_SANTE |
| `reference_commande` | `VARCHAR(50)` | Référence unique affichée au client | UQ |
| `date_commande` | `DATETIME` | Date de passation de la commande | — |
| `statut` | `ENUM` | État d'avancement de la commande | En attente / Validée / Annulée |
| `total_ht` | `DECIMAL(10,2)` | Montant total hors taxes | positif ou nul |
| `total_tva` | `DECIMAL(10,2)` | Montant total de la TVA | positif ou nul |
| `total_ttc` | `DECIMAL(10,2)` | Montant total toutes taxes comprises | positif ou nul |
| `adresse_livraison` | `VARCHAR(255)` | Adresse de livraison fictive | — |

### LIGNE_COMMANDE

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_commande` | `BIGINT UNSIGNED` | Commande concernée | PK, FK → COMMANDE |
| `id_produit` | `BIGINT UNSIGNED` | Produit commandé | PK, FK → PRODUIT |
| `nom_produit` | `VARCHAR(150)` | Nom du produit figé au moment de l'achat | — |
| `quantite` | `INT` | Quantité commandée | strictement positive |
| `prix_ht_unitaire` | `DECIMAL(10,2)` | Prix unitaire HT figé au moment de l'achat | positif ou nul |
| `taux_tva` | `DECIMAL(5,2)` | Taux de TVA appliqué figé au moment de l'achat | — |
| `prix_ttc_unitaire` | `DECIMAL(10,2)` | Prix unitaire TTC figé au moment de l'achat | positif ou nul |

### HISTORIQUE_STATUT

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_historique` | `BIGINT UNSIGNED` | Identifiant unique de l'entrée d'historique | PK |
| `id_commande` | `BIGINT UNSIGNED` | Commande concernée | FK → COMMANDE |
| `statut` | `ENUM` | État de la commande au moment de ce changement | En attente / Validée / Annulée |
| `date_statut` | `DATETIME` | Date du changement de statut | — |
| `commentaire` | `VARCHAR(255)` | Précision libre sur le changement | facultatif |

### PAIEMENT_SIMULE

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_paiement` | `BIGINT UNSIGNED` | Identifiant unique du paiement simulé | PK |
| `id_commande` | `BIGINT UNSIGNED` | Commande réglée | FK → COMMANDE, UQ |
| `reference_simulation` | `VARCHAR(80)` | Référence fictive du paiement | UQ |
| `statut` | `ENUM` | Résultat de la simulation de paiement | Réussi / Échoué |
| `date_paiement` | `DATETIME` | Date du paiement simulé | — |

### LIVRAISON_FICTIVE

| Colonne | Type | Rôle | Contraintes |
|---|---|---|---|
| `id_livraison` | `BIGINT UNSIGNED` | Identifiant unique de la livraison | PK |
| `id_commande` | `BIGINT UNSIGNED` | Commande livrée | FK → COMMANDE, UQ |
| `numero_suivi_fictif` | `VARCHAR(80)` | Numéro de suivi fictif | UQ |
| `statut` | `ENUM` | Statut d'avancement de la livraison | En préparation / Expédiée / Livrée |
| `date_expedition` | `DATETIME` | Date d'expédition simulée | facultatif |
| `date_livraison` | `DATETIME` | Date de livraison simulée | facultatif |
