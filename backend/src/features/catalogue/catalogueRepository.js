import { pool } from '../../config/database.js';

// Même condition pour les listes, les fiches et les images de l'espace de consultation.
const PUBLISHED = `p.actif = 1 AND p.statut_validation = 'Accepté' AND c.actif = 1 AND f.actif = 1`;
const PRODUCT_TABLES = `PRODUIT p
  JOIN CATEGORIE c ON c.id_categorie = p.id_categorie
  JOIN FOURNISSEUR f ON f.id_fournisseur = p.id_fournisseur`;

export async function categories(connection, includeInactive = false) {
  const [rows] = await connection.execute(
    `SELECT id_categorie AS id, nom AS name, description AS tagline, actif AS active
       FROM CATEGORIE WHERE actif = 1 OR ? ORDER BY id_categorie`,
    [includeInactive],
  );
  return rows.map(row => ({ ...row, active: Boolean(row.active) }));
}

export async function suppliers(connection, includeInactive = false) {
  const [rows] = await connection.execute(
    `SELECT id_fournisseur AS id, raison_sociale AS name, actif AS active
       FROM FOURNISSEUR WHERE actif = 1 OR ? ORDER BY id_fournisseur`,
    [includeInactive],
  );
  return rows.map(row => ({ ...row, active: Boolean(row.active) }));
}

// Les fragments SQL sont constants. Même les termes de recherche restent des paramètres.
// LIKE tient compte de la collation sans accents. On échappe les jokers pour chercher littéralement « % » et « _ ».
export async function products(connection, { id, supplierId, published, categoryId, inStock, search }) {
  const conditions = [];
  const values = [];
  if (published) conditions.push(PUBLISHED);
  if (id) {
    conditions.push('p.id_produit = ?');
    values.push(id);
  }
  if (supplierId) {
    conditions.push('p.id_fournisseur = ?');
    values.push(supplierId);
  }
  if (categoryId) {
    conditions.push('p.id_categorie = ?');
    values.push(categoryId);
  }
  if (inStock) conditions.push('p.stock_disponible > 0');
  if (search) {
    conditions.push("p.nom LIKE ? ESCAPE '!'");
    values.push('%' + search.replace(/[!%_]/g, '!$&') + '%');
  }
  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const [rows] = await connection.execute(
    `SELECT p.id_produit AS id, p.nom AS name, p.format, p.marque AS brand, p.description,
            p.id_categorie AS categoryId, p.id_fournisseur AS laboratoryId, p.prix_ht AS priceHt,
            p.taux_tva AS vatRate, p.stock_disponible AS stock, p.image_url AS image,
            i.miniature AS imageThumb, p.actif AS active, p.statut_validation AS validationStatus,
            p.motif_refus AS refusalReason, p.version_fiche AS revision
       FROM ${PRODUCT_TABLES}
       LEFT JOIN IMAGE_PRODUIT i ON i.id_produit = p.id_produit AND i.ordre = 1
       ${where} ORDER BY p.id_produit`,
    values,
  );
  return rows.map(row => ({
    ...row,
    active: Boolean(row.active),
    priceHt: Number(row.priceHt),
    vatRate: Number(row.vatRate),
  }));
}

export async function gallery(connection, id) {
  const [rows] = await connection.execute(
    `SELECT chemin AS src, miniature AS thumbSrc, libelle AS label
       FROM IMAGE_PRODUIT WHERE id_produit = ? ORDER BY ordre`,
    [id],
  );
  return rows;
}

export async function uploadedImage(id, user) {
  const [rows] = await pool.execute(
    `SELECT i.contenu_webp AS image FROM ${PRODUCT_TABLES}
       JOIN IMAGE_PRODUIT i ON i.id_produit = p.id_produit AND i.ordre = 1
      WHERE p.id_produit = ? AND (${PUBLISHED} OR ? OR p.id_fournisseur = ?)`,
    [id, user.role === 'Administrateur', user.supplierId ?? null],
  );
  return rows[0]?.image;
}

// Verrouiller le produit avant de lire sa version, sa disponibilité ou son statut de validation.
export async function lockProduct(connection, id) {
  const [rows] = await connection.execute(
    `SELECT id_produit, stock_disponible AS stock FROM PRODUIT WHERE id_produit = ? FOR UPDATE`,
    [id],
  );
  return rows[0];
}

