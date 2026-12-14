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

// Toutes les opérations d'une transaction doivent utiliser la même connexion du pool.
export async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      connection.destroy();
      logError(rollbackError, { event: 'ROLLBACK_IMPOSSIBLE' });
    }
    throw error;
  } finally {
    connection.release();
  }
}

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
