/* Shared by browser (live preview) and server (final render).
   Draws Motion Clips + subtitles on a Canvas 2D context, and maps source time <-> output time. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Motion = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const FONT = 'CS Heebo, Heebo, sans-serif';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOutBack = (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeInCubic = (x) => x * x * x;
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const isHeb = (s) => /[\u0590-\u05FF]/.test(s || '');

  const KINDS = {
    follow:    { label: 'עקוב',   icon: 'plus' },
    subscribe: { label: 'הירשם',  icon: 'bell' },
    like:      { label: 'לייק',   icon: 'heart' },
    join:      { label: 'הצטרפו', icon: 'chat' },
    save:      { label: 'שמור',   icon: 'bookmark' },
    share:     { label: 'שתף',    icon: 'arrow' },
  };
  const PLATFORM_COLORS = { youtube: '#ff0033', tiktok: '#111111', instagram: '#c13584', whatsapp: '#25d366', discord: '#5865f2', telegram: '#229ed9', generic: '#7c3aed' };

  /* ---------- timeline mapping ---------- */
  function buildTimeline(plan, srcDuration) {
    const start = clamp(plan.trim && plan.trim.start || 0, 0, srcDuration);
    const end = clamp(plan.trim && plan.trim.end != null ? plan.trim.end : srcDuration, start, srcDuration);
    const cuts = (plan.cuts || []).concat(plan.silenceCuts || [])
      .map((c) => ({ s: clamp(c.start, start, end), e: clamp(c.end, start, end) }))
      .filter((c) => c.e - c.s > 0.02).sort((a, b) => a.s - b.s);
    const merged = [];
    for (const c of cuts) {
      const last = merged[merged.length - 1];
      if (last && c.s <= last.e) last.e = Math.max(last.e, c.e); else merged.push({ ...c });
    }
    const speed = clamp(plan.speed || 1, 0.25, 4);
    const segs = []; let cur = start; let o = 0;
    const push = (s, e) => { if (e - s > 0.03) { segs.push({ s, e, o }); o += (e - s) / speed; } };
    for (const c of merged) { push(cur, c.s); cur = c.e; }
    push(cur, end);
    if (!segs.length) segs.push({ s: start, e: Math.max(end, start + 0.1), o: 0 });
    const outDuration = segs.reduce((a, g) => a + (g.e - g.s) / speed, 0);
    function srcToOut(t) {
      for (const g of segs) {
        if (t < g.s) return g.o;
        if (t <= g.e) return g.o + (t - g.s) / speed;
      }
      return outDuration;
    }
    function outToSrc(ot) {
      for (const g of segs) {
        const len = (g.e - g.s) / speed;
        if (ot <= g.o + len) return g.s + Math.max(0, ot - g.o) * speed;
      }
      return segs[segs.length - 1].e;
    }
    return { segs, speed, outDuration, srcToOut, outToSrc };
  }

  function outputSize(plan, w, h) {
    const even = (n) => Math.max(2, Math.round(n / 2) * 2);
    if (plan.aspect === '9:16') return { W: 1080, H: 1920 };
    if (plan.aspect === '16:9') return { W: 1920, H: 1080 };
    if (plan.aspect === '1:1') return { W: 1080, H: 1080 };
    const k = Math.min(1, 1920 / Math.max(w, h));
    return { W: even(w * k), H: even(h * k) };
  }

  /* ---------- captions ---------- */
  function normalizeCaptions(caps, maxWords) {
    maxWords = maxWords || 4;
    const out = [];
    for (const c of caps || []) {
      let words = c.words && c.words.length ? c.words.map((w) => ({ w: w.w, t0: w.t0, t1: w.t1 })) : null;
      if (!words) {
        const parts = String(c.text || '').split(/\s+/).filter(Boolean);
        const d = (c.end - c.start) / Math.max(1, parts.length);
        words = parts.map((w, i) => ({ w, t0: c.start + i * d, t1: c.start + (i + 1) * d }));
      }
      for (let i = 0; i < words.length; i += maxWords) {
        const ws = words.slice(i, i + maxWords);
        if (ws.length) out.push({ words: ws, start: ws[0].t0, end: ws[ws.length - 1].t1, text: ws.map((x) => x.w).join(' ') });
      }
    }
    return out;
  }

  /* Everything placed on the output timeline: used for preview, timeline UI and render. */
  function computeLayout(plan, srcDuration, srcW, srcH) {
    const tl = buildTimeline(plan, srcDuration);
    const { W, H } = outputSize(plan, srcW, srcH);
    const clips = (plan.overlays || []).map((c) => {
      const o0 = tl.srcToOut(c.start);
      return { ...c, o0, o1: Math.min(tl.outDuration, o0 + c.duration), box: clipBox(c, W, H) };
    }).filter((c) => c.o1 - c.o0 > 0.1);
    const states = [];
    const sub = plan.subtitles || {};
    if (sub.enabled) {
      const chunks = normalizeCaptions(plan.captions, sub.maxWords || 4);
      for (const ch of chunks) {
        const a = tl.srcToOut(ch.start), b = tl.srcToOut(ch.end);
        if (b - a < 0.05) continue;
        if (sub.style === 'karaoke' || !sub.style) {
          ch.words.forEach((w, k) => {
            const wa = k === 0 ? a : tl.srcToOut(w.t0);
            const wb = k === ch.words.length - 1 ? b : tl.srcToOut(ch.words[k + 1].t0);
            if (wb - wa > 0.02) states.push({ o0: wa, o1: wb, chunk: ch, active: k });
          });
        } else states.push({ o0: a, o1: b, chunk: ch, active: -1 });
      }
      // never overlap
      states.sort((x, y) => x.o0 - y.o0);
      for (let i = 0; i < states.length - 1; i++) if (states[i].o1 > states[i + 1].o0) states[i].o1 = states[i + 1].o0;
    }
    return { tl, W, H, clips, states, capBox: captionBox(sub, W, H) };
  }

  function posY(pos, H, h) {
    if (pos === 'top') return Math.round(H * 0.1);
    if (pos === 'center') return Math.round(H / 2 - h / 2);
    return Math.round(H * (H > 1500 ? 0.45 : 0.3) - h / 2);
  }
  function clipBox(c, W, H) {
    const even = (n) => Math.round(n / 2) * 2;
    let base, w, h;
    if (c.type === 'transition' || c.type === 'fx') return { x: 0, y: 0, w: W, h: H };
    if (c.type === 'action') {
      const z = even(Math.min(W, H * 0.95));
      const y = c.pos === 'top' ? H * 0.06 : c.pos === 'bottom' ? H * 0.98 - z : H / 2 - z / 2;
      base = { x: even((W - z) / 2), y: even(y), w: z, h: z };
    } else if (c.type === 'boom') {
      w = h = even(Math.min(W, H) * 0.9);
      base = { x: even((W - w) / 2), y: even(H / 2 - h / 2), w, h };
    } else {
      if (c.type === 'typed') { w = even(W * 0.86); h = even(Math.min(W, H) * 0.3); }
      else if (c.type === 'title') { w = even(W * 0.92); h = even(Math.min(W, H) * 0.3); }
      else { w = even(Math.min(W * 0.78, H * 0.6)); h = even(w * 0.26); }
      base = { x: even((W - w) / 2), y: even(posY(c.pos, H, h)), w, h };
    }
    const scale = clamp(Number(c.transformScale) || 1, 0.15, 2.5);
    const boxW = Math.max(2, even(base.w * scale));
    const boxH = Math.max(2, even(base.h * scale));
    const centerX = c.transformX == null ? base.x + base.w / 2 : clamp(Number(c.transformX), 0, 1) * W;
    const centerY = c.transformY == null ? base.y + base.h / 2 : clamp(Number(c.transformY), 0, 1) * H;
    return { x: even(centerX - boxW / 2), y: even(centerY - boxH / 2), w: boxW, h: boxH };
  }
  function captionBox(sub, W, H) {
    const even = (n) => Math.round(n / 2) * 2;
    const w = even(W * 0.9), h = even(Math.min(W, H) * 0.34);
    const y = sub.pos === 'top' ? H * 0.1 : sub.pos === 'center' ? H / 2 - h / 2 : H * (H > 1500 ? 0.62 : 0.68) - h / 2;
    return { x: even((W - w) / 2), y: even(y), w, h };
  }

  /* ---------- drawing helpers ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); const f = (v) => clamp(Math.round(v + amt * 255), 0, 255);
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  function fitText(ctx, text, maxW, size, weight) {
    let s = size;
    do { ctx.font = (weight || 800) + ' ' + s + 'px ' + FONT; if (ctx.measureText(text).width <= maxW) break; s -= 2; } while (s > 14);
    return s;
  }

  function icon(ctx, name, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (name === 'plus') { ctx.beginPath(); ctx.moveTo(-s * 0.42, 0); ctx.lineTo(s * 0.42, 0); ctx.moveTo(0, -s * 0.42); ctx.lineTo(0, s * 0.42); ctx.stroke(); }
    else if (name === 'heart') { ctx.beginPath(); ctx.moveTo(0, s * 0.45); ctx.bezierCurveTo(-s * 0.75, -s * 0.05, -s * 0.4, -s * 0.6, 0, -s * 0.25); ctx.bezierCurveTo(s * 0.4, -s * 0.6, s * 0.75, -s * 0.05, 0, s * 0.45); ctx.fill(); }
    else if (name === 'bell') { ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.25); ctx.quadraticCurveTo(-s * 0.3, s * 0.1, -s * 0.3, -s * 0.15); ctx.bezierCurveTo(-s * 0.3, -s * 0.55, s * 0.3, -s * 0.55, s * 0.3, -s * 0.15); ctx.quadraticCurveTo(s * 0.3, s * 0.1, s * 0.42, s * 0.25); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, s * 0.38, s * 0.12, 0, 7); ctx.fill(); }
    else if (name === 'chat') { rr(ctx, -s * 0.45, -s * 0.38, s * 0.9, s * 0.62, s * 0.2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.2); ctx.lineTo(-s * 0.35, s * 0.5); ctx.lineTo(s * 0.05, s * 0.22); ctx.fill(); }
    else if (name === 'bookmark') { ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.45); ctx.lineTo(s * 0.3, -s * 0.45); ctx.lineTo(s * 0.3, s * 0.45); ctx.lineTo(0, s * 0.2); ctx.lineTo(-s * 0.3, s * 0.45); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(-s * 0.45, s * 0.05); ctx.lineTo(s * 0.45, -s * 0.4); ctx.lineTo(s * 0.15, s * 0.42); ctx.lineTo(0, s * 0.08); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- Motion Clips ---------- */
  function drawButton(ctx, b, c, t) {
    const d = c.duration, tin = 0.45, tout = 0.3, tp = Math.max(tin + 0.2, d * 0.55);
    let sc = t < tin ? easeOutBack(t / tin) : t > d - tout ? 1 - easeInCubic((t - (d - tout)) / tout) : 1;
    if (t > tp && t < tp + 0.18) sc *= 1 - 0.08 * Math.sin(((t - tp) / 0.18) * Math.PI);
    if (sc <= 0.001) return;
    const kind = KINDS[c.kind] || KINDS.follow;
    const color = c.color || PLATFORM_COLORS[c.platform] || PLATFORM_COLORS.generic;
    const label = c.text || kind.label;
    const h = b.h * 0.7, w = b.w * 0.88;
    ctx.save(); ctx.translate(b.w / 2, b.h / 2); ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = h * 0.12; ctx.shadowOffsetY = h * 0.05;
    if (c.platform === 'tiktok') { ctx.fillStyle = '#25f4ee'; rr(ctx, -w / 2 - h * 0.04, -h / 2 + h * 0.03, w, h, h / 2); ctx.fill(); ctx.fillStyle = '#fe2c55'; rr(ctx, -w / 2 + h * 0.04, -h / 2 - h * 0.03, w, h, h / 2); ctx.fill(); ctx.shadowColor = 'transparent'; }
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, shade(color, 0.08)); g.addColorStop(1, color);
    if (c.platform === 'instagram') { const gg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); gg.addColorStop(0, '#feda75'); gg.addColorStop(0.35, '#fa7e1e'); gg.addColorStop(0.7, '#d62976'); gg.addColorStop(1, '#4f5bd5'); ctx.fillStyle = gg; } else ctx.fillStyle = g;
    rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = h * 0.03; rr(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, h / 2); ctx.stroke();
    // icon on the right (RTL)
    const ir = w / 2 - h * 0.62;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.arc(ir, 0, h * 0.34, 0, 7); ctx.fill();
    const pulse = t > tp && t < tp + 0.5 ? 1 + 0.25 * Math.sin(((t - tp) / 0.5) * Math.PI) : 1;
    icon(ctx, kind.icon, ir, 0, h * 0.42 * pulse);
    const size = fitText(ctx, label, w - h * 1.7, h * 0.5, 800);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isHeb(label) ? 'rtl' : 'ltr';
    ctx.fillText(label, ((-w / 2 + h * 0.3) + (ir - h * 0.45)) / 2, size * 0.02);
    // tap ripple
    if (t > tp && t < tp + 0.6) { const p = (t - tp) / 0.6; ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - p)) + ')'; ctx.lineWidth = h * 0.06 * (1 - p); ctx.beginPath(); ctx.arc(ir, 0, h * (0.34 + 0.5 * p), 0, 7); ctx.stroke(); }
    ctx.restore();
  }

  function drawTyped(ctx, b, c, t) {
    const d = c.duration, tin = 0.3, tout = 0.3;
    const a = t < tin ? easeOutCubic(t / tin) : t > d - tout ? 1 - (t - (d - tout)) / tout : 1;
    if (a <= 0) return;
    const text = c.text || 'כתבו כאן טקסט'; const heb = isHeb(text);
    const typeEnd = Math.max(0.6, d - 0.9);
    const n = Math.floor(clamp((t - tin) / (typeEnd - tin), 0, 1) * text.length);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 20);
    ctx.fillStyle = 'rgba(10,12,20,0.88)'; rr(ctx, 0, 0, b.w, b.h, b.h * 0.2); ctx.fill();
    ctx.strokeStyle = c.color || '#00e5a0'; ctx.lineWidth = b.h * 0.025; rr(ctx, 3, 3, b.w - 6, b.h - 6, b.h * 0.2); ctx.stroke();
    const pad = b.h * 0.2; const size = fitText(ctx, text, b.w - pad * 2 - 20, b.h * 0.34, 700);
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.direction = heb ? 'rtl' : 'ltr'; ctx.textAlign = heb ? 'right' : 'left';
    const x = heb ? b.w - pad : pad; const part = text.slice(0, n);
    ctx.fillText(part, x, b.h / 2);
    const wdt = ctx.measureText(part).width; const blink = Math.floor(t * 2.4) % 2 === 0 || n < text.length;
    if (blink) { ctx.fillStyle = c.color || '#00e5a0'; const cx = heb ? x - wdt - 8 : x + wdt + 8; ctx.fillRect(cx - 3, b.h / 2 - size * 0.45, 6, size * 0.9); }
    ctx.restore();
  }

  function strokeText(ctx, text, x, y, w) { ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); }

  function drawTitle(ctx, b, c, t) {
    const d = c.duration, tin = 0.55, tout = 0.35;
    const text = c.text || 'כותרת'; const color = c.color || '#ffd400';
    const p = easeOutCubic(clamp(t / tin, 0, 1)); const out = t > d - tout ? (t - (d - tout)) / tout : 0;
    const a = p * (1 - out); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - p) * 60 + out * -30);
    const size = fitText(ctx, text, b.w * 0.94, b.h * 0.5, 900);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isHeb(text) ? 'rtl' : 'ltr';
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; strokeText(ctx, text, b.w / 2, b.h * 0.45, size * 0.16); ctx.shadowColor = 'transparent';
    const uw = ctx.measureText(text).width * easeInOut(clamp((t - 0.15) / 0.5, 0, 1));
    ctx.fillStyle = color; rr(ctx, b.w / 2 - uw / 2, b.h * 0.45 + size * 0.62, uw, size * 0.12, size * 0.06); ctx.fill();
    ctx.restore();
  }

  function drawBoom(ctx, b, c, t) {
    const d = c.duration, p = clamp(t / d, 0, 1); const cx = b.w / 2, cy = b.h / 2, R = b.w * 0.5;
    const color = c.color || '#ff7a00';
    ctx.save();
    if (t < 0.18) { const f = 1 - t / 0.18; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55); g.addColorStop(0, 'rgba(255,255,255,' + f + ')'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, 7); ctx.fill(); }
    const e = easeOutCubic(p);
    for (let k = 0; k < 3; k++) { const pk = clamp(p * 1.4 - k * 0.12, 0, 1); if (pk <= 0 || pk >= 1) continue; ctx.strokeStyle = k === 0 ? 'rgba(255,255,255,' + (1 - pk) + ')' : shade(color, 0.1 * k).replace('rgb', 'rgba').replace(')', ',' + (0.9 * (1 - pk)) + ')'); ctx.lineWidth = R * 0.09 * (1 - pk) + 2; ctx.beginPath(); ctx.arc(cx, cy, R * 0.9 * easeOutCubic(pk), 0, 7); ctx.stroke(); }
    const cols = [color, '#ffd400', '#ffffff', '#ff3d00'];
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + hash(i) * 0.5, sp = 0.45 + hash(i + 40) * 0.5; const dist = R * sp * e * 1.05;
      const x = cx + Math.cos(ang) * dist, y = cy + Math.sin(ang) * dist + p * p * R * 0.25; const r = (1 - p) * (R * 0.05 + hash(i + 9) * R * 0.04);
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = clamp(1 - p * 1.1, 0, 1); ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (c.text) { const s = easeOutBack(clamp(t / 0.35, 0, 1)) * (1 - easeInCubic(clamp((t - (d - 0.3)) / 0.3, 0, 1))); ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.rotate(-0.08); const size = fitText(ctx, c.text, b.w * 0.8, b.w * 0.2, 900); ctx.fillStyle = '#ffd400'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isHeb(c.text) ? 'rtl' : 'ltr'; strokeText(ctx, c.text, 0, 0, size * 0.18); ctx.restore(); }
    ctx.restore();
  }

  function drawTransition(ctx, b, c, t) {
    const d = c.duration, color = c.color || '#7c3aed'; const bars = 6, bh = b.h / bars;
    const half = d * 0.45;
    ctx.save();
    for (let i = 0; i < bars; i++) {
      const dir = i % 2 ? 1 : -1; const stag = i * 0.04;
      const pin = easeInOut(clamp((t - stag) / (half - 0.1), 0, 1));
      const pout = easeInOut(clamp((t - (d - half) - stag) / (half - 0.1), 0, 1));
      let x0, x1;
      if (dir > 0) { x0 = b.w * (1 - pin) + b.w * pout; x1 = b.w; }
      else { x0 = 0; x1 = b.w * pin * (1 - pout); }
      if (x1 - x0 <= 0) continue;
      ctx.fillStyle = i % 3 === 0 ? shade(color, -0.12) : i % 3 === 1 ? color : shade(color, 0.12);
      ctx.fillRect(x0, i * bh, x1 - x0, bh + 1);
    }
    const mid = d / 2, tx = 1 - Math.abs(t - mid) / (d * 0.28);
    if (c.text && tx > 0) { const s = easeOutBack(clamp(tx, 0, 1)); ctx.translate(b.w / 2, b.h / 2); ctx.scale(s, s); const size = fitText(ctx, c.text, b.w * 0.85, b.w * 0.16, 900); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isHeb(c.text) ? 'rtl' : 'ltr'; strokeText(ctx, c.text, 0, 0, size * 0.1); }
    ctx.restore();
  }

  function drawClip(ctx, b, c, t) {
    ctx.save();
    ({ button: drawButton, typed: drawTyped, title: drawTitle, boom: drawBoom, transition: drawTransition }[c.type] || drawButton)(ctx, b, c, t);
    ctx.restore();
  }

  /* ---------- Subtitles-Clips ---------- */
  function drawCaption(ctx, b, state, sub, t) {
    const words = state.chunk.words.map((w) => w.w); if (!words.length) return;
    const style = sub.style || 'karaoke'; const accent = sub.color || '#ffd400';
    const base = Math.min(b.w, b.h * 3) * 0.095 * (sub.size || 1);
    const rtl = isHeb(words.join(' '));
    ctx.save(); ctx.font = '900 ' + base + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = rtl ? 'rtl' : 'ltr';
    const gap = base * 0.28; const maxW = b.w * 0.96;
    const widths = words.map((w) => ctx.measureText(w).width);
    const lines = []; let line = [], lw = 0;
    words.forEach((w, i) => { const add = widths[i] + (line.length ? gap : 0); if (lw + add > maxW && line.length) { lines.push(line); line = []; lw = 0; } line.push(i); lw += widths[i] + (line.length > 1 ? gap : 0); });
    if (line.length) lines.push(line);
    const lh = base * 1.25; const y0 = b.h / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, li) => {
      const total = ln.reduce((a, i) => a + widths[i], 0) + gap * (ln.length - 1);
      let x = rtl ? (b.w + total) / 2 : (b.w - total) / 2; const y = y0 + li * lh;
      if (style === 'classic') { ctx.fillStyle = 'rgba(0,0,0,0.72)'; rr(ctx, (b.w - total) / 2 - base * 0.35, y - base * 0.62, total + base * 0.7, base * 1.24, base * 0.3); ctx.fill(); }
      ln.forEach((i) => {
        const w = widths[i]; const left = rtl ? x - w : x; const act = style === 'karaoke' && i === state.active;
        ctx.save();
        if (act) { const k = 1 + 0.12 * easeOutBack(clamp((t - state.o0) / 0.12, 0, 1)); ctx.translate(left + w / 2, y); ctx.scale(k, k); ctx.translate(-(left + w / 2), -y); }
        ctx.fillStyle = act ? accent : style === 'outline' ? accent : '#fff';
        if (style === 'classic') ctx.fillText(words[i], left, y); else strokeText(ctx, words[i], left, y, base * 0.2);
        ctx.restore();
        x += rtl ? -(w + gap) : w + gap;
      });
    });
    ctx.restore();
  }

  function logoRect(box, clip, image) {
    if (!image || !image.width || !image.height) return null;
    const scale = clamp(Number(clip.logoScale) || 0.18, 0.08, 0.4);
    const maxSide = Math.min(box.w, box.h) * scale;
    const ratio = Math.min(maxSide / image.width, maxSide / image.height);
    const w = Math.max(1, image.width * ratio), h = Math.max(1, image.height * ratio);
    const pad = Math.max(6, Math.min(box.w, box.h) * 0.035);
    const travelX = Math.max(0, box.w - w - pad * 2);
    const travelY = Math.max(0, box.h - h - pad * 2);
    const positions = {
      'top-left': [pad, pad],
      'top-right': [box.w - w - pad, pad],
      'bottom-left': [pad, box.h - h - pad],
      'bottom-right': [box.w - w - pad, box.h - h - pad],
      center: [(box.w - w) / 2, (box.h - h) / 2]
    };
    let x, y;
    if (clip.logoX != null && clip.logoY != null && Number.isFinite(Number(clip.logoX)) && Number.isFinite(Number(clip.logoY))) {
      x = pad + travelX * clamp(clip.logoX, 0, 1);
      y = pad + travelY * clamp(clip.logoY, 0, 1);
    } else {
      [x, y] = positions[clip.logoPosition] || positions['top-right'];
    }
    return { x, y, w, h, pad, travelX, travelY };
  }

  function drawLogo(ctx, box, clip, image) {
    const r = logoRect(box, clip, image);
    if (!r) return;
    ctx.save();
    ctx.globalAlpha = 0.98;
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = Math.max(2, Math.min(box.w, box.h) * clamp(Number(clip.logoScale) || 0.18, 0.08, 0.4) * 0.06);
    ctx.drawImage(image, r.x, r.y, r.w, r.h);
    ctx.restore();
  }

  return { KINDS, PLATFORM_COLORS, FONT, buildTimeline, outputSize, normalizeCaptions, computeLayout, clipBox, captionBox, drawClip, drawCaption, logoRect, drawLogo, clamp, isHeb };
});
