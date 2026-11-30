import express from 'express';
import helmet from 'helmet';
import { healthRoutes } from './features/health/healthRoutes.js';
import { checkOrigin } from './middlewares/checkOrigin.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';

// L'application est séparée de server.js : les tests pourront l'utiliser sans ouvrir de port.
export const app = express();

// Du moins coûteux au plus coûteux : une requête refusée n'est même pas lue.
app.use(helmet()); // en-têtes de sécurité ; retire aussi X-Powered-By, qui annonce Express
app.use(checkOrigin);
// Largement assez pour nos formulaires ; empêche de saturer la mémoire du serveur.
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRoutes);

// Toujours en dernier, et dans cet ordre : d'abord l'adresse inconnue, puis toutes les erreurs.
app.use(notFound);
app.use(errorHandler);
