import { createWriteStream } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import type { Plugin } from 'vite'

/**
 * Receives the scene the page exports (src/scene/SceneGltfExport.tsx): POST /__scene with
 * a glTF binary writes blender/scene.glb. Dev server only (`apply: 'serve'`). Streamed to
 * disk, since a street with its textures runs to hundreds of megabytes.
 */
const FILE = resolve('blender/scene.glb')
const ROUTE = '/__scene'

export function sceneGlb(): Plugin {
  return {
    name: 'scene-glb',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(ROUTE, async (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          return response.end()
        }
        try {
          await mkdir(resolve('blender'), { recursive: true })
          await pipeline(request, createWriteStream(FILE))
          response.statusCode = 204
        } catch {
          response.statusCode = 500
        }
        response.end()
      })
    },
  }
}
