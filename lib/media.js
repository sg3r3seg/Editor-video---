const { spawn, execFile } = require('child_process');
const fs = require('fs');

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 64 * 1024 * 1024, encoding: opts.binary ? 'buffer' : 'utf8', timeout: opts.timeout || 10 * 60 * 1000 }, (err, stdout, stderr) => {
      if (err) { err.stderr = String(stderr || '').slice(-2000); return reject(err); }
      resolve({ stdout, stderr: String(stderr || '') });
    });
  });
}

async function probe(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  const j = JSON.parse(stdout);
  const v = (j.streams || []).find((s) => s.codec_type === 'video');
  if (!v) throw new Error('no video stream');
  const a = (j.streams || []).find((s) => s.codec_type === 'audio');
  let rot = 0;
  const side = (v.side_data_list || []).find((x) => x.rotation != null);
  if (side) rot = Math.abs(Number(side.rotation)) % 180;
  if (v.tags && v.tags.rotate) rot = Math.abs(Number(v.tags.rotate)) % 180;
  let w = v.width, h = v.height;
  if (rot === 90) [w, h] = [h, w];
  const duration = Number(j.format.duration || v.duration);
  if (!(duration > 0) || !w || !h) throw new Error('bad video');
  return { duration, width: w, height: h, hasAudio: !!a };
}

async function peaks(file, duration, n = 900) {
  const { stdout } = await run('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '2000', '-f', 's16le', '-'], { binary: true });
  const buf = stdout; const total = Math.floor(buf.length / 2); if (!total) return [];
  const per = Math.max(1, Math.floor(total / n)); const out = [];
  for (let i = 0; i < n; i++) {
    let m = 0; const s = i * per, e = Math.min(total, s + per);
    for (let k = s; k < e; k++) { const v = Math.abs(buf.readInt16LE(k * 2)); if (v > m) m = v; }
    out.push(Math.round((m / 32768) * 100) / 100);
  }
  return out;
}

async function strip(file, duration, outFile, n = 16) {
  await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `fps=${n / duration},scale=-2:90,tile=${n}x1`, '-frames:v', '1', '-q:v', '5', outFile]);
}

async function silences(file, noiseDb = -32, minDur = 0.45) {
  const { stderr } = await run('ffmpeg', ['-v', 'info', '-i', file, '-vn', '-af', `silencedetect=noise=${noiseDb}dB:d=${minDur}`, '-f', 'null', '-']);
  const out = []; let s = null;
  for (const line of stderr.split('\n')) {
    let m = line.match(/silence_start: ([\d.]+)/); if (m) s = Number(m[1]);
    m = line.match(/silence_end: ([\d.]+)/); if (m && s != null) { out.push({ start: s, end: Number(m[1]), reason: 'שקט' }); s = null; }
  }
  // keep a little breathing room around speech
  return out.map((x) => ({ ...x, start: x.start + 0.12, end: x.end - 0.12 })).filter((x) => x.end - x.start > 0.15);
}

async function extractAudio(file, outFile) {
  await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', outFile]);
}

function spawnProgress(args, totalSec, onPct) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-progress', 'pipe:1', ...args]);
    let err = '';
    p.stdout.on('data', (d) => { const m = String(d).match(/out_time_us=(\d+)/g); if (m) { const us = Number(m[m.length - 1].split('=')[1]); onPct && onPct(Math.min(99, Math.round((us / 1e6 / totalSec) * 100))); } });
    p.stderr.on('data', (d) => { err += d; if (err.length > 4000) err = err.slice(-4000); });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg failed: ' + err.slice(-800)))));
  });
}

module.exports = { run, probe, peaks, strip, silences, extractAudio, spawnProgress, exists: (f) => fs.existsSync(f) };
