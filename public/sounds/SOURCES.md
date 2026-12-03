# Sound sources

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
