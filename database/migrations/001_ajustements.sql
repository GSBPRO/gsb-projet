-- Migration 001 : accorder la base avec le front. À lancer une seule fois, après schema.sql.
USE gsb;

-- Le front affiche la marque et le format ; facultatifs, car un produit peut ne pas en avoir.
-- RG06 : un prix nul n'est pas un prix positif.
ALTER TABLE PRODUIT
    ADD COLUMN marque VARCHAR(100) NULL AFTER nom,
    ADD COLUMN format VARCHAR(100) NULL AFTER marque,
    DROP CHECK ck_produit_prix,
    ADD CONSTRAINT ck_produit_prix CHECK (prix_ht > 0);

-- F26 : savoir qui a fait chaque mouvement de stock.
ALTER TABLE MOUVEMENT_STOCK
    ADD COLUMN id_utilisateur BIGINT UNSIGNED NOT NULL AFTER id_produit,
    ADD CONSTRAINT fk_mouvement_utilisateur
        FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur)
        ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Un produit a plusieurs images ; PRODUIT.image_url reste l'image principale.
CREATE TABLE IMAGE_PRODUIT (
    id_image    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_produit  BIGINT UNSIGNED NOT NULL,
    chemin      VARCHAR(500) NOT NULL,
    miniature   VARCHAR(500) NULL,
    libelle     VARCHAR(255) NOT NULL,     -- texte alternatif (NF08)
    ordre       INT NOT NULL,
    CONSTRAINT uq_image_produit_ordre UNIQUE (id_produit, ordre),
    CONSTRAINT ck_image_produit_ordre CHECK (ordre > 0),
    CONSTRAINT fk_image_produit
        FOREIGN KEY (id_produit) REFERENCES PRODUIT (id_produit)
        ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB;
