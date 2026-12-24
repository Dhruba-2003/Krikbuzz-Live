import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import WebSocket from 'ws'
import { attachHub } from '../src/websocket/hub.js'

process.env.GEMINI_API_KEY = 'mock-only'
const { fixture } = await import('./matchFixture.js')

test('moderation, persistence, socket delivery and per-account rate limit', async t => {
  const { app, server, game, request, signup, url } = await fixture(t)
  const hub = attachHub(server, game.getState)
  t.after(() => hub.close())
  app.locals.broadcast = hub.broadcast
  const fan = await signup('chatfan')
  const other = await signup('secondfan')
  const ws = new WebSocket(url.replace('http', 'ws') + '/ws?matchId=demo&since=0')
  const [sync] = await once(ws, 'message')
  assert.equal(JSON.parse(sync).type, 'sync_complete')

  let decision = { blocked: true }
  const realFetch = globalThis.fetch
  t.mock.method(globalThis, 'fetch', async (address, options) => {
    if (!address.startsWith('https://generativelanguage.googleapis.com/')) return realFetch(address, options)
    assert.equal(options.headers['x-goog-api-key'], 'mock-only')
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(decision) }] } }] })
  })
  const send = (text, token = fan) => request('chat', { text }, token)
  assert.equal((await request('chat', { text: 'hi' })).status, 401)
  assert.equal((await send('   ')).status, 400)
  assert.equal((await send('you idiot')).status, 422)
  assert.equal((await send('model rejection')).status, 422)
  decision = {}
  assert.equal((await send('invalid model response')).status, 503)
  decision = { blocked: false }
  const received = once(ws, 'message', { signal: AbortSignal.timeout(5000) })
  assert.equal((await send('Great shot!')).status, 200)
  const event = JSON.parse((await received)[0])
  assert.equal(event.type, 'chat')
  assert.equal(event.message.text, 'Great shot!')
  assert.equal((await send('Nice!')).status, 200)
  const limited = await send('Too soon')
  assert.equal(limited.status, 429)
  assert.ok(Number(limited.headers.get('Retry-After')) > 0)
  assert.equal((await send('Good game', other)).status, 200)
  const { messages } = await (await request('chat')).json()
  assert.deepEqual(messages.map(m => m.text), ['Great shot!', 'Nice!', 'Good game'])
})
