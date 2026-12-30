-- Après la migration 003. Retire des galeries les visuels d'avis clients, qui étaient inventés.
-- Sans effet sur une base neuve : seed.sql ne les contient plus. Peut être relancée sans risque.
USE gsb;
DELETE FROM IMAGE_PRODUIT WHERE chemin LIKE '/produits/%/avis.webp';
