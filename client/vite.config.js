import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'scorecard-offline-shell',
      apply: 'build',
      writeBundle() {
        const assets = ['/', '/index.html', '/manifest.webmanifest', '/mark.svg',
          '/icon-192.png', '/icon-512.png', ...readdirSync('dist/assets').map(file => '/assets/' + file)]
        const source = readFileSync('sw.js', 'utf8')
        const hash = createHash('sha256').update(source)
        for (const file of assets.slice(1)) hash.update(file).update(readFileSync('dist' + file))
        writeFileSync('dist/sw.js', source
          .replace('__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 16)))
          .replace('__ASSETS__', JSON.stringify(assets)))
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
      '/ws': { target: 'ws://127.0.0.1:4000', ws: true },
    },
  },
})
