import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const api = process.env.API_URL ?? 'http://127.0.0.1:8000'

/** Writes the service worker with the list of files in the build. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const template = readFileSync(new URL('./src/sw.template.js', import.meta.url), 'utf8')
      const names = Object.keys(bundle).filter((name) => name !== 'index.html').sort()
      const files = ['/', '/icon.svg', '/manifest.webmanifest', ...names.map((name) => `/${name}`)]
      // File names contain a hash of the content.
      const version = createHash('sha256').update(template).update(files.join()).digest('hex')
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('= __FILES__', `= ${JSON.stringify(files)}`)
          .replace("'okf-__VERSION__'", `'okf-${version.slice(0, 12)}'`),
      })
    },
  }
}

export default defineConfig({
  plugins: [vue(), serviceWorker()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // The content security policy does not permit data URLs.
  build: { assetsInlineLimit: 0 },
  server: { proxy: { '/api': api } },
  preview: { proxy: { '/api': api } },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
})
