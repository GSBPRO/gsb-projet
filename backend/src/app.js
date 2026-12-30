import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { authRoutes } from './features/auth/authRoutes.js';
import { createSessionMiddleware } from './features/auth/session.js';
import { catalogueRoutes } from './features/catalogue/catalogueRoutes.js';
import { healthRoutes } from './features/health/healthRoutes.js';
import { orderRoutes } from './features/orders/orderRoutes.js';
import { supplierRoutes } from './features/suppliers/supplierRoutes.js';
import { requireAuth } from './middlewares/auth.js';
import { checkOrigin } from './middlewares/checkOrigin.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';

// L'application est séparée de server.js : les tests pourront l'utiliser sans ouvrir de port.
export const app = express();

// Du moins coûteux au plus coûteux : une requête refusée n'est même pas lue.
// La démo locale peut être servie en HTTP sur la boucle locale.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      upgradeInsecureRequests: null,
      imgSrc: ["'self'", 'data:', 'blob:'],
    },
  },
}));
app.use(checkOrigin);
// Largement assez pour nos formulaires ; empêche de saturer la mémoire du serveur.
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRoutes);
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, createSessionMiddleware());
app.use('/api', authRoutes);
app.use('/api/admin/suppliers', supplierRoutes);
app.use('/api', requireAuth, catalogueRoutes, orderRoutes, notFound);

// Une fois le front compilé, npm start suffit pour la démo, y compris si on
// actualise une page interne. Les erreurs API restent au format JSON.
const front = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
app.use(compression());
app.use('/assets', express.static(front + 'assets', { immutable: true, maxAge: '1y' }));
app.use(express.static(front));
app.get('/{*page}', (req, res, next) => {
  if (!req.accepts('html') || req.path.includes('.')) return next();
  res.sendFile('index.html', { root: front }, (error) => {
    if (error?.code === 'ENOENT') return next();
    if (error) next(error);
  });
});

// Toujours en dernier, et dans cet ordre : d'abord l'adresse inconnue, puis toutes les erreurs.
app.use(notFound);
app.use(errorHandler);
