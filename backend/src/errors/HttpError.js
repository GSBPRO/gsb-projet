// Erreur prévue, dont le message peut être montré à l'utilisateur. Exemple dans un service :
//   throw new HttpError(409, 'INSUFFICIENT_STOCK', 'Stock insuffisant.');
// code : pour que le front reconnaisse l'erreur ; message : pour l'utilisateur.
export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
