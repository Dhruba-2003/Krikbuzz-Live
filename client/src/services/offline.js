const db = new Promise((ok, fail) => {
  const req = indexedDB.open('krikbuzz', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('match')
  req.onsuccess = () => ok(req.result)
  req.onerror = () => fail(req.error)
}).catch(() => null)
export async function cacheMatch({ state, balls }) {
  const d = await db
  if (d)
    d.transaction('match', 'readwrite').objectStore('match').put({ state, balls, saved: Date.now() }, 'demo')
}
export async function restore() {
  const d = await db
  if (!d) return
  return new Promise((resolve) => {
    const q = d.transaction('match').objectStore('match').get('demo')
    q.onsuccess = () => resolve(q.result)
    q.onerror = () => resolve(null)
  })
}
