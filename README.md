# Animato Mobile

A mobile-first PWA starter for making simple 2D animations with voice recording and automatic lip movement.

## Included
- Mobile-friendly animation canvas
- Add a character image
- Character scale/position controls
- Background + caption
- Record voice from the phone microphone
- Upload an audio file
- Automatic speech-energy lip-sync keys (runs locally in the browser)
- Timeline
- Save/load project JSON
- Record/export animation as WebM where the browser supports `canvas.captureStream()` + `MediaRecorder`
- Installable PWA

## Run
Upload these files to any HTTPS static host. For microphone/video features, HTTPS is required (localhost is also allowed).

## Next upgrade
For true phoneme/viseme lip-sync, replace the energy analyzer with a speech-to-viseme service (for example, a backend using Whisper/forced alignment) and add 6–8 mouth shapes. This starter deliberately keeps the user's voice local and does not require an API key.
