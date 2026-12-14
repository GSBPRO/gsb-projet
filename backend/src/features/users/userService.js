import bcrypt from 'bcrypt';
import { transaction } from '../../config/database.js';
import { logAdminAction } from '../../config/logger.js';
import { HttpError } from '../../errors/HttpError.js';
import { findAccount, listAccounts, revokeSessions } from '../auth/authRepository.js';
import { PROFESSIONAL, SUPPLIER, readAccount } from '../auth/validators.js';
import * as users from './userRepository.js';

export async function listUsers({ q, role, active }) {
  const accounts = await listAccounts();
  const search = typeof q === 'string' ? q.trim().toLowerCase() : '';
  return accounts.filter((account) => {
    if (role && role !== account.role) return false;
    if (active && String(account.active) !== active) return false;
    return `${account.firstName} ${account.lastName} ${account.email}`.toLowerCase().includes(search);
  });
}

async function lockAccount(connection, userId) {
  const user = await findAccount(connection, userId, true);
  if (!user) throw new HttpError(404, 'NOT_FOUND', 'Compte introuvable.');
  return user;
}

async function removeProfileIfCartEmpty(connection, user) {
  if (await users.lockCartHasItems(connection, user.professionalId)) {
    throw new HttpError(409, 'CART_NOT_EMPTY', 'Ce panier contient des articles. Demandez au professionnel de le vider ou désactivez son compte.');
  }
  await users.removeProfessional(connection, user.id);
}

async function verifySupplier(connection, account) {
  if (account.role === SUPPLIER && !await users.activeSupplier(connection, account.supplierId)) {
    throw new HttpError(400, 'INVALID_SUPPLIER', 'Choisissez un laboratoire actif.');
  }
}

// Les contraintes MySQL restent valables si deux administrateurs enregistrent en même temps.
// Ne jamais renvoyer le message MySQL brut, qui peut contenir des données personnelles.
async function applyChange(adminId, action, work) {
  let account;
  try {
    account = await transaction(work);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'DUPLICATE_ACCOUNT', 'Cette adresse e-mail ou ce numéro professionnel est déjà utilisé.');
    }
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      throw new HttpError(409, 'ACCOUNT_HISTORY', 'Ce compte est lié à un historique. Vous pouvez le désactiver.');
    }
    throw error;
  }
  await logAdminAction({ adminId, action, targetType: 'UTILISATEUR', targetId: account.id });
  return account;
}

export async function createUser(adminId, body) {
  const account = readAccount(body, true);
  const hash = await bcrypt.hash(account.temporaryPassword, 12);
  return applyChange(adminId, 'COMPTE_CREE', async (connection) => {
    await verifySupplier(connection, account);
    const id = await users.insertUser(connection, account, hash);
    if (account.role === PROFESSIONAL) await users.insertProfessional(connection, id, account);
    return findAccount(connection, id);
  });
}

export function updateUser(adminId, userId, body) {
  return applyChange(adminId, 'COMPTE_MODIFIE', async (connection) => {
    const current = await lockAccount(connection, userId);
    const account = readAccount({ ...current, ...body }, false);
    const roleChanged = current.role !== account.role;
    if (userId === adminId && roleChanged) {
      throw new HttpError(409, 'SELF', 'Vous ne pouvez pas changer votre propre profil d’accès.');
    }
    await verifySupplier(connection, account);
    if (current.role === PROFESSIONAL && roleChanged) await removeProfileIfCartEmpty(connection, current);
    await users.updateUser(connection, userId, account);
    if (account.role === PROFESSIONAL) {
      if (roleChanged) await users.insertProfessional(connection, userId, account);
      else await users.updateProfessional(connection, userId, account);
    }
    if (roleChanged || current.supplierId !== account.supplierId || (userId !== adminId && current.email !== account.email)) {
      await revokeSessions(connection, userId);
    }
    return findAccount(connection, userId);
  });
}

export function setUserActive(adminId, userId, active) {
  if (typeof active !== 'boolean') throw new HttpError(400, 'INVALID_STATUS', 'Statut de compte invalide.');
  if (adminId === userId && !active) throw new HttpError(409, 'SELF', 'Vous ne pouvez pas désactiver votre propre compte.');
  return applyChange(adminId, active ? 'COMPTE_ACTIVE' : 'COMPTE_DESACTIVE', async (connection) => {
    await lockAccount(connection, userId);
    await users.setActive(connection, userId, active);
    if (!active) await revokeSessions(connection, userId);
    return findAccount(connection, userId);
  });
}

export function deleteUser(adminId, userId) {
  if (adminId === userId) throw new HttpError(409, 'SELF', 'Vous ne pouvez pas supprimer votre propre compte.');
  return applyChange(adminId, 'COMPTE_SUPPRIME', async (connection) => {
    const user = await lockAccount(connection, userId);
    if (user.role === PROFESSIONAL) await removeProfileIfCartEmpty(connection, user);
    await users.deleteUser(connection, userId);
    return user;
  });
}
