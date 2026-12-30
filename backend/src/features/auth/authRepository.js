import { pool } from '../../config/database.js';

const USER_COLUMNS = `u.id_utilisateur AS id, u.email, u.nom AS lastName, u.prenom AS firstName,
  u.telephone AS phone, u.type_compte AS role, u.actif AS active,
  u.doit_changer_mdp AS mustChangePassword, u.id_fournisseur AS supplierId,
  p.id_professionnel AS professionalId, p.type_profession AS profession,
  p.numero_professionnel AS professionalNumber,
  p.adresse AS address, p.code_postal AS postalCode, p.ville AS city`;

const USER_TABLES = `FROM UTILISATEUR u
  LEFT JOIN PROFESSIONNEL_SANTE p ON p.id_utilisateur = u.id_utilisateur`;

function toAccount(row) {
  if (!row) return null;
  return { ...row, active: Boolean(row.active), mustChangePassword: Boolean(row.mustChangePassword) };
}

// La version et le hash sont lus pour la connexion uniquement. Ils ne font pas partie du profil.
export async function findCredentials(email) {
  const [[row]] = await pool.execute(
    `SELECT ${USER_COLUMNS}, u.mot_de_passe_hash AS passwordHash, u.version_session AS version
     ${USER_TABLES} WHERE u.email = ?`,
    [email],
  );
  if (!row) return null;
  const { passwordHash, version, ...profile } = row;
  return { user: toAccount(profile), passwordHash, version };
}

export async function findSessionUser(userId, version) {
  const [[row]] = await pool.execute(
    `SELECT ${USER_COLUMNS} ${USER_TABLES}
     WHERE u.id_utilisateur = ? AND u.version_session = ? AND u.actif = 1`,
    [userId, version],
  );
  return toAccount(row);
}

export async function findAccount(connection, userId, lock = false) {
  const [[row]] = await connection.execute(
    `SELECT ${USER_COLUMNS} ${USER_TABLES} WHERE u.id_utilisateur = ? ${lock ? 'FOR UPDATE' : ''}`,
    [userId],
  );
  return toAccount(row);
}

export async function listAccounts() {
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} ${USER_TABLES} ORDER BY u.nom, u.prenom, u.id_utilisateur`);
  return rows.map(toAccount);
}

export async function replacePassword(connection, userId, version, passwordHash) {
  const [result] = await connection.execute(
    `UPDATE UTILISATEUR SET mot_de_passe_hash = ?, doit_changer_mdp = 0
     WHERE id_utilisateur = ? AND version_session = ? AND actif = 1`,
    [passwordHash, userId, version],
  );
  return result.affectedRows === 1;
}

// La version invalide aussi une connexion en cours qui aurait vérifié l'ancien mot de passe.
export async function revokeSessions(connection, userId) {
  await connection.execute(
    'UPDATE UTILISATEUR SET version_session = version_session + 1 WHERE id_utilisateur = ?',
    [userId],
  );
  await connection.execute('DELETE FROM SESSION_UTILISATEUR WHERE id_utilisateur = ?', [userId]);
}

// Noms de colonnes constants : aucun texte reçu du navigateur n'entre dans la requête.
const PROFESSIONAL_COLUMNS = {
  profession: 'type_profession', address: 'adresse', postalCode: 'code_postal', city: 'ville',
};

export async function updateProfile(connection, userId, fields) {
  if (fields.phone !== undefined) {
    await connection.execute('UPDATE UTILISATEUR SET telephone = ? WHERE id_utilisateur = ?', [fields.phone, userId]);
  }
  const changed = Object.keys(PROFESSIONAL_COLUMNS).filter((name) => fields[name] !== undefined);
  if (changed.length) {
    const assignments = changed.map((name) => PROFESSIONAL_COLUMNS[name] + ' = ?').join(', ');
    await connection.execute(
      `UPDATE PROFESSIONNEL_SANTE SET ${assignments} WHERE id_utilisateur = ?`,
      [...changed.map((name) => fields[name]), userId],
    );
  }
}
