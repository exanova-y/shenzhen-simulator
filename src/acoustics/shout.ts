/**
 * A rider's shout, spoken by the browser's own speech synthesiser in Mandarin.
 * Pitched up and hurried, as a shout across a crowd is; outside Web Audio, so
 * the soundscape's mute must be checked before calling.
 */
const NEAR = 3 // metres; closer than this, full volume
const RATE = 1.35
const PITCH = 1.25

let voice: SpeechSynthesisVoice | null | undefined

/** A Mandarin voice if the system has one; found once, after the voice list has loaded. */
function mandarin(): SpeechSynthesisVoice | null {
  if (voice) return voice
  const voices = speechSynthesis.getVoices()
  // An empty list means the voices have not loaded yet: look again next time.
  if (voices.length === 0) return null
  voice =
    voices.find((v) => v.lang === 'zh-CN') ?? voices.find((v) => v.lang.startsWith('zh')) ?? null
  return voice
}

export function shout(text: string, distance: number): void {
  if (typeof speechSynthesis === 'undefined') return
  const line = new SpeechSynthesisUtterance(text)
  line.lang = 'zh-CN'
  line.voice = mandarin()
  line.rate = RATE
  line.pitch = PITCH
  line.volume = Math.min(1, NEAR / Math.max(distance, 0.1))
  // One rider at a time: a new shout cuts off the last.
  speechSynthesis.cancel()
  speechSynthesis.speak(line)
}
