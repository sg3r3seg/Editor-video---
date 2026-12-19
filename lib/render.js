const fs = require('fs');
const path = require('path');
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');
const Motion = require('../shared/motion');
const { spawnProgress } = require('./media');
const fxlib = require('./fxlib');

const FONT_PATH = path.join(__dirname, '..', 'node_modules', '@expo-google-fonts', 'heebo', '900Black', 'Heebo_900Black.ttf');
const FONT_PATH2 = path.join(__dirname, '..', 'node_modules', '@expo-google-fonts', 'heebo', '700Bold', 'Heebo_700Bold.ttf');
let fontsReady = false;
function ensureFonts() {
  if (fontsReady) return;
  GlobalFonts.registerFromPath(FONT_PATH, 'CS Heebo');
  GlobalFonts.registerFromPath(FONT_PATH2, 'CS Heebo');
  fontsReady = true;
}
const FPS = 30;
const pad = (n) => String(n).padStart(4, '0');

const LOGO_EXTS = ['.png', '.jpg', '.jpeg', '.webp'];
function logoAssetPath(assetDir, id) {
  if (!assetDir || !/^[a-f0-9]{16}$/.test(id || '')) return null;
  for (const ext of LOGO_EXTS) {
    const file = path.join(assetDir, id + ext);
    if (fs.existsSync(file)) return file;
  }
  return null;
}
async function loadLogo(assetDir, id) {
  const file = logoAssetPath(assetDir, id);
  return file ? loadImage(file) : null;
}

// synthesized sound effects (no files, no copyright)
const SFX = {
  pop:    { d: 0.35, e: '0.5*sin(2*PI*(650+1100*t)*t)*exp(-t*16)' },
  ding:   { d: 0.7,  e: '0.35*sin(2*PI*1320*t)*exp(-t*7)+0.18*sin(2*PI*1980*t)*exp(-t*7)' },
  boom:   { d: 1.1,  e: '0.9*sin(2*PI*(75-45*t)*t)*exp(-t*4.5)+0.35*(random(0)*2-1)*exp(-t*11)' },
  whoosh: { d: 0.7,  e: '0.3*(random(0)*2-1)*sin(PI*t/0.7)*sin(PI*t/0.7)' },
  type:   { d: 0,    e: '0.3*(random(0)*2-1)*exp(-70*mod(t\\,0.085))' },
};
function sfxFor(c, o0) {
  const out = [];
  if (c.type === 'button') { out.push({ k: 'pop', at: o0 }); out.push({ k: 'ding', at: o0 + Math.max(0.65, c.duration * 0.55) }); }
  else if (c.type === 'typed') out.push({ k: 'type', at: o0 + 0.3, d: Math.max(0.5, c.duration - 1.2) });
  else if (c.type === 'boom') out.push({ k: 'boom', at: o0 });
  else if (c.type === 'action') { out.push({ k: 'pop', at: o0 + 0.1 }); out.push({ k: 'ding', at: o0 + Math.min(1.4, c.duration * 0.45) }); }
  else if (c.type === 'fx') out.push({ k: 'whoosh', at: o0 });
  else if (c.type === 'title' || c.type === 'transition') out.push({ k: 'whoosh', at: o0 + (c.type === 'transition' ? c.duration * 0.2 : 0) });
  return out;
}

async function renderFrames(dir, box, draw, frames) {
  const cv = createCanvas(box.w, box.h); const ctx = cv.getContext('2d');
  for (let i = 0; i < frames; i++) {
    ctx.clearRect(0, 0, box.w, box.h); draw(ctx, i / FPS);
    fs.writeFileSync(path.join(dir, pad(i + 1) + '.png'), cv.toBuffer('image/png'));
    if (i % 10 === 9) await new Promise((r) => setImmediate(r)); // let health checks through
  }
}

