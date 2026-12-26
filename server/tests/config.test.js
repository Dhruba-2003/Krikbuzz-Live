import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from 'dotenv'

test('public environment template has empty credential fields', () => {
  const template = parse(readFileSync(new URL('../../.env.example', import.meta.url)))
  for (const field of ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD', 'GEMINI_API_KEY']) {
    assert.ok(template[field] === '', 'Keep ' + field + ' blank in .env.example')
  }
})
