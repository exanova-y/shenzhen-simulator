# Sound sources

## Alexey’s explosion effect

`explosion-5-15.mp3` is the 5–15 second excerpt of the user-supplied
`epic-explosion-split-at-15s.mp3` (WebM/Opus), transcoded at original speed.

## Played: steps and splashes

All four recordings are in the public domain (one dedicated by its author through PDSounds, three
under CC0), so no credit is required; they are credited here and in the app's footer anyway.

| Files          | Recording                       | Author      | Licence       | Page                                                               |
| -------------- | ------------------------------- | ----------- | ------------- | ------------------------------------------------------------------ |
| step-1…4.wav   | Footsteps on Old Concrete Slabs | SiriusS19YT | CC0 1.0       | https://freesound.org/people/SiriusS19YT/sounds/868548/            |
| grass-1…4.wav  | Hiking Boot Footsteps on Grass  | Fission9    | CC0 1.0       | https://freesound.org/people/Fission9/sounds/521587/               |
| bush-1…4.wav   | Walking through dry bushes      | NachtmahrTV | CC0 1.0       | https://freesound.org/people/NachtmahrTV/sounds/618113/            |
| splash-1…4.wav | Bathtub water splashes          | gradha      | Public domain | https://commons.wikimedia.org/wiki/File:Bathtub_water_splashes.ogg |

The Freesound recordings were cut from their high-quality MP3 previews, the splashes from the
Ogg file on Wikimedia Commons (PDSounds record 775).

### Processing (ffmpeg)

Each file is one take cut from the recording: one footstep, one splash, or one 0.45 s burst of
rustling picked where the bushes recording is loudest and free of cracks. Mono, a 3 ms fade-in
(40 ms for bushes), a fade-out over the last 60 ms (steps), 150 ms (bushes) or 250 ms (splashes),
peak set to −3 dBFS, 16-bit
WAV. WAV rather than MP3 because MP3 pads the start with silence, which would put every step late.

```sh
ffmpeg -ss START -t LENGTH -i in -ac 1 -ar RATE \
  -af "volume=GAIN,afade=t=in:d=0.003,afade=t=out:st=LENGTH-FADE:d=FADE" -c:a pcm_s16le out.wav
```

| File         | Start (s) | Length (s) | Gain (dB) | Rate (Hz) |
| ------------ | --------- | ---------- | --------- | --------- |
| step-1.wav   | 0.015     | 0.28       | +11.0     | 44100     |
| step-2.wav   | 1.881     | 0.30       | −0.9      | 44100     |
| step-3.wav   | 3.243     | 0.32       | +11.4     | 44100     |
| step-4.wav   | 4.515     | 0.38       | +1.6      | 44100     |
| grass-1.wav  | 0.100     | 0.34       | +7.1      | 44100     |
| grass-2.wav  | 0.803     | 0.26       | +6.4      | 44100     |
| grass-3.wav  | 2.275     | 0.42       | +10.5     | 44100     |
| grass-4.wav  | 3.053     | 0.28       | +6.7      | 44100     |
| bush-1.wav   | 1.44      | 0.45       | +23.3     | 44100     |
| bush-2.wav   | 5.56      | 0.45       | +25.7     | 44100     |
| bush-3.wav   | 10.48     | 0.45       | +26.6     | 44100     |
| bush-4.wav   | 17.54     | 0.45       | +21.5     | 44100     |
| splash-1.wav | 3.547     | 1.10       | +2.4      | 32000     |
| splash-2.wav | 17.051    | 0.90       | +2.5      | 32000     |
| splash-3.wav | 20.873    | 1.15       | +3.7      | 32000     |
| splash-4.wav | 25.033    | 1.40       | +0.6      | 32000     |

## Played: scooter horn and motor

All cut from Freesound high-quality MP3 previews; all CC0 1.0 except horn-2, which is CC BY 3.0
and must be credited (below). None is of a Chinese 电动车 itself: no clearly licensed recording of one was found on Freesound or
Wikimedia Commons. These are the nearest genuine recordings of the same kind of machine.

