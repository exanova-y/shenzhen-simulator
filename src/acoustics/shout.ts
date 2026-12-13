/**
 * A shout across the street, spoken by the browser's own speech synthesiser:
 * scooter riders' heckles and the crowd's bump outcries. Pitched up and hurried,
 * as a shout across a crowd is; outside Web Audio, so the soundscape's mute must
 * be checked before calling.
 */
const NEAR = 3 // metres; closer than this, full volume
const RATE = 1.35
const PITCH = 1.25

const found = new Map<string, SpeechSynthesisVoice | null>()

/** A voice for `lang` ('zh' or 'en') if the system has one; found once, after the voice list has loaded. */
function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (found.get(lang)) return found.get(lang) ?? null
  const voices = speechSynthesis.getVoices()
  // An empty list means the voices have not loaded yet: look again next time.
  if (voices.length === 0) return null
  const exact = lang === 'zh' ? 'zh-CN' : 'en-US'
  const voice = voices.find((v) => v.lang === exact) ?? voices.find((v) => v.lang.startsWith(lang))
  found.set(lang, voice ?? null)
  return voice ?? null
}

export function shout(text: string, distance: number, pitch = PITCH, level = 1): void {
  if (level === 0 || typeof speechSynthesis === 'undefined') return
  // Han characters say Mandarin; anything else ("my bad") is English.
  const lang = /[㐀-鿿]/.test(text) ? 'zh' : 'en'
  const line = new SpeechSynthesisUtterance(text)
  line.lang = lang === 'zh' ? 'zh-CN' : 'en-US'
  line.voice = voiceFor(lang)
  line.rate = RATE
  line.pitch = pitch
  line.volume = level * Math.min(1, NEAR / Math.max(distance, 0.1))
  // One voice at a time: a new shout cuts off the last.
  speechSynthesis.cancel()
  speechSynthesis.speak(line)
}
