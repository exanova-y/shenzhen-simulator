import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'
import { OCTOVOICE, VOCALIZATIONS } from '../src/street/octobotVoice.ts'

// Usage: op run --env-file .env.op -- pnpm octovoice [--force]
// Records every octobot line in src/street/octobotVoice.ts that has no clip yet.
// A library voice needs a paid ElevenLabs plan over the API.
if (!process.env.ELEVENLABS_API_KEY)
  throw new Error('ELEVENLABS_API_KEY unset; run via `op run --env-file .env.op --`')
const force = process.argv.includes('--force')
const out = 'public/sounds/octobot'
fs.mkdirSync(out, { recursive: true })

const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY })
const recorded = new Set<string>()
for (const [line, { file, say }] of Object.entries(VOCALIZATIONS)) {
  if (recorded.has(file)) continue
  recorded.add(file)
  const target = path.join(out, `${file}.mp3`)
  if (!force && fs.existsSync(target)) continue
  const audio = await client.textToSpeech.convert(OCTOVOICE, {
    modelId: 'eleven_v3',
    text: say,
    outputFormat: 'mp3_44100_128',
  })
  await pipeline(Readable.fromWeb(audio as never), fs.createWriteStream(target))
  console.log(`Saved ${target}  ← ${line}`)
}
