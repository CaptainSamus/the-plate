import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Serves the recipe API routes (import, tidy) during local development. */
function recipeApi(): Plugin {
  const routes: Record<string, [string, string]> = {
    '/api/import-recipe': ['/server/recipe.ts', 'handleImportRequest'],
    '/api/tidy-recipe': ['/server/tidy.ts', 'handleTidyRequest'],
    '/api/kroger': ['/server/kroger.ts', 'handleKrogerRequest'],
    '/api/read-receipt': ['/server/receipt.ts', 'handleReceiptRequest'],
    '/api/read-label': ['/server/label.ts', 'handleLabelRequest'],
  }
  return {
    name: 'recipe-api',
    configureServer(server) {
      for (const [path, [file, fn]] of Object.entries(routes)) {
        server.middlewares.use(path, async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.end()
            return
          }
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          let body: unknown = null
          try {
            body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          } catch {
            /* handled below as an empty request */
          }
          const mod = await server.ssrLoadModule(file)
          const gate = await server.ssrLoadModule('/server/gate.ts')
          const pass = req.headers['x-plate-passcode']
          const { status, json } = (await gate.checkCaller(req.headers.authorization)) ??
            (await mod[fn](body, Array.isArray(pass) ? pass[0] : pass))
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(json))
        })
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  // Make the API keys and passcode from .env.local visible to the dev API.
  const env = loadEnv(mode, process.cwd(), '')
  for (const k of ['ANTHROPIC_API_KEY', 'IMPORT_PASSCODE', 'KROGER_CLIENT_ID', 'KROGER_CLIENT_SECRET', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'ALLOWED_EMAILS']) {
    process.env[k] = env[k] ?? '' // empty = not set; also clears a value removed from the file
  }

  return {
    base: './',
    server: { host: true },
    plugins: [
      react(),
      recipeApi(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: 'The Plate',
          short_name: 'The Plate',
          description: 'A calorie counter, food log, and a book of meals you love.',
          theme_color: '#f6f2ea',
          background_color: '#f6f2ea',
          display: 'standalone',
          start_url: './',
          scope: './',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          // Android: lets you pick "The Plate" from the Share menu in Instagram, TikTok, etc.
          share_target: {
            action: './',
            method: 'GET',
            params: { title: 'share_title', text: 'share_text', url: 'share_url' },
          },
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png}', '**/*-latin-*.woff2'],
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
    ],
  }
})
