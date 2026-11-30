import { HttpError } from '../errors/HttpError.js';

// Placé après toutes les routes : si on arrive ici, aucune ne correspond.
export function notFound(req, res, next) {
  next(new HttpError(404, 'NOT_FOUND', 'Cette adresse n’existe pas.'));
}
