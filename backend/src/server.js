import { app } from './app.js';
import { env } from './config/env.js';
import { deleteOldLogs } from './config/logger.js';

deleteOldLogs();

app.listen(env.port, env.host, (error) => {
  // Express 5 transmet ici les erreurs de démarrage, par exemple un port déjà utilisé.
  if (error) {
    console.error(`Le serveur n'a pas démarré : ${error.message}`);
    process.exit(1);
  }
  console.log(`API GSB : http://${env.host}:${env.port}`);
});
