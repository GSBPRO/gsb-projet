import { HttpError } from '../../errors/HttpError.js';

export function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Valeurs reçues en JSON (nombres) ou en multipart (textes). Rejeter tableaux, booléens et exponentiels.
export function numberValue(value) {
  if (typeof value === 'number') return value;
  return typeof value === 'string' && /^-?\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}

export function validId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function readId(value) {
  const id = numberValue(value);
  if (!validId(id)) throw new HttpError(400, 'INVALID_ID', 'Identifiant incorrect.');
  return id;
}

export function invalidForm(fields) {
  return new HttpError(400, 'VALIDATION', 'Vérifiez les champs du produit.', fields);
}

export function productFields(body, user, creating, hasImage) {
  const supplier = user.role === 'Fournisseur';
  const fields = {
    name: cleanText(body.name),
    description: cleanText(body.description),
    format: cleanText(body.format),
    categoryId: numberValue(body.categoryId),
    laboratoryId: supplier ? user.supplierId : numberValue(body.laboratoryId),
    priceHt: numberValue(body.priceHt),
    vatRate: numberValue(body.vatRate),
  };
  const errors = {};
  if (!fields.name || fields.name.length > 120) errors.name = 'Nom obligatoire, 120 caractères maximum.';
  if (!fields.format || fields.format.length > 80) errors.format = 'Conditionnement obligatoire, 80 caractères maximum.';
  if (!fields.description || fields.description.length > 1000) {
    errors.description = 'Description obligatoire, 1 000 caractères maximum.';
  }
  if (!validId(fields.categoryId)) errors.categoryId = 'Choisissez une catégorie.';
  if (!validId(fields.laboratoryId)) errors.laboratoryId = 'Choisissez un fournisseur.';
  if (!(fields.priceHt > 0 && fields.priceHt <= 100000) || !/^\d+(\.\d{1,2})?$/.test(String(fields.priceHt))) {
    errors.priceHt = 'Prix HT positif jusqu’à 100 000 €, avec au plus deux décimales.';
  }
  if (![2.1, 5.5, 10, 20].includes(fields.vatRate)) errors.vatRate = 'Choisissez un taux de TVA proposé.';
  if (creating) {
    fields.stock = numberValue(body.stock);
    if (!Number.isInteger(fields.stock) || fields.stock < 0 || fields.stock > 100000) {
      errors.stock = 'Indiquez un stock entier de 0 à 100 000.';
    }
    if (supplier && !hasImage) errors.image = 'Joignez une photo pour proposer le produit.';
  }
  // Ni liens distants ni contenu encodé librement. Seul un fichier contrôlé par le serveur est accepté.
  if (body.image !== undefined) errors.image = 'Le champ image doit être un fichier.';
  if (Object.keys(errors).length) throw invalidForm(errors);
  return fields;
}
