import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { askHidden } from './askHidden.js';

const databaseFolder = new URL('../../database/', import.meta.url);

async function sqlFiles() {
  const migrations = await readdir(new URL('migrations/', databaseFolder));
  return [
    'schema.sql',
    ...migrations.filter(name => /^\d+_.*\.sql$/.test(name)).sort().map(name => 'migrations/' + name),
    'seed.sql',
  ];
}

// Seuls les scripts SQL versionnés sont exécutés avec ce compte d'installation.
// Le schéma est créé séparément pour refuser une base existante avant tout changement.
export async function installDatabase(connection, testMode) {
  const name = testMode ? 'gsb_test' : 'gsb';
  const user = (testMode ? 'gsb_tests_' : 'gsb_app_') + randomBytes(5).toString('hex');
  const password = randomBytes(32).toString('hex');
  const [[server]] = await connection.query('SELECT VERSION() AS version');
  if (!server.version.startsWith('8.') || server.version.includes('MariaDB')) {
    throw new Error('Choisissez une instance MySQL 8 pour installer GSB.');
  }

  await connection.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [name]);
  await connection.query('USE ??', [name]);
  for (const file of await sqlFiles()) {
    const source = await readFile(new URL(file, databaseFolder), 'utf8');
    // Les mêmes fichiers peuvent être lancés manuellement dans le client MySQL.
    const statements = source.replace(/^CREATE DATABASE gsb [^;]*;|^USE gsb;/gm, '');
    if (/^\s*(?:USE\s|(?:CREATE|DROP)\s+DATABASE\b)/im.test(statements)) {
      throw new Error('Changement de base inattendu dans ' + file);
    }
    await connection.query(statements);
  }

  await connection.query("CREATE USER ?@'localhost' IDENTIFIED BY ?", [user, password]);
  await connection.query("GRANT SELECT, INSERT, UPDATE, DELETE ON ??.* TO ?@'localhost'", [name, user]);
  return { name, user, password };
}

async function main() {
  const testMode = process.argv.includes('--test');
  const output = new URL(testMode ? '../.env.test' : '../.env', import.meta.url);
  if (existsSync(output)) throw new Error('Configuration déjà présente. Consultez le guide de mise à jour.');
  const port = Number(process.env.DB_PORT || 3306);
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port,
    user: 'root',
    password: await askHidden('Mot de passe root de MySQL sur le port ' + port + ' : '),
    allowPublicKeyRetrieval: true,
    multipleStatements: true,
  });
  try {
    const settings = await installDatabase(connection, testMode);
    const config = [
      'HOST=127.0.0.1', 'PORT=3000', 'FRONT_ORIGIN=http://localhost:3000',
      'SESSION_SECRET=' + randomBytes(32).toString('hex'),
      'DB_HOST=127.0.0.1', 'DB_PORT=' + port,
      'DB_NAME=' + settings.name, 'DB_USER=' + settings.user, 'DB_PASSWORD=' + settings.password,
    ];
    await writeFile(output, config.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
    console.log(testMode ? 'Base de recette prête. Lancez npm run test:api.' : 'Base prête. Lancez npm run comptes-demo.');
  } finally {
    await connection.end();
  }
}

if (import.meta.main) {
  main().catch(error => {
    if (error.code === 'ER_DB_CREATE_EXISTS') {
      console.error('La base existe déjà. Suivez la procédure de mise à jour dans database/README.md.');
    } else {
      console.error('Installation interrompue.', error.code || error.message);
    }
    process.exitCode = 1;
  });
}
