export async function api(path, token, body) {
  const r = await fetch('/api/matches/demo' + path, {
    cache: 'no-store',
    method: body ? 'POST' : 'GET',
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const result = await r.json().catch(() => ({}))
  if (!r.ok)
    throw Error(
      result.error ||
        (r.status === 401
          ? 'Sign in again to continue.'
          : r.status === 429
            ? 'Too many requests. Try again shortly.'
            : 'Unable to connect. Please retry.')
    )
  return result
}
