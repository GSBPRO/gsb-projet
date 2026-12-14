// Le serveur identifie la session avec un cookie HttpOnly sur la même origine.
// FormData conserve la délimitation choisie par le navigateur pour les images.
export async function api(path, { method = 'GET', body, signal } = {}) {
  const json = body !== undefined && !(body instanceof FormData);
  const headers = { Accept: 'application/json' };
  if (json) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      signal,
      headers,
      credentials: 'same-origin',
      body: json ? JSON.stringify(body) : body,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Connexion au serveur impossible. Vérifiez votre connexion et réessayez.');
  }

  if (response.status === 204) return null;
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;
  if (response.ok && isJson) return data;

  if (response.status === 401 && path !== '/auth/login') {
    window.dispatchEvent(new Event('gsb:unauthorized'));
  }
  const failure = new Error(data?.error?.message || 'Le service est momentanément indisponible. Réessayez plus tard.');
  failure.status = response.status;
  failure.code = data?.error?.code ?? 'UNAVAILABLE';
  failure.details = data?.error?.details;
  throw failure;
}
