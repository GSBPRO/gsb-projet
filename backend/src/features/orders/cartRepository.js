// Le verrou du panier sérialise les écritures sur plusieurs onglets.
// La contrainte unique garantit un seul panier par professionnel.
export async function lockCart(connection, professionalId) {
  await connection.execute(
    `INSERT INTO PANIER (id_professionnel) VALUES (?)
     ON DUPLICATE KEY UPDATE date_modification = CURRENT_TIMESTAMP`,
    [professionalId],
  );
  const [[cart]] = await connection.execute(
    'SELECT id_panier FROM PANIER WHERE id_professionnel = ? FOR UPDATE',
    [professionalId],
  );
  return cart.id_panier;
}

const productColumns = `
  p.id_produit AS productId, p.nom AS name, p.format AS format, p.marque AS brand,
  p.image_url AS image, p.prix_ht AS priceHt, p.taux_tva AS vatRate,
  p.stock_disponible AS stock, f.id_fournisseur AS laboratoryId, f.raison_sociale AS laboratory,
  (p.actif AND p.statut_validation = 'Accepté' AND c.actif AND f.actif) AS sellable`;
const productJoins = `
  JOIN CATEGORIE c ON c.id_categorie = p.id_categorie
  JOIN FOURNISSEUR f ON f.id_fournisseur = p.id_fournisseur`;

export async function cartRows(connection, professionalId, lock = false) {
  const [rows] = await connection.execute(
    `SELECT item.quantite AS quantity, ${productColumns}
     FROM PANIER cart
     JOIN PANIER_PRODUIT item ON item.id_panier = cart.id_panier
     JOIN PRODUIT p ON p.id_produit = item.id_produit
     ${productJoins}
     WHERE cart.id_professionnel = ?
     ORDER BY item.id_produit ${lock ? 'FOR UPDATE' : ''}`,
    [professionalId],
  );
  return rows;
}

export async function lockProduct(connection, cartId, productId) {
  const [[product]] = await connection.execute(
    `SELECT COALESCE(item.quantite, 0) AS quantity, ${productColumns}
     FROM PRODUIT p ${productJoins}
     LEFT JOIN PANIER_PRODUIT item ON item.id_produit = p.id_produit AND item.id_panier = ?
     WHERE p.id_produit = ? FOR UPDATE`,
    [cartId, productId],
  );
  return product;
}

export async function writeQuantity(connection, cartId, productId, quantity) {
  await connection.execute(
    `INSERT INTO PANIER_PRODUIT (id_panier, id_produit, quantite) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantite = ?`,
    [cartId, productId, quantity, quantity],
  );
}

export async function removeItem(connection, cartId, productId) {
  await connection.execute(
    'DELETE FROM PANIER_PRODUIT WHERE id_panier = ? AND id_produit = ?',
    [cartId, productId],
  );
}

export async function emptyCart(connection, cartId) {
  await connection.execute('DELETE FROM PANIER_PRODUIT WHERE id_panier = ?', [cartId]);
}
