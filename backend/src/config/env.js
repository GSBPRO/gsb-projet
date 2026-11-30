// Seul fichier qui lit process.env : le reste du code utilise cet objet.
const REQUIRED_VARIABLES = ['HOST', 'PORT', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];

// Mieux vaut refuser de démarrer que planter plus tard, à la première requête.
// On affiche les noms des variables, jamais leurs valeurs.
function checkRequiredVariables() {
  const missing = REQUIRED_VARIABLES.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`variables manquantes dans .env : ${missing.join(', ')} (voir .env.example)`);
  }
}

// Les variables d'environnement sont toujours du texte.
function readPort(name) {
  const port = Number(process.env[name]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} doit être un nombre entre 1 et 65535`);
  }
  return port;
}

function loadEnv() {
  checkRequiredVariables();
  return {
    host: process.env.HOST,
    port: readPort('PORT'),
    database: {
      host: process.env.DB_HOST,
      port: readPort('DB_PORT'),
      name: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    },
  };
}

function loadEnvOrStop() {
  try {
    return loadEnv();
  } catch (error) {
    console.error(`Configuration incorrecte : ${error.message}`);
    process.exit(1);
  }
}

export const env = loadEnvOrStop();
