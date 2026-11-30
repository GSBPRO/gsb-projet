import express from 'express';
import { healthRoutes } from './routes/healthRoutes.js';

// L'application est séparée de server.js : les tests pourront l'utiliser sans ouvrir de port.
export const app = express();

// Ne pas annoncer qu'on utilise Express : inutile d'aider un attaquant à choisir ses failles.
app.disable('x-powered-by');

app.use('/api/health', healthRoutes);