| Files      | Recording                              | Author                 | Licence   | Page                                                   |
| ---------- | -------------------------------------- | ---------------------- | --------- | ------------------------------------------------------ |
| horn-1.wav | Car horn beep beep two beeps honk honk | AmishRob               | CC0 1.0   | https://freesound.org/people/AmishRob/sounds/423990/   |
| horn-2.wav | Car Horn Honk                          | etcd_09 (Elena Teresa) | CC BY 3.0 | https://freesound.org/people/etcd_09/sounds/435497/    |
| horn-3.wav | R12-42-Old Car Horn.wav                | craigsmith             | CC0 1.0   | https://freesound.org/people/craigsmith/sounds/479994/ |
| motor.wav  | Electric Scooter Loop.WAV              | pkri                   | CC0 1.0   | https://freesound.org/people/pkri/sounds/587511/       |

The horns are three steady horn tones, each about 2 s, one picked at random per warning; the app
cuts its presses from the tone in one of five rhythms (`src/acoustics/klaxon.ts`). horn-1 is one
beep of AmishRob's small car horn (a remix of a recording by Chippy569); horn-2 is etcd_09's full
car horn; horn-3 is the long honk from a reel of 1930s–60s Hollywood horn effects (craigsmith's
Red Library pack). Credit for horn-2: "Car Horn Honk" by etcd_09 (Elena Teresa), CC BY 3.0,
https://creativecommons.org/licenses/by/3.0/; stretched to a sustained tone and level-matched. They replaced the electronic horn of a Gazelle CityZen speed pedelec (gecop,
https://freesound.org/people/gecop/sounds/543034/, CC0), whose thin ~2.15 kHz beep was too faint
in the street. The
motor is described by its author only as an electric scooter's motor, looped; it is almost all
above 4 kHz, a controller whine near 7.8 kHz over broadband hiss. Unused candidates: an
e-bike's melody horn from Vietnam (https://freesound.org/people/SieuAmThanh/sounds/840433/, CC0,
tunes rather than a beep, with children talking over it) and an electric scooter's wheel spun
free on a stand (https://freesound.org/people/IENBA/sounds/697379/, CC0, a 74 Hz hum with no
road in it).

### Processing (ffmpeg)

Horns as for the steps above: mono, 48 kHz, 3 ms fade-in, 60 ms fade-out, peak −3 dBFS, 16-bit
WAV. Each horn is stretched to a steady tone: its attack, then copies of its steady middle
joined by equal-power crossfades, then its release, peak −3 dBFS; horn-1 is then lowered 4.3 dB
so the three average within 0.5 dB. Loudness across the joins varies by under 2.5 dB. The motor loop as for the brook below (2 s equal-power crossfade of tail into head), but
left at the preview's 32 kHz and kept as WAV: MP3's start padding would put a gap in the loop.

| File       | Start (s) | Length (s)                                  | Gain (dB) | Rate (Hz) |
| ---------- | --------- | ------------------------------------------- | --------- | --------- |
| horn-1.wav | 0.135     | middle 0.152–0.195 × 64, 12 ms fades → 2.01 | −7.3      | 48000     |
| horn-2.wav | 0.00      | middle 0.05–0.55 × 4, 40 ms fades → 2.00    | +6.8      | 48000     |
| horn-3.wav | 2.24      | middle 2.30–2.95 × 4, 40 ms fades → 2.56    | +12.0     | 48000     |
| motor.wav  | 1.00      | 11.50 → 9.50 looped                         | −2.8      | 32000     |

The motor's last 4 s are skipped: the preview grows about 5 dB louder there.

## Played: distant traffic horns

All CC0 1.0 on Freesound, cut from the high-quality MP3 previews (licence checked on each page,
2026-12-03). None is a Shenzhen vehicle; they are the fullest-bodied horns of each kind found.
Cars were chosen for a strong 300–800 Hz body (two-tone or rich harmonic stacks), not a thin
electronic beep; the scooters' own horn (horn-1.wav) is not used for this layer.

