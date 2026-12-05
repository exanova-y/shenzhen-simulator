import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { ledger } from './scripts/ledger.ts'

// The loading screen alone, at /load: the dev server would otherwise answer /load with the
// street's own page (its single-page fallback), so the bare path is sent on to /load/.
const loadPage: Plugin = {
  name: 'load-page',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url !== '/load') return next()
      response.writeHead(302, { Location: '/load/' })
      response.end()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), loadPage, ledger()],
  // Two pages: the street, and its loading screen alone.
  build: {
    rollupOptions: {
      input: { main: 'index.html', load: 'load/index.html' },
    },
  },
})
