import { app } from './app.js';

// 127.0.0.1 : le serveur n'est joignable que depuis ce PC, pas depuis le réseau.
const HOST = '127.0.0.1';
const PORT = 3000;

app.listen(PORT, HOST, (error) => {
  // Express 5 transmet ici les erreurs de démarrage, par exemple un port déjà utilisé.
  if (error) {
    console.error(`Le serveur n'a pas démarré : ${error.message}`);
    process.exit(1);
  }
  console.log(`API GSB : http://${HOST}:${PORT}`);
});