| Files          | Recording                                                  | Author                 | Licence | Page                                                               |
| -------------- | ---------------------------------------------------------- | ---------------------- | ------- | ------------------------------------------------------------------ |
| car-horn-1…2   | Car Horn_Irritated driver stuck in traffic.wav             | wanaki                 | CC0 1.0 | https://freesound.org/people/wanaki/sounds/569613/                 |
| car-horn-3     | Car Horn                                                   | danlucaz               | CC0 1.0 | https://freesound.org/people/danlucaz/sounds/517673/               |
| car-horn-4     | Car Horn Honk.wav                                          | DeVern                 | CC0 1.0 | https://freesound.org/people/DeVern/sounds/349922/                 |
| car-horn-5     | Car Horn sound                                             | Legnalegna55           | CC0 1.0 | https://freesound.org/people/Legnalegna55/sounds/545015/           |
| car-horn-6     | Car Horn Skoda Fabia                                       | innov8_Music           | CC0 1.0 | https://freesound.org/people/innov8_Music/sounds/871628/           |
| truck-horn-1   | Loud truck horn in front of a tent jail prison (Texas)     | felix.blume            | CC0 1.0 | https://freesound.org/people/felix.blume/sounds/667749/            |
| truck-horn-2…3 | truck throaty real horn honks annoyed angry echo Gaza 2016 | kyles                  | CC0 1.0 | https://freesound.org/people/kyles/sounds/406888/                  |
| moped-horn-1…3 | 13FMikovaA_simson klakson.wav (a Simson moped)             | 13FPanska_Mikova_Adela | CC0 1.0 | https://freesound.org/people/13FPanska_Mikova_Adela/sounds/378351/ |

Each take is one press of the horn; the app makes taps, runs and leans by cutting a take short
(`acoustics/traffic.ts`), so takes are long enough for the longest press of their vehicle. Mono,
48 kHz, 5 ms fade-in, a fade-out over the last 60–150 ms, peak set to −3 dBFS, 16-bit WAV. The
gain was measured on the faded cut, then applied.

```sh
ffmpeg -ss START -t LENGTH -i in -ac 1 -ar 48000 \
  -af "volume=GAIN,afade=t=in:d=0.005,afade=t=out:st=LENGTH-FADE:d=FADE" -c:a pcm_s16le out.wav
```

| File             | Start (s) | Length (s) | Fade (s) | Gain (dB) |
| ---------------- | --------- | ---------- | -------- | --------- |
| car-horn-1.wav   | 0.70      | 1.34       | 0.08     | −2.3      |
| car-horn-2.wav   | 5.00      | 1.72       | 0.08     | −2.2      |
| car-horn-3.wav   | 0.02      | 1.20       | 0.10     | +9.1      |
| car-horn-4.wav   | 2.52      | 0.44       | 0.06     | −2.0      |
| car-horn-5.wav   | 4.97      | 0.47       | 0.06     | +5.7      |
| car-horn-6.wav   | 0.31      | 0.30       | 0.06     | −0.2      |
| truck-horn-1.wav | 1.62      | 2.66       | 0.15     | +6.3      |
| truck-horn-2.wav | 7.12      | 1.86       | 0.15     | +5.6      |
| truck-horn-3.wav | 0.22      | 1.12       | 0.12     | +7.7      |
| moped-horn-1.wav | 0.44      | 0.58       | 0.08     | +10.8     |
| moped-horn-2.wav | 2.50      | 0.52       | 0.08     | +11.1     |
| moped-horn-3.wav | 3.70      | 0.48       | 0.08     | +10.8     |

Unused candidates (all CC0): Honda Civic double (zerolagtime, 66586; energy mostly near 2.8 kHz,
thin), DuranBurrus 547667 (weak), a Vietnamese truck (SieuAmThanh, 870205; engine roar over the
horn), kyles 637923 (two short toots under heavy road noise), ikbenraar 570603 (a melody horn),
a Jawa motorcycle klaxon (13FPanska_Mikova_Adela, 378336).

## Played: distant crowd chatter

| File      | Recording                                   | Author       | Licence | Page                                                     |
| --------- | ------------------------------------------- | ------------ | ------- | -------------------------------------------------------- |
| crowd.wav | Urban commercial pedestrian street ambience | lastraindrop | CC0 1.0 | https://freesound.org/people/lastraindrop/sounds/716384/ |

A weekend pedestrian street in the centre of Liuzhou, China (Zoom H1n), people walking and
talking. From the high-quality MP3 preview: the steadiest 90 s (3–93 s in, loudness within
±1 dB), looped by an equal-power 3 s crossfade of 93–96 s into 3–6 s, mono, 11 025 Hz (the app
low-passes it at 1.8 kHz anyway), +11 dB to peak −3.4 dBFS, 16-bit WAV so the loop has no gap.

## Played: the public security announcement

| File    | Recording | Author  | Licence | Page                                                |
| ------- | --------- | ------- | ------- | --------------------------------------------------- |
| psa.mp3 | C PSA.wav | bodawei | CC0 1.0 | https://freesound.org/people/bodawei/sounds/614133/ |

