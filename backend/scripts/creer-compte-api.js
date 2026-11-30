// Crée le compte MySQL utilisé par l'API, avec le mot de passe de .env. Peut être relancé sans risque :
//   cd backend
//   npm run compte-api
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';
import { askHidden } from './askHidden.js';

async function createApiAccount(connection, { name, user, password }) {
  await connection.query("CREATE USER IF NOT EXISTS ?@'localhost' IDENTIFIED BY ?", [user, password]);
  // Si le compte existait déjà, on remet son mot de passe et ses droits à zéro.
  await connection.query("ALTER USER ?@'localhost' IDENTIFIED BY ?", [user, password]);
  await connection.query("REVOKE ALL PRIVILEGES, GRANT OPTION FROM ?@'localhost'", [user]);
  // Moindre privilège : l'API lit et écrit des lignes, elle ne crée et ne supprime aucune table.
  await connection.query("GRANT SELECT, INSERT, UPDATE, DELETE ON ??.* TO ?@'localhost'", [name, user]);
}

async function showGrants(connection, { user }) {
  const [rows] = await connection.query("SHOW GRANTS FOR ?@'localhost'", [user]);
  rows.forEach((row) => console.log(Object.values(row)[0]));
}

async function main() {
  // Sinon ce script changerait le mot de passe de root et lui retirerait ses droits.
  if (env.database.user.toLowerCase() === 'root') throw new Error('DB_USER ne doit pas être root');

  const rootPassword = await askHidden('Mot de passe root MySQL : ');
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: env.database.port,
    user: 'root',
    password: rootPassword,
    allowPublicKeyRetrieval: true, // acceptable : la connexion ne sort pas du PC
  });
  try {
    await createApiAccount(connection, env.database);
    console.log(`Compte ${env.database.user} prêt.`);
    await showGrants(connection, env.database);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  // Pas error.sql : il contiendrait le mot de passe.
  console.log(`Arrêt : ${error.code ?? error.message}`);
  process.exitCode = 1;
});
