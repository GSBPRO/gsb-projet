import { HttpError } from '../errors/HttpError.js';
import { findSessionUser } from '../features/auth/authRepository.js';

// Le serveur relit le profil à chaque requête pour appliquer immédiatement les changements de droits.
export async function readSession(req) {
  const { userId, version } = req.session;
  return userId && version ? findSessionUser(userId, version) : null;
}

export async function requireSession(req, res, next) {
  const user = await readSession(req);
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Connectez-vous pour continuer.');
  req.user = user;
  next();
}

export function requirePasswordChanged(req, res, next) {
  if (req.user.mustChangePassword) {
    throw new HttpError(403, 'PASSWORD_REQUIRED', 'Modifiez votre mot de passe provisoire pour continuer.');
  }
  next();
}

// Express accepte les tableaux de middlewares. Seuls /auth/me et /auth/password contournent le second contrôle.
export const requireAuth = [requireSession, requirePasswordChanged];

export function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!roles.includes(req.user?.role)) {
      throw new HttpError(403, 'FORBIDDEN', 'Votre profil ne permet pas cette action.');
    }
    next();
  };
}
