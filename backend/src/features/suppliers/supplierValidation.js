import { optionalText, readEmail, readPhone, requiredText } from '../auth/validators.js';

// La liste blanche évite de modifier le statut depuis le formulaire.
export function readSupplier(input) {
  return {
    name: requiredText(input?.name, 150, 'Le nom du laboratoire'),
    email: readEmail(input.email),
    phone: readPhone(input.phone ?? ''),
    address: optionalText(input.address ?? '', 255, 'L’adresse'),
  };
}
