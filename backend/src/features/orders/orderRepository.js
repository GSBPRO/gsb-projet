// L'identité professionnelle vient uniquement de la session.
// Un filtre de propriétaire s'applique aussi aux lectures par numéro.
export async function readOrders(connection, { professionalId, orderId, status, q }) {
  const conditions = [];
  const parameters = [];
  if (professionalId !== undefined) {
    conditions.push('o.id_professionnel = ?');
    parameters.push(professionalId);
  }
  if (orderId !== undefined) {
    conditions.push('o.id_commande = ?');
    parameters.push(orderId);
  }
  if (status) {
    conditions.push('o.statut = ?');
    parameters.push(status);
  }
  if (q) {
    conditions.push("LOCATE(?, CONCAT_WS(' ', o.reference_commande, u.prenom, u.nom)) > 0");
    parameters.push(q);
  }
  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const [rows] = await connection.execute(
    `SELECT o.id_commande AS id, o.reference_commande AS reference, o.date_commande AS date,
        o.statut AS status, o.adresse_livraison AS deliveryAddress,
        o.total_ht AS ht, o.total_tva AS vat, o.total_ttc AS ttc,
        u.id_utilisateur AS userId, CONCAT_WS(' ', u.prenom, u.nom) AS customer,
        d.statut AS deliveryStep, d.numero_suivi_fictif AS trackingNumber,
        pay.statut AS paymentStatus,
        l.id_produit AS productId, l.nom_produit AS name, l.quantite AS quantity,
        l.prix_ht_unitaire AS priceHt, l.taux_tva AS vatRate, l.prix_ttc_unitaire AS priceTtc
     FROM COMMANDE o
     JOIN PROFESSIONNEL_SANTE ps ON ps.id_professionnel = o.id_professionnel
     JOIN UTILISATEUR u ON u.id_utilisateur = ps.id_utilisateur
     JOIN LIGNE_COMMANDE l ON l.id_commande = o.id_commande
     LEFT JOIN LIVRAISON_FICTIVE d ON d.id_commande = o.id_commande
     LEFT JOIN PAIEMENT_SIMULE pay ON pay.id_commande = o.id_commande
     ${where}
     ORDER BY o.date_commande DESC, o.id_commande DESC, l.id_produit`,
    parameters,
  );
  return rows;
}

export async function readHistory(connection, orderIds) {
  const placeholders = orderIds.map(() => '?').join(', ');
  const [rows] = await connection.execute(
    `SELECT id_commande AS orderId, statut AS status, date_statut AS date, commentaire AS comment
     FROM HISTORIQUE_STATUT
     WHERE id_commande IN (${placeholders})
     ORDER BY id_historique`,
    orderIds,
  );
  return rows;
}

export async function insertOrder(connection, professionalId, reference, address, totals) {
  const [result] = await connection.execute(
    `INSERT INTO COMMANDE (id_professionnel, reference_commande, statut,
                           total_ht, total_tva, total_ttc, adresse_livraison)
     VALUES (?, ?, 'Validée', ?, ?, ?, ?)`,
    [professionalId, reference, totals.ht, totals.vat, totals.ttc, address],
  );
  return result.insertId;
}

export async function insertLine(connection, orderId, { product, quantity }) {
  await connection.execute(
    `INSERT INTO LIGNE_COMMANDE (id_commande, id_produit, nom_produit, quantite,
                                 prix_ht_unitaire, taux_tva, prix_ttc_unitaire)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [orderId, product.id, product.name, quantity, product.priceHt, product.vatRate, product.priceTtc],
  );
}

export async function changeStock(connection, productId, change, userId, reason) {
  const [result] = await connection.execute(
    `UPDATE PRODUIT SET stock_disponible = stock_disponible + ?
     WHERE id_produit = ? AND stock_disponible + ? BETWEEN 0 AND 2147483647`,
    [change, productId, change],
  );
  if (!result.affectedRows) return false;
  await connection.execute(
    'INSERT INTO MOUVEMENT_STOCK (id_produit, id_utilisateur, variation, motif) VALUES (?, ?, ?, ?)',
    [productId, userId, change, reason],
  );
  return true;
}

export async function recordPayment(connection, orderId, reference) {
  await connection.execute(
    `INSERT INTO PAIEMENT_SIMULE (id_commande, reference_simulation, statut)
     VALUES (?, ?, 'Réussi')`,
    [orderId, 'SIM-' + reference],
  );
}

export async function prepareDelivery(connection, orderId, reference) {
  await connection.execute(
    `INSERT INTO LIVRAISON_FICTIVE (id_commande, numero_suivi_fictif, statut)
     VALUES (?, ?, 'En préparation')`,
    [orderId, 'SUIVI-' + reference],
  );
}

export async function recordStatus(connection, orderId, status, comment) {
  await connection.execute(
    'INSERT INTO HISTORIQUE_STATUT (id_commande, statut, commentaire) VALUES (?, ?, ?)',
    [orderId, status, comment],
  );
}

export async function lockOrder(connection, orderId) {
  const [[order]] = await connection.execute(
    `SELECT o.statut AS status, o.reference_commande AS reference, d.statut AS deliveryStep
     FROM COMMANDE o LEFT JOIN LIVRAISON_FICTIVE d ON d.id_commande = o.id_commande
     WHERE o.id_commande = ? FOR UPDATE`,
    [orderId],
  );
  return order;
}

export async function updateStatus(connection, orderId, status) {
  await connection.execute('UPDATE COMMANDE SET statut = ? WHERE id_commande = ?', [status, orderId]);
}

export async function advanceDelivery(connection, orderId, step) {
  const dateColumn = step === 'Expédiée' ? 'date_expedition' : 'date_livraison';
  await connection.execute(
    `UPDATE LIVRAISON_FICTIVE SET statut = ?, ${dateColumn} = CURRENT_TIMESTAMP
     WHERE id_commande = ?`,
    [step, orderId],
  );
}

export async function orderQuantities(connection, orderId) {
  const [lines] = await connection.execute(
    `SELECT id_produit AS productId, quantite AS quantity
     FROM LIGNE_COMMANDE WHERE id_commande = ? ORDER BY id_produit`,
    [orderId],
  );
  return lines;
}
