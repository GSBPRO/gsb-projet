// Écrit seed.sql à partir des données fictives du front, pour ne pas recopier 40 produits et 200 images à la main.
// À lancer depuis la racine du projet : node database/generer-seed.mjs
// Ce script disparaîtra avec mockCatalogue.js (étape 12.1) : seed.sql suffira.
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { categories, laboratories, products } from '../frontend/src/features/catalogue/mockCatalogue.js';

// RG05 : GSB vend aussi ses propres produits, il lui faut donc une ligne dans FOURNISSEUR.
const GSB_SUPPLIER = { id: laboratories.length + 1, name: 'Laboratoire GSB' };

// Une apostrophe non protégée fermerait le texte SQL. Réservé à ce fichier : l'API utilisera des requêtes paramétrées.
function sqlText(value) {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replaceAll('\\', '\\\\').replaceAll("'", "''")}'`;
}

function sqlInsert(table, columns, rows) {
  const values = rows.map((row) => `  (${row.join(', ')})`).join(',\n');
  return `INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${values};\n`;
}

// « Laboratoire Aster » → contact@aster.example (.example est réservé aux exemples : aucune vraie boîte mail).
function contactEmail(supplierName) {
  return `contact@${supplierName.replace('Laboratoire ', '').toLowerCase()}.example`;
}

// Même ordre que la fiche produit (ProductPage.jsx) : la photo principale, les visuels d'avant,
// celui qui remplace la photo, puis ceux d'après.
function orderedImages(product) {
  const extras = product.extraImages;
  return [
    { src: product.image, thumbSrc: product.imageThumb, label: `Photo principale : ${product.name}` },
    ...extras.filter((image) => !image.afterMain && !image.replacesMain),
    ...extras.filter((image) => image.replacesMain),
    ...extras.filter((image) => image.afterMain && !image.replacesMain),
  ];
}

function checkImageExists(path) {
  if (path && !existsSync(new URL(`../frontend/public${path}`, import.meta.url))) {
    throw new Error(`Image introuvable : ${path}`);
  }
}

const images = products.flatMap((product) =>
  orderedImages(product).map((image, index) => ({ ...image, productId: product.id, order: index + 1 })),
);
images.forEach((image) => {
  checkImageExists(image.src);
  checkImageExists(image.thumbSrc);
});

const supplierRows = [...laboratories, GSB_SUPPLIER].map(({ id, name }) => [id, sqlText(name), sqlText(contactEmail(name))]);
const categoryRows = categories.map(({ id, name, tagline }) => [id, sqlText(name), sqlText(tagline)]);
const productRows = products.map((product) => [
  product.id,
  product.categoryId,
  product.laboratoryId,
  sqlText(product.name),
  sqlText(product.brand),
  sqlText(product.format),
  sqlText(product.description),
  sqlText(product.image),
  product.priceHt.toFixed(2),
  product.vatRate.toFixed(2),
  product.stock,
  sqlText(product.validationStatus),
  product.active ? 'TRUE' : 'FALSE',
]);
const imageRows = images.map((image) => [
  image.productId,
  sqlText(image.src),
  sqlText(image.thumbSrc),
  sqlText(image.label),
  image.order,
]);

const sql = `-- Données de démonstration GSB. Fichier écrit par generer-seed.mjs : ne pas le modifier à la main.
-- À lancer une seule fois, après schema.sql et migrations/001_ajustements.sql.
-- Laboratoires, prix et stocks sont fictifs. Les comptes sont créés à part (mots de passe hachés, NF01).
SET NAMES utf8mb4;
USE gsb;

-- Tout ou rien : si une ligne échoue, aucune donnée n'est gardée.
START TRANSACTION;

${sqlInsert('FOURNISSEUR', ['id_fournisseur', 'raison_sociale', 'email_contact'], supplierRows)}
${sqlInsert('CATEGORIE', ['id_categorie', 'nom', 'description'], categoryRows)}
${sqlInsert(
  'PRODUIT',
  [
    'id_produit', 'id_categorie', 'id_fournisseur', 'nom', 'marque', 'format', 'description',
    'image_url', 'prix_ht', 'taux_tva', 'stock_disponible', 'statut_validation', 'actif',
  ],
  productRows,
)}
${sqlInsert('IMAGE_PRODUIT', ['id_produit', 'chemin', 'miniature', 'libelle', 'ordre'], imageRows)}
COMMIT;
`;

writeFileSync(fileURLToPath(new URL('./seed.sql', import.meta.url)), sql);
console.log(`seed.sql : ${supplierRows.length} fournisseurs, ${categoryRows.length} catégories, ${productRows.length} produits, ${imageRows.length} images.`);
