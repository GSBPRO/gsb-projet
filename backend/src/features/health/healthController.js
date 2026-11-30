import { isDatabaseAvailable } from '../../config/database.js';
import { HttpError } from '../../errors/HttpError.js';

// Sert à vérifier que l'API et la base répondent, sans donner de détail technique au navigateur.
// Express 5 transmet tout seul l'erreur d'une fonction async à errorHandler.
export async function getHealth(req, res) {
  if (!(await isDatabaseAvailable())) {
    throw new HttpError(503, 'DATABASE_UNAVAILABLE', 'Le service est momentanément indisponible.');
  }
  res.json({ status: 'ok', database: 'ok' });
}
