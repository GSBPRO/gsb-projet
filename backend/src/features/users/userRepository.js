export async function activeSupplier(connection, id) {
  const [[row]] = await connection.execute(
    'SELECT id_fournisseur FROM FOURNISSEUR WHERE id_fournisseur = ? AND actif = 1',
    [id],
  );
  return Boolean(row);
}

export async function insertUser(connection, account, hash) {
  const [result] = await connection.execute(
    `INSERT INTO UTILISATEUR
       (email, mot_de_passe_hash, prenom, nom, type_compte, id_fournisseur, doit_changer_mdp)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [account.email, hash, account.firstName, account.lastName, account.role, account.supplierId],
  );
  return result.insertId;
}

export async function updateUser(connection, userId, account) {
  await connection.execute(
    `UPDATE UTILISATEUR SET email = ?, prenom = ?, nom = ?, type_compte = ?, id_fournisseur = ?
     WHERE id_utilisateur = ?`,
    [account.email, account.firstName, account.lastName, account.role, account.supplierId, userId],
  );
}

export async function insertProfessional(connection, userId, account) {
  await connection.execute(
    'INSERT INTO PROFESSIONNEL_SANTE (id_utilisateur, type_profession, numero_professionnel) VALUES (?, ?, ?)',
    [userId, account.profession, account.professionalNumber],
  );
}

export async function updateProfessional(connection, userId, account) {
  await connection.execute(
    'UPDATE PROFESSIONNEL_SANTE SET type_profession = ?, numero_professionnel = ? WHERE id_utilisateur = ?',
    [account.profession, account.professionalNumber, userId],
  );
}

export async function lockCartHasItems(connection, professionalId) {
  // Le verrou porte aussi sur le panier vide pour empêcher un ajout entre le contrôle et la suppression.
  const [[cart]] = await connection.execute(
    `SELECT item.id_produit
     FROM PANIER cart
     LEFT JOIN PANIER_PRODUIT item ON item.id_panier = cart.id_panier
     WHERE cart.id_professionnel = ?
     LIMIT 1 FOR UPDATE`,
    [professionalId],
  );
  return cart?.id_produit != null;
}

export async function removeProfessional(connection, userId) {
  // La clé étrangère de COMMANDE empêche la suppression d'un profil utilisé dans l'historique.
  await connection.execute('DELETE FROM PROFESSIONNEL_SANTE WHERE id_utilisateur = ?', [userId]);
}

export async function setActive(connection, userId, active) {
  await connection.execute('UPDATE UTILISATEUR SET actif = ? WHERE id_utilisateur = ?', [active, userId]);
}

export async function deleteUser(connection, userId) {
  await connection.execute('DELETE FROM UTILISATEUR WHERE id_utilisateur = ?', [userId]);
}
