import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'
import { EXCHANGES } from '../src/street/dialogue.ts'
import { ALEXEY, YUDHISTER } from '../src/speeches.ts'
import { COMPLAINTS, WARNINGS } from '../src/street/escooters.ts'
import { takeFile, type Voice } from '../src/street/diction.ts'

// Usage:
//   op run --env-file .env.op -- pnpm cast audition   list library voices that could play each part
//   op run --env-file .env.op -- pnpm cast            record every line that has no take yet
// A take is kept once made (credits are spent per character): delete its mp3 to record it again.
// Voices are ids from the ElevenLabs library, overridable per run, e.g.
// VOICE_YUDHISTER=<id> op run ... -- pnpm cast. Library voices need a paid plan over the API.
const VOICES: Record<string, string | undefined> = {
  // Alexey Guzey: a Russian man speaking English with his accent (Serghei).
  guzey: process.env.VOICE_GUZEY ?? 'VWn5H8QtWmGveRyuuGU7',
  // Yudhister: Nathan (high-pitched nerd, young American), the user's pick.
  yudhister: process.env.VOICE_YUDHISTER ?? 'g2W4HAjKvdW93AmsjsOx',
  // Two couriers in a hurry, yelling in Mandarin; lines alternate between them. Men only, the
  // user's call: the female Mandarin voices all read as narration, not a shout across a street.
  riderA: process.env.VOICE_RIDER_A ?? 'YBS7vt5CeZiqlZYGamwR', // Jerry Lin, Taiwan Mandarin, deep
  riderB: process.env.VOICE_RIDER_B ?? 'frg6uDhHqwcCUe0XBbpp', // Yang, standard Mandarin, mature
  // The walker, speaking to Alexey: a Russian voice reading English, the user's pick
  // (first try: wIzYfKZE8c87XZD7bDLH). Read with the multilingual model, below.
  walker: process.env.VOICE_WALKER ?? 'hU3rD0Yk7DoiYULTX1pD',
}
// What each part is looked up by in `audition`.
const CASTING = {
  guzey: { gender: 'male', accent: 'russian', language: 'en' },
  rider: { language: 'zh' },
}

// Lines the user wanted hurried after hearing them: tempo applied to the take with ffmpeg's
// atempo, which keeps the pitch (a faster playback rate would raise the voice too).
const TEMPO: Record<string, number> = { '让一让！': 1.2, '我赶时间啊！': 1.2 }

/** Speeds a take up in place by `tempo`, pitch unchanged. */
function hurry(file: string, tempo: number): void {
  const tmp = `${file}.tmp.mp3`
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-filter:a', `atempo=${tempo}`, tmp])
  fs.renameSync(tmp, file)
}

const SOUNDS = 'public/sounds'
const MANIFEST = 'src/street/diction.json'

if (!process.env.ELEVENLABS_API_KEY)
  throw new Error('ELEVENLABS_API_KEY unset; run via `op run --env-file .env.op --`')
const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY })

async function audition(): Promise<void> {
  for (const [part, filter] of Object.entries(CASTING)) {
    const { voices } = await client.voices.getShared({ pageSize: 12, ...filter })
    console.log(`\n${part}:`)
    for (const v of voices)
      console.log(
        `  ${v.voiceId}  ${v.name} (${v.accent ?? '?'}, ${v.age ?? '?'})  ${v.previewUrl}`,
      )
  }
}

/** Every line to record: who says it, in which voice, and how it is delivered. */
function script(): { voice: Voice; text: string; speaker: string; tagged: string }[] {
  // The lakeside talk, and Yudhister's "Oh dear." when Alexey faints.
  const lines: [string, string][] = [...EXCHANGES.flat(), ['yudhister', YUDHISTER.faint]]
  const talk = lines.map(([speaker, text]) => ({
    voice: speaker as Voice,
    text,
    speaker,
    tagged: text,
  }))
  // eleven_v3 reads bracketed audio tags as direction, not words.
  const shouts = [...WARNINGS, ...COMPLAINTS].map(({ zh }, i) => ({
    voice: 'rider' as Voice,
    text: zh,
    speaker: i % 2 ? 'riderB' : 'riderA',
    tagged: `[shouting] [impatient] ${zh}`,
  }))
  // The walker's voice was cloned from Russian speech and reads English without an accent
  // unless told to (multilingual v2 takes no direction; v3 does). The long complaint is
  // also rushed and nervous, the user's direction.
  const walker = Object.values(ALEXEY).map(({ speech }) => ({
    voice: 'walker' as Voice,
    text: speech,
    speaker: 'walker',
    tagged: `[strong Russian accent] ${speech === ALEXEY.complain.speech ? '[excited] [quick] [anxious] ' : ''}${speech}`,
  }))
  return [...talk, ...shouts, ...walker]
}

function seconds(file: string): number {
  const probe = ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]
  return Math.round(Number(execFileSync('ffprobe', probe).toString()) * 100) / 100
}

async function record(): Promise<void> {
  // Rebuilt from the takes on disk each run, so reworded lines drop out.
  const manifest: Record<Voice, Record<string, number>> = {
    guzey: {},
    yudhister: {},
    rider: {},
    walker: {},
  }
  for (const { voice, text, speaker, tagged } of script()) {
    const file = path.join(SOUNDS, takeFile(voice, text))
    const id = VOICES[speaker]
    if (!fs.existsSync(file)) {
      if (!id) {
        console.log(`skip  ${speaker}: no voice (VOICE_${speaker.toUpperCase()})  ${text}`)
        continue
      }
      fs.mkdirSync(path.dirname(file), { recursive: true })
      const audio = await client.textToSpeech.convert(id, {
        modelId: 'eleven_v3',
        text: tagged,
        outputFormat: 'mp3_44100_128',
        // v3's most expressive setting: the narrators' default reads a shout as a line.
        ...(voice === 'rider' && { voiceSettings: { stability: 0 } }),
      })
      await pipeline(Readable.fromWeb(audio as never), fs.createWriteStream(file))
      if (TEMPO[text]) hurry(file, TEMPO[text])
      console.log(`take  ${file}  ${text}`)
    }
    manifest[voice][text] = seconds(file)
  }
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`wrote ${MANIFEST}`)
}

await (process.argv[2] === 'audition' ? audition() : record())
