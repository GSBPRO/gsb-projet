import { pool } from '../../config/database.js';

export async function listSuppliers() {
  const [rows] = await pool.query(
    `SELECT id_fournisseur AS id, raison_sociale AS name, email_contact AS email,
            telephone AS phone, adresse AS address, actif AS active
       FROM FOURNISSEUR ORDER BY raison_sociale, id_fournisseur`,
  );
  return rows.map((row) => ({ ...row, active: Boolean(row.active) }));
}

export async function insertSupplier({ name, email, phone, address }) {
  const [result] = await pool.execute(
    'INSERT INTO FOURNISSEUR (raison_sociale, email_contact, telephone, adresse) VALUES (?, ?, ?, ?)',
    [name, email, phone, address],
  );
  return result.insertId;
}

// Les fonctions suivantes renvoient l'identifiant, ou null si le laboratoire n'existe pas.
// affectedRows compte les lignes trouvées, même si les valeurs étaient déjà identiques.
export async function updateSupplier(id, { name, email, phone, address }) {
  const [result] = await pool.execute(
    `UPDATE FOURNISSEUR SET raison_sociale = ?, email_contact = ?, telephone = ?, adresse = ?
      WHERE id_fournisseur = ?`,
    [name, email, phone, address, id],
  );
  return result.affectedRows ? id : null;
}

export async function setActive(id, active) {
  const [result] = await pool.execute('UPDATE FOURNISSEUR SET actif = ? WHERE id_fournisseur = ?', [active, id]);
  return result.affectedRows ? id : null;
}

export async function deleteSupplier(id) {
  // Les clés étrangères bloquent la suppression d'un laboratoire lié à un produit ou à un compte.
  const [result] = await pool.execute('DELETE FROM FOURNISSEUR WHERE id_fournisseur = ?', [id]);
  return result.affectedRows ? id : null;
}
