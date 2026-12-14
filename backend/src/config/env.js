// Seul fichier qui lit process.env : le reste du code utilise cet objet.
const REQUIRED_VARIABLES = [
  'HOST', 'PORT', 'FRONT_ORIGIN', 'SESSION_SECRET',
  'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
];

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

// Une origine = protocole + nom + port, sans rien après : le navigateur l'envoie exactement sous cette forme.
function readOrigin(name) {
  const value = process.env[name];
  if (!URL.canParse(value) || new URL(value).origin !== value) {
    throw new Error(`${name} doit ressembler à http://localhost:5173, sans « / » à la fin`);
  }
  return value;
}

function loadEnv() {
  checkRequiredVariables();
  if (process.env.SESSION_SECRET.trim().length < 32) {
    throw new Error('SESSION_SECRET doit contenir au moins 32 caractères aléatoires.');
  }
  return {
    host: process.env.HOST,
    port: readPort('PORT'),
    frontOrigin: readOrigin('FRONT_ORIGIN'),
    sessionSecret: process.env.SESSION_SECRET,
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
