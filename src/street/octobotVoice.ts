// How the octobots' bubbles sound aloud, in the ElevenLabs voice below. No three.js.
//
// A bubble is mostly emoji and emoticons, which a voice would read out as symbols, so each line
// has its own spoken version (eleven_v3 audio tags in brackets set the delivery) and a file name.
// Clips are made by scripts/octovoice.ts into public/sounds/octobot/; a line without a clip
// stays a silent bubble.

/** ElevenLabs voice ocZQ262SsZb9RIxcQBOj, chosen for the octobots. */
export const OCTOVOICE = 'ocZQ262SsZb9RIxcQBOj'

/** Each line a bubble can show: the clip's file name (no extension) and what is said. */
export const VOCALIZATIONS: Record<string, { file: string; say: string }> = {
  ':)': { file: 'smile', say: '[giggles] hehe!' },
  '<3': { file: 'heart', say: '[softly] love you!' },
  ':D': { file: 'grin', say: '[laughs] yay!' },
  '^_^': { file: 'happy', say: '[happily] hehe~' },
  '♡': { file: 'aww', say: '[softly] awww!' },
  '🐙': { file: 'octopus', say: '[excited] octopus!' },
  '💖': { file: 'love-it', say: '[happily] I love it here!' },
  '✨': { file: 'sparkly', say: '[excited] sparkly!' },
  '(◕‿◕)': { file: 'hiii', say: '[giggles] hiii!' },
  '🥰': { file: 'sigh', say: '[sighs happily] aww...' },
  '💕': { file: 'beep-boop', say: '[cheerfully] beep boop, love you!' },
  '🫧': { file: 'blub', say: '[playfully] blub blub.' },
  '🫧 :)': { file: 'blub-giggle', say: '[giggles] blub!' },
  '🌊 <3': { file: 'wheee', say: '[happily] wheee!' },
  '🐙🫧': { file: 'splish', say: '[playfully] splish splash!' },
  '👋 :)': { file: 'hi-hi', say: '[cheerfully] hi hi!' },
  'hi :D': { file: 'hi', say: '[excited] hiii!' },
  // The bubble says uwu; aloud it is a giggle instead, which says it better.
  "uwu I'm octopus!!": { file: 'uwu', say: "[giggles] I'm octopus!" },
  'that one friend who is too into octopi!!!': { file: 'yay', say: '[excited] octopi!!!' },
  // Said to a friend (octobotBanter.ts).
  'hi friend!': { file: 'hi-friend', say: '[warmly] hi friend!' },
  hehe: { file: 'hehe', say: '[giggles] hehe!' },
  'you too!': { file: 'you-too', say: '[happily] you too!' },
  '🐙💕': { file: 'octo-love', say: '[affectionately] octopi!' },
  'ooh!': { file: 'ooh', say: '[curious] ooh!' },
  'blub :)': { file: 'blub-smile', say: '[playfully] blub!' },
  'ah!': { file: 'ah', say: '[startled] ah!' },
  ':(': { file: 'frown', say: '[sadly] owww...' },
  'born too late to explore the earth, born just in time to explore computers :>': {
    file: 'born-too-late',
    say: '[wistful] born too late to explore the earth... [happily] born just in time to explore computers!',
  },
  'goodnight moonbeam': { file: 'goodnight-moonbeam', say: '[softly] goodnight, moonbeam.' },
  'hey skybeam': { file: 'hey-skybeam', say: '[cheerfully] hey, skybeam!' },
}

// The grinning face and the written cheer use the same recorded "yay!".
VOCALIZATIONS['yay!!!'] = VOCALIZATIONS[':D']

/** The mixer's name for a line's clip, or null for a line with no voice. */
export const clipOf = (line: string) =>
  VOCALIZATIONS[line] ? `octobot:${VOCALIZATIONS[line].file}` : null
