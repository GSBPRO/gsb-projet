// Crée les comptes de démonstration. À lancer une seule fois, après seed.sql :
//   cd backend
//   npm run comptes-demo
// Les mots de passe sont tapés au clavier : ils ne sont écrits dans aucun fichier (NF01).
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import { askHidden } from './askHidden.js';

// Plus le coût est élevé, plus deviner un mot de passe est long pour un attaquant.
const BCRYPT_COST = 12;
const MIN_PASSWORD_LENGTH = 12;
// bcrypt ignore tout ce qui dépasse 72 octets : mieux vaut refuser que tronquer sans le dire.
const MAX_PASSWORD_BYTES = 72;

// Personnes et numéros fictifs. Profession et numéro : professionnels seulement (NF05).
const accounts = [
  {
    email: 'lina.martin@gsb-demo.fr',
    firstName: 'Lina',
    lastName: 'Martin',
    phone: '01 23 45 67 89',
    role: 'Professionnel',
    mustChangePassword: false,
    professional: { profession: 'Médecin généraliste', number: '00000000001' },
  },
  {
    email: 'paul.durand@gsb-demo.fr',
    firstName: 'Paul',
    lastName: 'Durand',
    phone: null,
    role: 'Professionnel',
    mustChangePassword: true, // pour montrer le changement obligatoire (F04)
    professional: { profession: 'Pharmacien', number: '00000000002' },
  },
  {
    email: 'marc.dubois@aster-demo.fr',
    firstName: 'Marc',
    lastName: 'Dubois',
    phone: '04 56 78 90 12',
    role: 'Fournisseur',
    mustChangePassword: false,
    supplierName: 'Laboratoire Aster',
  },
  {
    email: 'admin@gsb-demo.fr',
    firstName: 'Camille',
    lastName: 'Bernard',
    phone: null,
    role: 'Administrateur',
    mustChangePassword: false,
  },
];

function passwordProblem(password) {
  if (password.length < MIN_PASSWORD_LENGTH) return `il faut au moins ${MIN_PASSWORD_LENGTH} caractères`;
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) return `${MAX_PASSWORD_BYTES} octets maximum`;
  // Mêmes types de caractères que le front (validators.js).
  const requiredCharacters = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/];
  if (!requiredCharacters.every((pattern) => pattern.test(password))) {
    return 'il faut une majuscule, une minuscule, un chiffre et un caractère spécial';
  }
  return null;
}

async function askNewPassword(account) {
  for (;;) {
    const password = await askHidden(`Mot de passe pour ${account.email} (${account.role}) : `);
    const problem = passwordProblem(password);
    if (problem) {
      console.error(`  Refusé : ${problem}.`);
      continue;
    }
    if (password === (await askHidden('  Retape-le : '))) return password;
    console.error('  Les deux saisies sont différentes, recommence.');
  }
}

// Vérifié avant de demander les mots de passe, pour ne pas les faire taper pour rien (RG02).
async function refuseExistingAccounts(connection) {
  const [rows] = await connection.query('SELECT email FROM UTILISATEUR WHERE email IN (?)', [
    accounts.map((account) => account.email),
  ]);
  if (rows.length > 0) throw new Error(`comptes déjà présents : ${rows.map((row) => row.email).join(', ')}`);
}

async function findSupplierId(connection, supplierName) {
  if (!supplierName) return null;
  const [rows] = await connection.execute('SELECT id_fournisseur FROM FOURNISSEUR WHERE raison_sociale = ?', [
    supplierName,
  ]);
  if (rows.length === 0) throw new Error(`fournisseur introuvable : ${supplierName} (seed.sql a-t-il été importé ?)`);
  return rows[0].id_fournisseur;
}

async function insertAccount(connection, account, passwordHash) {
  const supplierId = await findSupplierId(connection, account.supplierName);
  const [result] = await connection.execute(
    `INSERT INTO UTILISATEUR
       (email, mot_de_passe_hash, nom, prenom, telephone, type_compte, doit_changer_mdp, id_fournisseur)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      account.email,
      passwordHash,
      account.lastName,
      account.firstName,
      account.phone,
      account.role,
      account.mustChangePassword,
      supplierId,
    ],
  );
  if (account.professional) {
    await connection.execute(
      'INSERT INTO PROFESSIONNEL_SANTE (id_utilisateur, type_profession, numero_professionnel) VALUES (?, ?, ?)',
      [result.insertId, account.professional.profession, account.professional.number],
    );
  }
}

// Les 4 comptes ou aucun.
async function insertAllAccounts(connection, hashes) {
  await connection.beginTransaction();
  try {
    for (const [index, account] of accounts.entries()) {
      await insertAccount(connection, account, hashes[index]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}

// Relit la base : le bon mot de passe doit être accepté et un mauvais refusé. Le hash n'est jamais affiché en entier.
async function checkAccounts(connection, passwords) {
  for (const [index, account] of accounts.entries()) {
    const [[row]] = await connection.execute(
      'SELECT type_compte, doit_changer_mdp, mot_de_passe_hash FROM UTILISATEUR WHERE email = ?',
      [account.email],
    );
    const goodAccepted = await bcrypt.compare(passwords[index], row.mot_de_passe_hash);
    const wrongAccepted = await bcrypt.compare('mauvais-mot-de-passe', row.mot_de_passe_hash);
    console.log(
      `${account.email} | ${row.type_compte} | à changer : ${row.doit_changer_mdp ? 'oui' : 'non'}` +
        ` | hash ${row.mot_de_passe_hash.slice(0, 4)}… (${row.mot_de_passe_hash.length} caractères)` +
        ` | bon mot de passe : ${goodAccepted ? 'accepté' : 'REFUSÉ'}` +
        ` | mauvais : ${wrongAccepted ? 'ACCEPTÉ' : 'refusé'}`,
    );
  }
}

async function main() {
  const rootPassword = await askHidden('Mot de passe root MySQL : ');
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: 'root',
    password: rootPassword,
    database: 'gsb',
    // MySQL 8 chiffre le mot de passe avec sa clé publique. La demander sans TLS n'est acceptable
    // qu'ici, car la connexion ne sort pas du PC (127.0.0.1) : ne pas le faire vers un serveur distant.
    allowPublicKeyRetrieval: true,
  });
  try {
    await refuseExistingAccounts(connection);
    const passwords = [];
    for (const account of accounts) passwords.push(await askNewPassword(account));
    const hashes = await Promise.all(passwords.map((password) => bcrypt.hash(password, BCRYPT_COST)));
    await insertAllAccounts(connection, hashes);
    console.log(`${accounts.length} comptes créés.`);
    await checkAccounts(connection, passwords);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.log(`Arrêt : ${error.message}`);
  process.exitCode = 1;
});
