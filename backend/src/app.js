import express from 'express';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { healthRoutes } from './routes/healthRoutes.js';

// L'application est séparée de server.js : les tests pourront l'utiliser sans ouvrir de port.
export const app = express();

// Ne pas annoncer qu'on utilise Express : inutile d'aider un attaquant à choisir ses failles.
app.disable('x-powered-by');

app.use(express.json());

app.use('/api/health', healthRoutes);

// Toujours en dernier, et dans cet ordre : d'abord l'adresse inconnue, puis toutes les erreurs.
app.use(notFound);
app.use(errorHandler);
