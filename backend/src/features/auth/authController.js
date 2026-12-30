import { authenticate, changePassword, changeProfile } from './authService.js';
import { endSession, startSession } from './session.js';

export async function login(req, res) {
  const { user, version } = await authenticate(req.body); //On vérifie l'email et le mot de passe, puis on récupère l'utilisateur et la version de sa session.
  await startSession(req, user.id, version);
  res.json(user);
}

export async function logout(req, res) {
  await endSession(req, res);
  res.sendStatus(204);
}

export function profile(req, res) {
  res.json(req.user);
}

export async function updatePassword(req, res) {
  const version = req.session.version;
  const user = await changePassword(req.user, version, req.body);
  await startSession(req, user.id, version + 1);
  res.json(user);
}

export async function updateProfile(req, res) {
  res.json(await changeProfile(req.user, req.body));
}