export async function validReferences(connection, categoryId, laboratoryId) {
  const [categories] = await connection.execute(
    'SELECT actif FROM CATEGORIE WHERE id_categorie = ? FOR SHARE', [categoryId],
  );
  const [suppliers] = await connection.execute(
    'SELECT actif FROM FOURNISSEUR WHERE id_fournisseur = ? FOR SHARE', [laboratoryId],
  );
  return { category: categories[0]?.actif, supplier: suppliers[0]?.actif };
}

export async function insertProduct(connection, product) {
  const [result] = await connection.execute(
    `INSERT INTO PRODUIT (nom, format, description, id_categorie, id_fournisseur, prix_ht,
                          taux_tva, stock_disponible, statut_validation)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [product.name, product.format, product.description, product.categoryId, product.laboratoryId,
      product.priceHt, product.vatRate, product.stock, product.validationStatus],
  );
  return result.insertId;
}

export async function editProduct(connection, id, fields, needsReview) {
  await connection.execute(
    `UPDATE PRODUIT SET nom = ?, format = ?, description = ?, id_categorie = ?, id_fournisseur = ?,
            prix_ht = ?, taux_tva = ?, version_fiche = version_fiche + 1,
            statut_validation = IF(?, 'En attente', statut_validation),
            motif_refus = IF(?, NULL, motif_refus)
      WHERE id_produit = ?`,
    [fields.name, fields.format, fields.description, fields.categoryId, fields.laboratoryId,
      fields.priceHt, fields.vatRate, needsReview, needsReview, id],
  );
}

export async function replaceImage(connection, id, name, revision, buffer) {
  // Seule la photo principale change. Sa nouvelle URL évite une ancienne image en cache.
  const path = `/api/catalogue/images/${id}?v=${revision}`;
  await connection.execute('DELETE FROM IMAGE_PRODUIT WHERE id_produit = ? AND ordre = 1', [id]);
  await connection.execute(
    `INSERT INTO IMAGE_PRODUIT (id_produit, chemin, libelle, ordre, contenu_webp)
     VALUES (?, ?, ?, 1, ?)`,
    [id, path, name, buffer],
  );
  await connection.execute('UPDATE PRODUIT SET image_url = ? WHERE id_produit = ?', [path, id]);
}

export async function review(connection, id, status, reason) {
  await connection.execute(
    `UPDATE PRODUIT SET statut_validation = ?, motif_refus = ?, version_fiche = version_fiche + 1
      WHERE id_produit = ?`,
    [status, reason, id],
  );
}

export async function setActive(connection, id, active) {
  await connection.execute('UPDATE PRODUIT SET actif = ? WHERE id_produit = ?', [active, id]);
}

export async function remove(connection, id) {
  // Une suppression liée à un panier, une commande ou un mouvement est bloquée par les clés étrangères.
  await connection.execute('DELETE FROM PRODUIT WHERE id_produit = ?', [id]);
}

export async function recordAdjustment(connection, id, delta, reason, userId) {
  await connection.execute(
    'UPDATE PRODUIT SET stock_disponible = stock_disponible + ? WHERE id_produit = ?', [delta, id],
  );
  await connection.execute(
    'INSERT INTO MOUVEMENT_STOCK (id_produit, variation, motif, id_utilisateur) VALUES (?, ?, ?, ?)',
    [id, delta, reason, userId],
  );
}

export async function stockHistory(id) {
  // En remontant le temps, on retranche au stock actuel les variations les plus récentes.
  const [rows] = await pool.execute(
    `SELECT m.id_mouvement AS id, m.variation AS delta, m.motif AS reason, m.date_mouvement AS date,
            p.stock_disponible - COALESCE(SUM(m.variation) OVER (
              ORDER BY m.id_mouvement DESC ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
            ), 0) AS stockAfter
       FROM MOUVEMENT_STOCK m JOIN PRODUIT p ON p.id_produit = m.id_produit
      WHERE m.id_produit = ? ORDER BY m.id_mouvement DESC`,
    [id],
  );
  return rows.map(row => ({ ...row, stockAfter: Number(row.stockAfter) }));
}

export async function addCategory(name) {
  const [result] = await pool.execute('INSERT INTO CATEGORIE (nom) VALUES (?)', [name]);
  return result.insertId;
}

export async function editCategory(id, name, active) {
  const [result] = await pool.execute(
    'UPDATE CATEGORIE SET nom = COALESCE(?, nom), actif = COALESCE(?, actif) WHERE id_categorie = ?',
    [name, active, id],
  );
  return result.affectedRows;
}
