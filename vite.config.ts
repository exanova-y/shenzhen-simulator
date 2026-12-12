import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { ledger } from './scripts/ledger.ts'
import { sceneGlb } from './scripts/sceneGlb.ts'

// The loading screen alone, at /load, and the rendering pipeline, at /pipeline: the dev server
// would otherwise answer either with the street's own page (its single-page fallback), so the
// bare path is sent on to /load/ or /pipeline/
const loadPage: Plugin = {
  name: 'load-page',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url !== '/load' && request.url !== '/pipeline') return next()
      response.writeHead(302, { Location: `${request.url}/` })
      response.end()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), loadPage, ledger(), sceneGlb()],
  // Three pages: the street, its loading screen alone, and the rendering pipeline.
  build: {
    rollupOptions: {
      input: { main: 'index.html', load: 'load/index.html', pipeline: 'pipeline/index.html' },
    },
  },
})
