import mysql from 'mysql2/promise';
import { env } from './env.js';
import { logError } from './logger.js';

// Un pool garde des connexions ouvertes et les réutilise : en ouvrir une par requête serait lent.
export const pool = mysql.createPool({
  host: env.database.host,
  port: env.database.port,
  database: env.database.name,
  user: env.database.user,
  password: env.database.password,
  connectionLimit: 10,
  connectTimeout: 5000,
  // MySQL 8 envoie sa clé publique pour chiffrer le mot de passe. Sans TLS, on ne l'accepte que sur ce PC.
  allowPublicKeyRetrieval: env.database.host === '127.0.0.1',
});

// Renvoie vrai ou faux : le détail de l'erreur reste dans le journal du serveur (NF11).
export async function isDatabaseAvailable() {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    logError(error, { event: 'BASE_INDISPONIBLE' });
    return false;
  }
}
