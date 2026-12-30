import { api } from '../../utils/api.js';
import { isValidEmail, isValidPhone } from '../auth/validators.js';

export function listSuppliers() {
  return api('/admin/suppliers');
}

// Aide à la saisie : le serveur refait les mêmes contrôles (NF03).
export function validateSupplier(input) {
  const found = {};
  if (!input.name.trim()) found.name = 'Saisissez le nom du laboratoire.';
  if (!isValidEmail(input.email)) found.email = 'Saisissez une adresse e-mail valide.';
  if (!isValidPhone(input.phone)) found.phone = 'Saisissez un numéro valide (chiffres, espaces, + . -).';
  return found;
}

export function saveSupplier(id, fields) {
  return id
    ? api(`/admin/suppliers/${id}`, { method: 'PUT', body: fields })
    : api('/admin/suppliers', { method: 'POST', body: fields });
}

export function setSupplierActive(id, active) {
  return api(`/admin/suppliers/${id}/active`, { method: 'PATCH', body: { active } });
}

export function deleteSupplier(id) {
  return api(`/admin/suppliers/${id}`, { method: 'DELETE' });
}
