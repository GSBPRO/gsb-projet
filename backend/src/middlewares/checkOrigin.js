import { env } from '../config/env.js';
import { HttpError } from '../errors/HttpError.js';

// Le navigateur indique dans Origin le site qui envoie la requête ; une page web ne peut pas le falsifier.
// Un autre site ne peut donc pas agir à la place d'un utilisateur connecté (attaque CSRF).
// Sans Origin, la requête passe : c'est une simple lecture du site lui-même, ou un outil hors navigateur.
// Ce n'est donc PAS un contrôle d'accès : la session et le rôle restent vérifiés sur chaque route (NF02).
export function checkOrigin(req, res, next) {
  const origin = req.get('Origin');
  if (origin !== undefined && origin !== env.frontOrigin) {
    throw new HttpError(403, 'FORBIDDEN_ORIGIN', 'Cette requête vient d’un site non autorisé.');
  }
  next();
}
