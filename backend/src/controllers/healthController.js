import { isDatabaseAvailable } from '../config/database.js';

// Sert à vérifier que l'API et la base répondent, sans donner de détail technique au navigateur.
export async function getHealth(req, res) {
  if (await isDatabaseAvailable()) {
    res.json({ status: 'ok', database: 'ok' });
  } else {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
}
