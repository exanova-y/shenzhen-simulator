import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'

// Usage: op run --env-file .env.op -- pnpm voice "<text>" <out-name> [voiceId]
// Default voice is premade "Adam"; free-tier keys may only use premade or own voices.
// Adapted from scripts/voice.tsx; the key comes from 1Password via `op run`, never a file.
const [text, name = 'voice', voiceId = 'pNInz6obpgDQGcFmaJgB'] = process.argv.slice(2)
if (!text) throw new Error('usage: pnpm voice "<text>" <out-name> [voiceId]')
if (!process.env.ELEVENLABS_API_KEY)
  throw new Error('ELEVENLABS_API_KEY unset; run via `op run --env-file .env.op --`')

const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY })
// eleven_v3 honours bracketed audio tags such as [shouting], useful for street PA delivery.
const audio = await client.textToSpeech.convert(voiceId, {
  modelId: 'eleven_v3',
  text,
  outputFormat: 'mp3_44100_128',
})

const out = path.join('public/sounds', `${name}.mp3`)
await pipeline(Readable.fromWeb(audio as never), fs.createWriteStream(out))
console.log(`Saved ${out}`)
