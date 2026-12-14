-- Après la migration 002. Les galeries de départ restent servies depuis frontend/public.
-- Les photos ajoutées depuis les formulaires suivent la sauvegarde et la transaction MySQL.
USE gsb;
ALTER TABLE IMAGE_PRODUIT ADD COLUMN contenu_webp MEDIUMBLOB NULL;
ALTER TABLE PRODUIT
    ADD COLUMN motif_refus VARCHAR(200) NULL,
    ADD COLUMN version_fiche INT UNSIGNED NOT NULL DEFAULT 1;
