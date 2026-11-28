export async function apiGet(path, { signal } = {}) {
  const response = await fetch(path, {
    headers: { Accept: 'application/json' },
    signal,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.error?.message || `Request failed with HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.code = payload?.error?.code || 'HTTP_ERROR';
    err.payload = payload;
    throw err;
  }
  return payload;
}
