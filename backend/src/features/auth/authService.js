import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { transaction } from '../../config/database.js';
import { HttpError } from '../../errors/HttpError.js';
import * as repository from './authRepository.js';
import { checkPassword, normalizeEmail, readProfile } from './validators.js';

const BCRYPT_COST = 12;
// Un compte inconnu suit le même calcul bcrypt qu'un compte existant (NF04).
const dummyHash = bcrypt.hash(randomBytes(32).toString('hex'), BCRYPT_COST);

function canCompare(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 72;
}

export async function authenticate(body) {
  const email = normalizeEmail(body?.email);
  const credentials = email && email.length <= 255 ? await repository.findCredentials(email) : null;
  const password = body?.password;
  const matches = await bcrypt.compare(canCompare(password) ? password : '', credentials?.passwordHash ?? await dummyHash);
  if (!credentials?.user.active || !canCompare(password) || !matches) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email ou mot de passe incorrect.');
  }
  return { user: credentials.user, version: credentials.version };
}

export async function changePassword(user, version, body) {
  const { currentPassword, newPassword } = body ?? {};
  const credentials = await repository.findCredentials(user.email);
  if (!credentials || credentials.user.id !== user.id || credentials.version !== version) {
    throw new HttpError(401, 'SESSION_EXPIRED', 'Reconnectez-vous pour continuer.');
  }
  if (!canCompare(currentPassword) || !await bcrypt.compare(currentPassword, credentials.passwordHash)) {
    throw new HttpError(400, 'CURRENT', 'Le mot de passe actuel est incorrect.');
  }
  checkPassword(newPassword);
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'SAME', 'Le nouveau mot de passe doit être différent de l’ancien.');
  }
  const hash = await bcrypt.hash(newPassword, BCRYPT_COST);
  return transaction(async (connection) => {
    const changed = await repository.replacePassword(connection, user.id, version, hash);
    if (!changed) throw new HttpError(401, 'SESSION_EXPIRED', 'Reconnectez-vous pour continuer.');
    await repository.revokeSessions(connection, user.id);
    return repository.findAccount(connection, user.id);
  });
}

export function changeProfile(user, body) {
  const fields = readProfile(body, user.role);
  return transaction(async (connection) => {
    await repository.updateProfile(connection, user.id, fields);
    return repository.findAccount(connection, user.id);
  });
}
