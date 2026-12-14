import { logError } from '../config/logger.js';
import { HttpError } from '../errors/HttpError.js';

// Traduit les erreurs d'Express (avant nos contrôleurs) en erreurs au message clair.
function toHttpError(error) {
  if (error instanceof HttpError) return error;
  if (error.type === 'entity.parse.failed') {
    return new HttpError(400, 'INVALID_JSON', 'Le format des données envoyées est incorrect.');
  }
  if (error.type === 'entity.too.large') {
    return new HttpError(413, 'TOO_LARGE', 'Les données envoyées sont trop volumineuses.');
  }
  // Autre requête refusée par Express, par exemple une adresse mal encodée.
  if (error.status >= 400 && error.status < 500) {
    return new HttpError(error.status, 'BAD_REQUEST', 'La requête est incorrecte.');
  }
  return null;
}

// Toutes les erreurs arrivent ici. Express reconnaît ce middleware à ses 4 paramètres : il faut garder next.
export function errorHandler(error, req, res, next) {
  // La réponse est déjà partie : on laisse Express fermer la connexion.
  if (res.headersSent) return next(error);

  let httpError = toHttpError(error);
  if (!httpError) {
    // Erreur imprévue : le détail reste sur le serveur (NF11).
    // Sans la partie après « ? » : une recherche peut contenir une donnée personnelle.
    logError(error, { method: req.method, path: req.originalUrl.split('?')[0] });
    httpError = new HttpError(500, 'INTERNAL_ERROR', 'Une erreur est survenue. Réessayez plus tard.');
  }
  const { status, code, message, details } = httpError;
  res.status(status).json({ error: { code, message, details } });
}