async function render({ src, meta, plan, workDir, outFile, onPct, assetDir }) {
  ensureFonts();
  fs.mkdirSync(workDir, { recursive: true });
  const L = Motion.computeLayout(plan, meta.duration, meta.width, meta.height);
  const { tl, W, H } = L;
  const speed = tl.speed;
  const args = ['-y', '-i', src];
  let nIn = 1;
  const f = []; // filter graph pieces

  // --- base video
  const segs = tl.segs;
  segs.forEach((g, i) => f.push(`[0:v]trim=start=${g.s.toFixed(3)}:end=${g.e.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`));
  if (meta.hasAudio) segs.forEach((g, i) => f.push(`[0:a]atrim=start=${g.s.toFixed(3)}:end=${g.e.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`));
  else {
    args.push('-f', 'lavfi', '-t', String(meta.duration + 1), '-i', 'anullsrc=r=44100:cl=stereo'); const ai = nIn++;
    segs.forEach((g, i) => f.push(`[${ai}:a]atrim=start=${g.s.toFixed(3)}:end=${g.e.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`));
  }
  f.push(segs.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${segs.length}:v=1:a=1[cv][ca]`);

  let v = 'cv';
  const chain = [];
  if (speed !== 1) chain.push(`setpts=PTS/${speed}`);
  f.push(`[${v}]${(chain.length ? chain.join(',') + ',' : '')}null[sv]`); v = 'sv';
  if (plan.aspect !== 'original' && plan.fit === 'blur') {
    f.push(`[${v}]split[bg0][fg0]`);
    f.push(`[bg0]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=40:6,eq=brightness=-0.12[bg]`);
    f.push(`[fg0]scale=${W}:${H}:force_original_aspect_ratio=decrease[fg]`);
    f.push(`[bg][fg]overlay=(W-w)/2:(H-h)/2[fit]`);
  } else f.push(`[${v}]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}[fit]`);
  v = 'fit';
  const col = plan.color || {};
  const eq = [];
  if (col.brightness) eq.push(`brightness=${col.brightness}`);
  if (col.contrast && col.contrast !== 1) eq.push(`contrast=${col.contrast}`);
  if (col.saturation && col.saturation !== 1) eq.push(`saturation=${col.saturation}`);
  f.push(`[${v}]${eq.length ? 'eq=' + eq.join(':') + ',' : ''}setsar=1,fps=${FPS},format=yuv420p[base]`); v = 'base';

  // --- motion clips (PNG sequences drawn with the same code as the live preview)
  const sfx = [];
  for (let i = 0; i < L.clips.length; i++) {
    const c = L.clips[i]; const dir = path.join(workDir, 'clip' + i); fs.mkdirSync(dir, { recursive: true });
    const dur = Math.min(c.duration, L.tl.outDuration - c.o0);
    const lib = c.type === 'fx' || c.type === 'action';
    const rs = c.type === 'fx' ? 0.5 : 1; const pb = lib ? { w: Math.round(c.box.w * rs), h: Math.round(c.box.h * rs) } : c.box;
    const painter = lib ? await fxlib.makePainter(c, pb, 1) : null;
    if (lib && !painter) continue;
    const logo = c.logoAsset ? await loadLogo(assetDir, c.logoAsset) : null;
    const frames = Math.max(2, Math.ceil(dur * FPS));
    await renderFrames(dir, pb, (ctx, t) => {
      if (painter) painter.draw(ctx, t);
      else Motion.drawClip(ctx, { x: 0, y: 0, w: pb.w, h: pb.h }, { ...c, duration: dur }, t);
    }, frames);
    args.push('-framerate', String(FPS), '-i', path.join(dir, '%04d.png')); const k = nIn++;
    f.push(`[${k}:v]format=rgba${lib && rs !== 1 ? `,scale=${c.box.w}:${c.box.h}` : ''},setpts=PTS-STARTPTS+${c.o0.toFixed(3)}/TB[c${i}]`);
    f.push(`[${v}][c${i}]overlay=${c.box.x}:${c.box.y}:eof_action=pass[o${i}]`); v = 'o' + i;
    if (logo) {
      const logoDir = path.join(workDir, 'clip' + i + '-logo'); fs.mkdirSync(logoDir, { recursive: true });
      await renderFrames(logoDir, { w: W, h: H }, (ctx) => Motion.drawLogo(ctx, { x: 0, y: 0, w: W, h: H }, c, logo), frames);
      args.push('-framerate', String(FPS), '-i', path.join(logoDir, '%04d.png')); const lk = nIn++;
      f.push(`[${lk}:v]format=rgba,setpts=PTS-STARTPTS+${c.o0.toFixed(3)}/TB[clogo${i}]`);
      f.push(`[${v}][clogo${i}]overlay=0:0:eof_action=pass[ologo${i}]`); v = 'ologo' + i;
    }
    if (plan.sound !== false) sfx.push(...sfxFor(c, c.o0));
  }

  // --- subtitles: one transparent track built from a concat list
  if (L.states.length) {
    const dir = path.join(workDir, 'subs'); fs.mkdirSync(dir, { recursive: true });
    const cb = L.capBox; const sub = plan.subtitles; const cv = createCanvas(cb.w, cb.h); const ctx = cv.getContext('2d');
    const blank = path.join(dir, 'blank.png'); ctx.clearRect(0, 0, cb.w, cb.h); fs.writeFileSync(blank, cv.toBuffer('image/png'));
    const lines = []; let cur = 0; let idx = 0; const q = (p) => "file '" + p.replace(/'/g, "'\\''") + "'";
    for (const s of L.states) {
      if (s.o0 > cur + 0.001) { lines.push(q(blank), 'duration ' + (s.o0 - cur).toFixed(3)); cur = s.o0; }
      const p = path.join(dir, 's' + idx++ + '.png'); ctx.clearRect(0, 0, cb.w, cb.h); Motion.drawCaption(ctx, cb, s, sub, s.o0 + 0.2); fs.writeFileSync(p, cv.toBuffer('image/png'));
      lines.push(q(p), 'duration ' + (s.o1 - s.o0).toFixed(3)); cur = s.o1;
      if (idx % 20 === 0) await new Promise((r) => setImmediate(r));
    }
    lines.push(q(blank));
    const list = path.join(dir, 'list.txt'); fs.writeFileSync(list, lines.join('\n'));
    args.push('-f', 'concat', '-safe', '0', '-i', list); const k = nIn++;
    f.push(`[${k}:v]fps=${FPS},format=rgba[sub]`);
    f.push(`[${v}][sub]overlay=${cb.x}:${cb.y}:eof_action=pass[osub]`); v = 'osub';
  }

  // --- audio
  const aChain = [];
  if (speed !== 1) { let s = speed; while (s > 2) { aChain.push('atempo=2'); s /= 2; } while (s < 0.5) { aChain.push('atempo=0.5'); s /= 0.5; } aChain.push(`atempo=${s.toFixed(4)}`); }
  if (plan.volume && plan.volume !== 1) aChain.push(`volume=${plan.volume}`);
  if (plan.normalizeAudio) aChain.push('loudnorm=I=-16:TP=-1.5:LRA=11');
  f.push(`[ca]${aChain.length ? aChain.join(',') : 'anull'}[ab]`);
  let a = 'ab';
  if (sfx.length) {
    const labels = ['[ab]'];
    sfx.forEach((s, i) => {
      const def = SFX[s.k]; const d = s.d || def.d;
      args.push('-f', 'lavfi', '-t', d.toFixed(2), '-i', `aevalsrc=exprs=${def.e}:s=44100:d=${d.toFixed(2)}`); const k = nIn++;
      const ms = Math.max(0, Math.round(s.at * 1000));
      f.push(`[${k}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.7,adelay=${ms}|${ms}[x${i}]`); labels.push(`[x${i}]`);
    });
    f.push(`${labels.join('')}amix=inputs=${labels.length}:duration=first:normalize=0:dropout_transition=0,alimiter=limit=0.95[am]`); a = 'am';
  }

  args.push('-filter_complex', f.join(';'), '-map', `[${v}]`, '-map', `[${a}]`, '-t', tl.outDuration.toFixed(3),
    '-threads', process.env.FFMPEG_THREADS || '1', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', outFile);
  try { await spawnProgress(args, tl.outDuration, onPct); }
  finally { fs.rmSync(workDir, { recursive: true, force: true }); }
  return { duration: tl.outDuration, width: W, height: H };
}

async function renderGreenScreen({ projectDir, meta, plan, overlayId, outFile, onPct }) {
  ensureFonts();
  const L = Motion.computeLayout(plan, meta.duration, meta.width, meta.height);
  const clip = L.clips.find((c) => c.id === overlayId);
  if (!clip) throw new Error('האנימציה לא נמצאה');
  const duration = Math.max(0.1, Math.min(clip.duration, L.tl.outDuration - clip.o0));
  const isLibrary = clip.type === 'fx' || clip.type === 'action';
  const rs = clip.type === 'fx' ? 0.5 : 1;
  const box = { w: Math.max(2, Math.round(clip.box.w * rs)), h: Math.max(2, Math.round(clip.box.h * rs)) };
  const painter = isLibrary ? await fxlib.makePainter(clip, box, 1) : null;
  if (isLibrary && !painter) throw new Error('לא ניתן לטעון את האנימציה');
  const logo = clip.logoAsset ? await loadLogo(path.join(projectDir, 'assets'), clip.logoAsset) : null;
  const frameDir = path.join(path.dirname(outFile), 'frames');
  fs.mkdirSync(frameDir, { recursive: true });
  const cv = createCanvas(L.W, L.H), ctx = cv.getContext('2d');
  const layer = createCanvas(box.w, box.h), lctx = layer.getContext('2d');
  const frames = Math.max(2, Math.ceil(duration * FPS));
  try {
    for (let i = 0; i < frames; i++) {
      const t = i / FPS;
      ctx.fillStyle = '#00FF00';
      ctx.fillRect(0, 0, L.W, L.H);
      lctx.clearRect(0, 0, box.w, box.h);
      if (painter) painter.draw(lctx, t);
      else Motion.drawClip(lctx, { x: 0, y: 0, w: box.w, h: box.h }, { ...clip, duration }, t);
      ctx.drawImage(layer, clip.box.x, clip.box.y, clip.box.w, clip.box.h);
      if (logo) Motion.drawLogo(ctx, { x: 0, y: 0, w: L.W, h: L.H }, clip, logo);
      fs.writeFileSync(path.join(frameDir, pad(i + 1) + '.png'), cv.toBuffer('image/png'));
      if (i % 10 === 9) await new Promise((r) => setImmediate(r));
    }
    const sounds = sfxFor(clip, 0);
    const args = ['-y', '-framerate', String(FPS), '-i', path.join(frameDir, '%04d.png')];
    const audioFilters = [], audioLabels = [];
    sounds.forEach((sound, i) => {
      const def = SFX[sound.k];
      if (!def) return;
      const soundDuration = sound.d || def.d;
      args.push('-f', 'lavfi', '-t', soundDuration.toFixed(2), '-i',
        `aevalsrc=exprs=${def.e}:s=44100:d=${soundDuration.toFixed(2)}`);
      const inputIndex = i + 1;
      const delay = Math.max(0, Math.round((sound.at || 0) * 1000));
      audioFilters.push(`[${inputIndex}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.7,adelay=${delay}|${delay}[gsfx${i}]`);
      audioLabels.push(`[gsfx${i}]`);
    });
    const audioArgs = [];
    if (audioLabels.length) {
      audioFilters.push(`${audioLabels.join('')}amix=inputs=${audioLabels.length}:duration=longest:normalize=0:dropout_transition=0,alimiter=limit=0.95[gsout]`);
      audioArgs.push('-filter_complex', audioFilters.join(';'), '-map', '0:v', '-map', '[gsout]');
    } else audioArgs.push('-map', '0:v', '-an');
    args.push(...audioArgs, '-t', duration.toFixed(3), '-threads', process.env.FFMPEG_THREADS || '1', '-c:v', 'libx264', '-preset', 'veryfast',
      '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k',
      '-movflags', '+faststart', outFile);
    await spawnProgress(args, duration, onPct);
    return { duration, width: L.W, height: L.H, background: '#00FF00' };
  } finally {
    fs.rmSync(frameDir, { recursive: true, force: true });
  }
}

module.exports = { render, renderGreenScreen, ensureFonts, renderFrames };
