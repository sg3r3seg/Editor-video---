const fs = require('fs');

function configured() { return process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : process.env.OPENAI_API_KEY ? 'openai' : null; }

// words -> caption lines (split on punctuation, pauses, and length)
function wordsToCaptions(words) {
  const caps = []; let cur = [];
  const flush = () => { if (cur.length) { caps.push({ start: cur[0].t0, end: cur[cur.length - 1].t1, text: cur.map((w) => w.w).join(' '), words: cur }); cur = []; } };
  words.forEach((w, i) => {
    const prev = cur[cur.length - 1];
    if (prev && (w.t0 - prev.t1 > 0.7 || cur.length >= 8)) flush();
    cur.push(w);
    if (/[.!?,;:،。]$/.test(w.w) && cur.length >= 3) flush();
  });
  flush();
  return caps;
}

async function elevenlabs(file) {
  const fd = new FormData();
  fd.append('model_id', 'scribe_v1'); fd.append('timestamps_granularity', 'word'); fd.append('tag_audio_events', 'false');
  fd.append('file', new Blob([fs.readFileSync(file)], { type: 'audio/mpeg' }), 'audio.mp3');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }, body: fd });
  if (!r.ok) throw new Error('ElevenLabs ' + r.status);
  const j = await r.json();
  return (j.words || []).filter((w) => w.type === 'word').map((w) => ({ w: w.text, t0: w.start, t1: w.end }));
}

async function openai(file) {
  const fd = new FormData();
  fd.append('model', 'whisper-1'); fd.append('response_format', 'verbose_json'); fd.append('timestamp_granularities[]', 'word');
  fd.append('file', new Blob([fs.readFileSync(file)], { type: 'audio/mpeg' }), 'audio.mp3');
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, body: fd });
  if (!r.ok) throw new Error('OpenAI ' + r.status);
  const j = await r.json();
  return (j.words || []).map((w) => ({ w: w.word, t0: w.start, t1: w.end }));
}

async function transcribe(audioFile) {
  const k = configured(); if (!k) throw Object.assign(new Error('no transcription key'), { code: 'NO_KEY' });
  const words = k === 'elevenlabs' ? await elevenlabs(audioFile) : await openai(audioFile);
  return wordsToCaptions(words);
}

function parseSrt(text) {
  const tm = (s) => { const m = s.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]) : 0; };
  return String(text).replace(/\r/g, '').split(/\n\n+/).map((b) => {
    const l = b.split('\n').filter(Boolean); const i = l.findIndex((x) => x.includes('-->')); if (i < 0) return null;
    const [a, c] = l[i].split('-->'); return { start: tm(a), end: tm(c), text: l.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').trim() };
  }).filter((c) => c && c.text && c.end > c.start);
}

module.exports = { transcribe, configured, parseSrt };
