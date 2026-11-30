import { appendFile, mkdir, readdir, unlink } from 'node:fs/promises';

// Journal (NF11) : un fichier par jour, une ligne JSON par événement, dans backend/logs/ (exclu de Git).
const LOGS_FOLDER = new URL('../../logs/', import.meta.url);
const RETENTION_MONTHS = 6;
const LOG_FILE_NAME = /^(?:erreurs|admin)-(\d{4}-\d{2}-\d{2})\.log$/;
// Par sécurité : même si un appel en transmet par erreur, ces champs ne sont jamais écrits.
const SENSITIVE_FIELD = /password|mot_?de_?passe|mdp|hash|cookie|token|secret|authorization|e?mail/i;

// Date locale : toISOString() donnerait la date UTC, fausse autour de minuit.
function dayOf(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function maskSensitiveFields(data) {
  // JSON.stringify appelle cette fonction pour chaque champ, même imbriqué.
  return JSON.stringify(data, (key, value) => (SENSITIVE_FIELD.test(key) ? '***' : value));
}

// Un journal qui échoue (disque plein…) ne doit jamais faire échouer la requête de l'utilisateur.
async function writeLine(journal, event) {
  const now = new Date();
  const line = maskSensitiveFields({ date: now.toISOString(), ...event });
  console.log(line);
  try {
    await mkdir(LOGS_FOLDER, { recursive: true });
    await appendFile(new URL(`${journal}-${dayOf(now)}.log`, LOGS_FOLDER), `${line}\n`);
  } catch (error) {
    console.error(`Journal non écrit : ${error.code}`);
  }
}

// Un message MySQL peut contenir une donnée (« Duplicate entry 'nom@site.fr' ») : on ne garde que son code.
function describeError(error) {
  const isDatabaseError = Boolean(error.sqlState);
  return {
    name: error.name,
    code: error.code,
    message: isDatabaseError ? undefined : error.message,
    // Seulement les lignes « at fichier:ligne » : la première ligne répète le message.
    stack: error.stack?.split('\n').filter((line) => line.trim().startsWith('at ')),
  };
}

// context : de quoi retrouver le problème, par exemple { method, path }.
export function logError(error, context = {}) {
  return writeLine('erreurs', { ...context, error: describeError(error) });
}

// Qui (adminId), quoi (action) et sur quoi. On note des id, jamais un nom ou un e-mail (NF05).
// Exemple : logAdminAction({ adminId: 4, action: 'COMPTE_DESACTIVE', targetType: 'UTILISATEUR', targetId: 2 });
export function logAdminAction({ adminId, action, targetType, targetId, details }) {
  return writeLine('admin', { adminId, action, targetType, targetId, details });
}

// RGPD : ne pas garder les journaux plus longtemps que nécessaire. Appelé au démarrage du serveur.
export async function deleteOldLogs() {
  const limit = new Date();
  limit.setMonth(limit.getMonth() - RETENTION_MONTHS);
  try {
    await mkdir(LOGS_FOLDER, { recursive: true });
    for (const fileName of await readdir(LOGS_FOLDER)) {
      // Seulement nos fichiers : le nom doit avoir exactement la forme attendue.
      const day = LOG_FILE_NAME.exec(fileName)?.[1];
      if (day && day < dayOf(limit)) await unlink(new URL(fileName, LOGS_FOLDER));
    }
  } catch (error) {
    console.error(`Anciens journaux non supprimés : ${error.code}`);
  }
}
