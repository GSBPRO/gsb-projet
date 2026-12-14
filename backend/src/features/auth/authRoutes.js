import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { readSession, requireAuth, requireSession } from '../../middlewares/auth.js';
import { userRoutes } from '../users/userRoutes.js';
import * as auth from './authController.js';

function limitAttempts() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Trop de tentatives. Réessayez dans 15 minutes.' } },
  });
}

export const authRoutes = Router();
// Sur l'écran d'accueil une session absente est normale. Les données privées
// restent soumises aux contrôles de requireSession et requireAuth.
authRoutes.get('/auth/session', async (req, res) => {
  res.json({ user: await readSession(req) });
});
authRoutes.post('/auth/login', limitAttempts(), auth.login);
authRoutes.post('/auth/logout', auth.logout);
authRoutes.get('/auth/me', requireSession, auth.profile);
authRoutes.put('/auth/password', requireSession, limitAttempts(), auth.updatePassword);
authRoutes.get('/me', requireAuth, auth.profile);
authRoutes.put('/me', requireAuth, auth.updateProfile);
authRoutes.use('/admin/users', userRoutes);
