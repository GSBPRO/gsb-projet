import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import session from 'express-session';
import { pool } from '../../config/database.js';
import { env } from '../../config/env.js';

const COOKIE_NAME = 'gsb.sid';
const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'strict',
  secure: env.frontOrigin.startsWith('https://'),
};

function fingerprint(id) {
  return createHash('sha256').update(id).digest();
}

// Le navigateur garde le cookie signé. MySQL ne reçoit qu'une empreinte de son identifiant.
// Durée absolue : les lectures ne prolongent pas la session et ne recréent jamais une session révoquée.
class MySqlStore extends session.Store {
  get(id, callback) {
    pool.execute(
      'SELECT donnees FROM SESSION_UTILISATEUR WHERE empreinte = ? AND expiration > UTC_TIMESTAMP(3)',
      [fingerprint(id)],
    ).then(([[row]]) => {
      // mysql2 décode les colonnes JSON de MySQL et laisse les colonnes texte telles quelles.
      return typeof row?.donnees === 'string' ? JSON.parse(row.donnees) : row?.donnees;
    }).then((data) => callback(null, data), callback);
  }

  set(id, data, callback) {
    const expires = data.cookie.expires.toISOString().slice(0, 23).replace('T', ' ');
    this.save(id, data, expires).then(() => callback(), callback);
  }

  async save(id, data, expires) {
    await pool.execute('DELETE FROM SESSION_UTILISATEUR WHERE expiration <= UTC_TIMESTAMP(3)');
    await pool.execute(
      `INSERT INTO SESSION_UTILISATEUR (empreinte, id_utilisateur, expiration, donnees)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE expiration = ?, donnees = ?`,
      [fingerprint(id), data.userId, expires, JSON.stringify(data), expires, JSON.stringify(data)],
    );
  }

  destroy(id, callback) {
    pool.execute('DELETE FROM SESSION_UTILISATEUR WHERE empreinte = ?', [fingerprint(id)])
      .then(() => callback(), callback);
  }
}

export function createSessionMiddleware() {
  return session({
    name: COOKIE_NAME,
    secret: env.sessionSecret,
    store: new MySqlStore(),
    cookie: { ...COOKIE_OPTIONS, maxAge: 8 * 60 * 60 * 1000 },
    resave: false,
    saveUninitialized: false,
  });
}

export async function startSession(req, userId, version) {
  // Renouveler l'identifiant après connexion et changement de mot de passe.
  await promisify(req.session.regenerate).call(req.session);
  req.session.userId = userId;
  req.session.version = version;
  await promisify(req.session.save).call(req.session);
}

export async function endSession(req, res) {
  await promisify(req.session.destroy).call(req.session);
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}
