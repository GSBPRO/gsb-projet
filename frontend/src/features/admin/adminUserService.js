import { api } from '../../utils/api.js';
import { ROLES } from '../auth/roles.js';
import { isValidEmail, passwordError } from '../auth/validators.js';

export async function listUsers() {
  const [users, laboratories] = await Promise.all([api('/admin/users'), api('/admin/suppliers')]);
  return { users, laboratories };
}

export function validateUser(input, { isNew }) {
  const found = {};
  if (!input.firstName.trim()) found.firstName = 'Saisissez le prénom.';
  if (!input.lastName.trim()) found.lastName = 'Saisissez le nom.';
  if (!isValidEmail(input.email)) found.email = 'Saisissez une adresse e-mail valide.';
  if (!Object.values(ROLES).includes(input.role)) found.role = 'Choisissez un profil.';
  if (input.role === ROLES.supplier && !input.supplierId) found.supplierId = 'Choisissez un laboratoire.';
  if (input.role === ROLES.professional) {
    if (!input.profession.trim()) found.profession = 'Saisissez la profession.';
    if (!/^(?:\d{9}|\d{11})$/.test(input.professionalNumber.trim())) {
      found.professionalNumber = 'Saisissez 9 chiffres pour un numéro ADELI ou 11 chiffres pour un RPPS.';
    }
  }
  if (isNew) {
    const rule = passwordError(input.temporaryPassword);
    if (rule) found.temporaryPassword = rule;
  }
  return found;
}

// Évite de transmettre des données du profil précédent après un changement de rôle dans le formulaire.
function accountFields(input) {
  const { firstName, lastName, email, role } = input;
  const fields = { firstName, lastName, email, role };
  if (role === ROLES.supplier) fields.supplierId = Number(input.supplierId);
  if (role === ROLES.professional) {
    fields.profession = input.profession;
    fields.professionalNumber = input.professionalNumber;
  }
  return fields;
}

export function createUser(input) {
  return api('/admin/users', {
    method: 'POST',
    body: { ...accountFields(input), temporaryPassword: input.temporaryPassword },
  });
}

export function updateUser(userId, input) {
  return api(`/admin/users/${userId}`, { method: 'PUT', body: accountFields(input) });
}

export function setUserActive(userId, active) {
  return api(`/admin/users/${userId}/active`, { method: 'PATCH', body: { active } });
}

export function deleteUser(userId) {
  return api(`/admin/users/${userId}`, { method: 'DELETE' });
}