Recorded in Huaqiangbei itself: the author notes the public security announcement plays there
about every five minutes, which the loudspeaker post on the lake shore reproduces. From the
high-quality MP3 preview, whole (82.6 s), mono, re-encoded at 96 kb/s, peak −1 dBFS. The street
echoes are in the recording, so the app only takes off the bottom below 180 Hz.

## Generated: the phone scold and the phone reader

| File               | Text                                                           | Voice                      | Model     |
| ------------------ | -------------------------------------------------------------- | -------------------------- | --------- |
| stop-scrolling.mp3 | `[shouting] Stop scrolling your phone!`                        | ElevenLabs premade "Adam"  | eleven_v3 |
| viraj/*.mp3 (20)   | the Indian phone reader's English lines (`src/street/cast.ts`) | ElevenLabs library "Viraj" | eleven_v3 |

Synthesised by `scripts/voice.ts` and `scripts/viraj.ts` (the scold 1.7 s, mono, 44.1 kHz, 128 kb/s). ElevenLabs output is usable
under the account's plan terms; free-tier output requires attribution to ElevenLabs.

## Played: recorded speech (`voices/`)

Every lakeside line and every scooter rider's shout, recorded by `scripts/cast.ts` (`pnpm cast`)
with ElevenLabs `eleven_v3`, mp3 at 44.1 kHz, 128 kb/s. Each file is named
`<voice>-<hash of the text>.mp3`; lengths are in `src/street/diction.json`. All are library
voices, used under the account's paid plan.

| Files                              | Part                                                              | ElevenLabs voice (id)                                                         | Delivery                                                                    |
| ---------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| guzey-*.mp3                        | Alexey Guzey, 15 lines                                            | Serghei, Russian accent (VWn5H8QtWmGveRyuuGU7)                                | as written                                                                  |
| yudhister-*.mp3                    | Yudhister, 15 lines                                               | Nathan (g2W4HAjKvdW93AmsjsOx)                                                 | as written                                                                  |
| rider-*.mp3                        | scooter riders, 10 Mandarin shouts                                | Jerry Lin (YBS7vt5CeZiqlZYGamwR) and Yang (frg6uDhHqwcCUe0XBbpp), alternating | `[shouting] [impatient]`, stability 0                                       |
| walker-*.mp3, raging-at-alexey.mp3 | the walker to Alexey, 3 lines (the complaint renamed by the user) | Russian male (hU3rD0Yk7DoiYULTX1pD)                                           | `[strong Russian accent]`; the complaint also `[excited] [quick] [anxious]` |

## Not played: auditions (`auditions/`)

Alternative takes kept for comparison; nothing in the game loads them.

| File                               | Text                                        | ElevenLabs voice (id) | Delivery                                                      |
| ---------------------------------- | ------------------------------------------- | --------------------- | ------------------------------------------------------------- |
| complaint-gFcKfxqtoqX7YTZPWDm6.mp3 | the complaint to Alexey (`ALEXEY.complain`) | gFcKfxqtoqX7YTZPWDm6  | `[thick Russian accent] [annoyed] [anxious]`, eleven_v3, 52 s |

## Played: the flautist's tune

| File                 | Recording                                       | Source               | Licence                               |
| -------------------- | ----------------------------------------------- | -------------------- | ------------------------------------- |
| butterfly-lovers.mp3 | Butterfly Lovers (梁祝), dizi cover, 2 min 14 s | supplied by the user | not recorded; check before publishing |

From the user's file "Butterfly Lovers Dizi Cover｜《梁祝》破茧为重生，化蝶终相逢…". Mono, 44.1 kHz,
96 kb/s, a 0.8 s fade-in and a 3 s fade-out so the rounds join without a click:

```sh
ffmpeg -i in.mp3 -ac 1 -ar 44100 -af "afade=t=in:d=0.8,afade=t=out:st=130.6:d=3" -b:a 96k butterfly-lovers.mp3
```

## Played: cicadas and crickets

| Files         | Recording                        | Author                        | Licence                 | Page                                                                                                        |
| ------------- | -------------------------------- | ----------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| cicada-1.wav  | cicadas.wav (pine forest, Italy) | fraska2                       | CC0 1.0                 | https://freesound.org/people/fraska2/sounds/434675/                                                         |
| cicada-2.wav  | cicadas.wav (swamp road, summer) | cognito perceptu              | CC0 1.0                 | https://freesound.org/people/cognito%20perceptu/sounds/163688/                                              |
| cicada-3.wav  | cicadas buzzing, heat bug, 9 am  | freesound_community (Pixabay) | Pixabay Content License | https://pixabay.com/sound-effects/nature-200822-cicadas-buzzing-insect-heat-bug-filtered-mono-pec-9am-23502 |
| cricket-1.wav | AMBIENCE NIGHT FIELD CRICKET 01  | sengjinn                      | CC0 1.0                 | https://freesound.org/people/sengjinn/sounds/175020/                                                        |
| cricket-2.wav | crickets                         | FreethinkerAnon               | CC0 1.0                 | https://freesound.org/people/FreethinkerAnon/sounds/129678/                                                 |

The Freesound four are cut from their high-quality MP3 previews; cicada-3 from the MP3 the user
downloaded from Pixabay (the one take here that is not CC0: free to use in a project without
credit, but not to redistribute on its own). Each is the steadiest 6.5 s of its recording (the
least spread of one-second RMS levels), downmixed to mono at 32 kHz, gained to about −27 dBFS
RMS, and made a seamless 6 s loop: its last 0.5 s is crossfaded (equal power) into its first.

| File          | Start (s) | Gain (dB) |
| ------------- | --------- | --------- |
| cicada-1.wav  | 22        | +17.1     |
| cicada-2.wav  | 30        | −4.5      |
| cicada-3.wav  | 75        | +6.3      |
| cricket-1.wav | 40        | +18.6     |
| cricket-2.wav | 5         | +5.1      |

```sh
ffmpeg -ss START -t 6.5 -i in -filter_complex "[0]aresample=32000,pan=mono|c0=0.5*c0+0.5*c1,
  volume=GAIN,asplit=3[x][y][z];[x]atrim=0:0.5,afade=t=in:d=0.5:curve=qsin[a];
  [y]atrim=6:6.5,asetpts=PTS-STARTPTS,afade=t=out:d=0.5:curve=qsin[b];[a][b]amix=inputs=2:normalize=0[h];
  [z]atrim=0.5:6,asetpts=PTS-STARTPTS[m];[h][m]concat=n=2:v=0:a=1,alimiter=limit=0.7:level=false" \
  -c:a pcm_s16le out.wav
```

## No longer played: water.mp3, leaves.mp3

The looped brook and rustling leaves were removed from the app; the files remain.

Both clips are from Wikimedia Commons, used under Creative Commons Attribution
licences. They were looped, mixed to mono and levelled for this project as
described below. The changes are ours; the recordings are the authors'.

| File       | Recording                         | Author        | Licence   | Page                                                                        |
| ---------- | --------------------------------- | ------------- | --------- | --------------------------------------------------------------------------- |
| water.mp3  | Brook sound (a brook near Göreme) | TwoWings      | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Brook_sound.ogg                     |
| leaves.mp3 | Rustling leaves                   | Gravity Sound | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Rustling_leaves_(Gravity_Sound).wav |

Licences: https://creativecommons.org/licenses/by/3.0 and
https://creativecommons.org/licenses/by/4.0

## Processing (ffmpeg)

1. Prefilter. Water: high-pass at 60 Hz to remove rumble. Leaves: keep 4.7–15.5 s (this skips
   a quieter opening and a sharp crack at 15.8 s), then low-pass at 7 kHz so the rustle sounds
   like a canopy overhead rather than leaves handled at the ear.
2. Mono, since the app pans each voice itself.
3. Seamless loop: the clip minus its first 2 s, crossfaded equal-power (`qsin`) into those
   first 2 s. The end then runs straight back into the start.
4. Levelled to about −24.5 LUFS, limited to a −3.4 dBFS peak, MP3 at 96 kb/s.

```sh
ffmpeg -i in -filter_complex "[0:a]PREFILTER,aformat=channel_layouts=mono,asplit[a][b];\
[a]atrim=start=2,asetpts=PTS-STARTPTS[tail];[b]atrim=end=2,asetpts=PTS-STARTPTS[head];\
[tail][head]acrossfade=d=2:c1=qsin:c2=qsin" loop.wav
ffmpeg -i loop.wav -af "volume=GAIN,alimiter=limit=0.7:level=disabled" -b:a 96k out.mp3
```

Gains: water +8.8 dB, leaves +1.8 dB.

## Store-speaker music (`music/`)

Supplied by the user on 2026-12-03 (Oxxxymiron, Chinese DJ remixes, and others). Licence
unverified: these appear to be commercial recordings. Fine for local play; check the rights,
or replace them, before deploying or committing them anywhere public.
