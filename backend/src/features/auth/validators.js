import { HttpError } from '../../errors/HttpError.js';

export const PROFESSIONAL = 'Professionnel';
export const ADMIN = 'Administrateur';
export const SUPPLIER = 'Fournisseur';

export function checkPassword(value) {
  if (typeof value !== 'string' || value.length < 12 || Buffer.byteLength(value) > 72) {
    throw new HttpError(400, 'RULES', 'Utilisez au moins 12 caractères et au maximum 72 octets.');
  }
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value) || !/[^A-Za-z0-9]/.test(value)) {
    throw new HttpError(400, 'RULES', 'Ajoutez une majuscule, une minuscule, un chiffre et un caractère spécial.');
  }
}

export function requiredText(value, maxLength, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new HttpError(400, 'VALIDATION', `${label} est obligatoire et limité à ${maxLength} caractères.`);
  }
  return value.trim();
}

// Un champ facultatif laissé vide est enregistré à NULL.
export function optionalText(value, maxLength, label) {
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new HttpError(400, 'VALIDATION', `${label} est un texte limité à ${maxLength} caractères.`);
  }
  return value.trim() || null;
}

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function readEmail(value) {
  const email = normalizeEmail(value);
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'INVALID_EMAIL', 'Saisissez une adresse e-mail valide.');
  }
  return email;
}

export function readPhone(value) {
  if (typeof value !== 'string' || (value.trim() && !/^[\d .+()-]{6,20}$/.test(value.trim()))) {
    throw new HttpError(400, 'INVALID_PHONE', 'Le numéro de téléphone est invalide.');
  }
  return value.trim() || null;
}

function readPostalCode(value) {
  if (typeof value !== 'string' || !/^(?:\d{5})?$/.test(value.trim())) {
    throw new HttpError(400, 'INVALID_POSTAL_CODE', 'Le code postal comporte 5 chiffres.');
  }
  return value.trim() || null;
}

export function readProfile(input, role) {
  const fields = {};
  if (input?.phone !== undefined) fields.phone = readPhone(input.phone);
  if (role === PROFESSIONAL) {
    if (input?.profession !== undefined) fields.profession = requiredText(input.profession, 80, 'Le champ profession');
    if (input?.address !== undefined) fields.address = optionalText(input.address, 255, 'L’adresse');
    if (input?.postalCode !== undefined) fields.postalCode = readPostalCode(input.postalCode);
    if (input?.city !== undefined) fields.city = optionalText(input.city, 100, 'La ville');
  }
  if (!Object.keys(fields).length) {
    throw new HttpError(400, 'VALIDATION', 'Aucun champ modifiable reçu.');
  }
  return fields;
}

export function readId(value) {
  if (!['string', 'number'].includes(typeof value) || !/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new HttpError(400, 'INVALID_ID', 'Identifiant invalide.');
  }
  return Number(value);
}

// La liste blanche évite de modifier un statut ou un mot de passe via le formulaire de gestion.
export function readAccount(input, isNew) {
  const role = input?.role;
  if (![ADMIN, PROFESSIONAL, SUPPLIER].includes(role)) {
    throw new HttpError(400, 'INVALID_ROLE', 'Choisissez un profil valide.');
  }
  const account = {
    email: readEmail(input.email),
    firstName: requiredText(input.firstName, 100, 'Le prénom'),
    lastName: requiredText(input.lastName, 100, 'Le nom'),
    role,
    supplierId: role === SUPPLIER ? readId(input.supplierId) : null,
  };
  if (role === PROFESSIONAL) {
    account.profession = requiredText(input.profession, 80, 'Le champ profession');
    account.professionalNumber = requiredText(input.professionalNumber, 11, 'Le numéro professionnel');
    if (!/^(?:\d{9}|\d{11})$/.test(account.professionalNumber)) {
      throw new HttpError(400, 'INVALID_NUMBER', 'Le numéro ADELI comporte 9 chiffres et le RPPS 11 chiffres.');
    }
  }
  if (isNew) {
    checkPassword(input.temporaryPassword);
    account.temporaryPassword = input.temporaryPassword;
  }
  return account;
}
