import { logAdminAction } from '../../config/logger.js';
import { HttpError } from '../../errors/HttpError.js';
import * as db from './supplierRepository.js';
import { readSupplier } from './supplierValidation.js';

// Chaque opération tient en une requête : MySQL la valide ou la refuse en entier.
async function applyChange(adminId, action, work) {
  let id;
  try {
    id = await work();
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'DUPLICATE_SUPPLIER', 'Un laboratoire utilise déjà cette adresse e-mail.');
    }
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      throw new HttpError(409, 'SUPPLIER_USED', 'Ce laboratoire a des produits ou des comptes. Vous pouvez le désactiver.');
    }
    throw error;
  }
  if (!id) throw new HttpError(404, 'NOT_FOUND', 'Laboratoire introuvable.');
  await logAdminAction({ adminId, action, targetType: 'FOURNISSEUR', targetId: id });
  return id;
}

export function listSuppliers() {
  return db.listSuppliers();
}

export async function createSupplier(adminId, body) {
  const fields = readSupplier(body);
  const id = await applyChange(adminId, 'LABORATOIRE_CREE', () => db.insertSupplier(fields));
  return { id, ...fields, active: true };
}

export async function updateSupplier(adminId, id, body) {
  const fields = readSupplier(body);
  await applyChange(adminId, 'LABORATOIRE_MODIFIE', () => db.updateSupplier(id, fields));
  return { id, ...fields };
}

// Un laboratoire désactivé garde ses fiches, mais elles quittent le catalogue (condition PUBLISHED).
export function setSupplierActive(adminId, id, active) {
  if (typeof active !== 'boolean') throw new HttpError(400, 'INVALID_STATUS', 'Statut du laboratoire invalide.');
  return applyChange(adminId, active ? 'LABORATOIRE_ACTIVE' : 'LABORATOIRE_DESACTIVE', () => db.setActive(id, active));
}

export function deleteSupplier(adminId, id) {
  return applyChange(adminId, 'LABORATOIRE_SUPPRIME', () => db.deleteSupplier(id));
}
