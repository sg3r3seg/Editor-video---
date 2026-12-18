# CLIPS STUDIO — development checklist (branch: redesign/premiere-inspired-ui)

Status legend: [x] implemented and tested · [~] implemented, partly tested · [ ] not started

## Existing (inspected)
- [x] Accounts: register/login, scrypt, signed cookie, private projects, 404 on other users' data (tested alice/bob)
- [x] Upload, silence detection, filmstrip, waveform, transcription (ElevenLabs/Whisper) + SRT import
- [x] Edit plan: trim, cuts, silence cuts, speed (whole project only), aspect 9:16/16:9/1:1, color (basic), volume, normalize
- [x] Claude planner (tool use) + offline Hebrew heuristic fallback
- [x] Motion Clips plugin: button/typed/boom/transition overlays; Subtitles-Clips plugin: karaoke/classic/outline
- [x] Server render with ffmpeg + canvas, identical drawing code in preview (shared/motion.js)
- [x] Responsive layout phone/tablet/desktop
- [~] Motion Clips library: 17 templates + 31 action animations (server render + client preview wired; browser preview and end-to-end render NOT yet tested)

## Known gaps vs. master spec
- [ ] Project manager (save/save as/duplicate/backup/.clipstudio export-import/relink)
- [ ] Multitrack timeline: split, move, duplicate, ripple delete, undo/redo, snapping, track lock/mute/hide
- [ ] Per-clip speed + speed ramp
- [ ] Color: exposure, temperature, tint, shadows, highlights, LUT, before/after
- [ ] Audio: multi tracks, fades, music/voiceover import
- [ ] Graphics: image/logo layers, blur/glow/shadow
- [ ] Export settings: resolution, fps, bitrate, 4K
- [ ] AI: preview-and-confirm of changes, undo
- [ ] Profile/password change, donation page, English LTR
- [ ] Persistent storage (Render free plan wipes data on redeploy)

## Rules
- Work only on this branch; no merge to main; no deploy until explicit approval.
