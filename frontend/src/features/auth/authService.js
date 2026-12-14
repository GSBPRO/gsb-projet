import { api } from '../../utils/api.js';

export function login(email, password) {
  return api('/auth/login', { method: 'POST', body: { email, password } });
}

export function logout() {
  return api('/auth/logout', { method: 'POST' });
}

// Une session absente est normale au premier affichage. Une panne de l'API doit rester visible.
export async function restoreSession(signal) {
  const { user } = await api('/auth/session', { signal });
  return user;
}

export function changePassword(currentPassword, newPassword) {
  return api('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } });
}

export function updateProfile(fields) {
  return api('/me', { method: 'PUT', body: fields });
}
