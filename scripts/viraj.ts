import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'
import { LINES, slug, VIRAJ } from '../src/street/dubbing.ts'

// Usage: op run --env-file .env.op -- pnpm viraj [--force]
// Records every line in src/street/cast.ts that has no clip yet, in Viraj's voice.
// Library voices need a paid ElevenLabs plan over the API.
if (!process.env.ELEVENLABS_API_KEY)
  throw new Error('ELEVENLABS_API_KEY unset; run via `op run --env-file .env.op --`')
const force = process.argv.includes('--force')
const out = 'public/sounds/viraj'
fs.mkdirSync(out, { recursive: true })

// What to say where the bubble's spelling would be read out letter by letter or flat.
// eleven_v3 takes bracketed audio tags for delivery.
const SPOKEN: Record<string, string> = {
  'Mind your own business!': '[annoyed] Mind your own business!',
  'Who asked you?!': '[irritated] Who asked you?!',
  'Hahaha okay, fair': '[laughs] Hahaha, okay, fair.',
  'lol busted': '[laughs] lol, busted.',
  lol: '[chuckles] lolll.',
  hahahah: '[laughing] hahahah!',
  xd: '[laughs] ex dee.',
  LMAOOO: '[laughing hard] le maoooo!',
  bruh: 'bruuh.',
  ong: 'on god.',
  iykyk: 'if you know, you know.',
  'not the cat 😭': '[laughing] noo, not the cat!',
  'oh— sorry': '[surprised] oh — sorry!',
}

const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY })
for (const line of LINES) {
  const file = path.join(out, `${slug(line)}.mp3`)
  if (!force && fs.existsSync(file)) continue
  const audio = await client.textToSpeech.convert(VIRAJ, {
    modelId: 'eleven_v3',
    text: SPOKEN[line] ?? line,
    outputFormat: 'mp3_44100_128',
  })
  await pipeline(Readable.fromWeb(audio as never), fs.createWriteStream(file))
  console.log(`Saved ${file}  ← ${line}`)
}
