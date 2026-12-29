// All sound is synthesised here; there are no audio files. Enemies are bells, so every hit rings in the key of the act's music.
const SCALES = [[0, 2, 4, 7, 9], [0, 2, 5, 7, 9], [0, 3, 5, 6, 10], [0, 2, 3, 7, 10], [0, 1, 5, 7, 8]];
const ROOT = [196, 220, 146.8, 246.9, 164.8], TEMPO = [92, 100, 112, 84, 118];
let ctx, master, sfx, music, noiseBuf, verb;
export const audio = {
  vol: { sfx: 0.8, music: 0.5 }, act: 0, heat: 0, playing: false,
  /** Browsers only allow sound after a click or key press, so this runs from the first input. */
  unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(ctx.destination);
    master = ctx.createGain(); master.connect(comp); sfx = ctx.createGain(); music = ctx.createGain(); sfx.connect(master); music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3); }
    verb = ctx.createConvolver(); verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.28; verb.connect(vg); vg.connect(master);
    this.setVol(); this.next = ctx.currentTime + 0.1; this.step = 0; setInterval(() => this.sequence(), 60);
  },
  setVol() { if (!ctx) return; sfx.gain.value = this.vol.sfx; music.gain.value = this.vol.music * 0.7; },
  tone(f, t0, dur, g, type = 'sine', f1 = f, out = sfx) {
    const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    a.gain.setValueAtTime(0.0001, t0); a.gain.linearRampToValueAtTime(g, t0 + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(a); a.connect(out); o.start(t0); o.stop(t0 + dur + 0.02); return a;
  },
  noise(t0, dur, g, freq, q = 1, type = 'bandpass', f1 = freq, out = sfx) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    a.gain.setValueAtTime(g, t0); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(f); f.connect(a); a.connect(out); s.start(t0, Math.random() * 0.5, dur + 0.02);
  },
  bell(semi, g = 0.2, dur = 1.2, out = sfx, t0 = ctx?.currentTime) {
    if (!ctx) return; const f = ROOT[this.act] * Math.pow(2, this.snap(semi) / 12);
    for (const [m, a, d] of [[0.5, 0.35, 1], [1, 1, 0.9], [1.19, 0.4, 0.6], [2, 0.5, 0.45], [2.74, 0.25, 0.25], [4.1, 0.12, 0.12]]) { if (f * m > 9000) continue; const n = this.tone(f * m, t0, dur * d, g * a, 'sine', f * m, out); if (a > 0.4) n.connect(verb); }
  },
  snap(semi) { const s = SCALES[this.act], o = Math.floor(semi / 12), k = ((semi % 12) + 12) % 12; let b = s[0]; for (const n of s) if (Math.abs(n - k) < Math.abs(b - k)) b = n; return o * 12 + b; },
  last: {},
  play(name, k = 1) {
    if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (t - (this.last[name] ?? -1) < 0.028) return; this.last[name] = t;
    const N = (...a) => this.noise(t, ...a), O = (f, d, g, ty, f1) => this.tone(f, t, d, g * k, ty, f1), j = 0.94 + Math.random() * 0.12;
    switch (name) {
      case 'shot': N(0.09, 0.4, 1900 * j, 0.7); O(420 * j, 0.09, 0.3, 'triangle', 110); break;
      case 'smg': N(0.055, 0.32, 2600 * j, 0.8); O(520 * j, 0.05, 0.18, 'square', 160); break;
      case 'rifle': N(0.12, 0.42, 1500 * j, 0.6); O(310 * j, 0.1, 0.32, 'sawtooth', 80); break;
      case 'heavy': N(0.2, 0.55, 1100 * j, 0.5); O(190 * j, 0.22, 0.55, 'triangle', 45); break;
      case 'shotgun': N(0.26, 0.75, 850 * j, 0.4); O(130 * j, 0.2, 0.5, 'triangle', 40); break;
      case 'sniper': N(0.45, 0.6, 2400, 0.4, 'bandpass', 300); O(240, 0.35, 0.55, 'sawtooth', 35); break;
      case 'nail': N(0.04, 0.35, 4200 * j, 2); O(900 * j, 0.04, 0.16, 'square', 300); break;
      case 'thump': O(160 * j, 0.18, 0.6, 'sine', 50); N(0.1, 0.25, 500); break;
      case 'rocket': N(0.55, 0.5, 600, 0.6, 'bandpass', 2200); O(110, 0.3, 0.4, 'sawtooth', 50); break;
      case 'swarm': N(0.25, 0.3, 2800, 2, 'bandpass', 900); O(700 * j, 0.2, 0.12, 'square', 1400); break;
      case 'arc': N(0.07, 0.28, 5200 * j, 3); O(1300 * j, 0.06, 0.1, 'sawtooth', 300); break;
      case 'flame': N(0.12, 0.2, 700 * j, 0.5); break;
      case 'frost': O(1800 * j, 0.08, 0.05, 'sine', 2300); N(0.06, 0.1, 6500, 4); break;
      case 'harp': this.bell(12 + SCALES[this.act][Math.floor(Math.random() * 5)] + 12 * Math.floor(Math.random() * 2), 0.05, 0.35); break;
      case 'lance': O(90, 0.6, 0.6, 'sawtooth', 700); N(0.5, 0.4, 3000, 0.5, 'bandpass', 400); break;
      case 'charge': O(200, 0.28, 0.2, 'sawtooth', 1200); break;
      case 'disc': O(1100 * j, 0.16, 0.2, 'triangle', 700); N(0.08, 0.2, 5000, 3); break;
      case 'crane': N(0.14, 0.22, 3200, 1, 'highpass'); O(880 * j, 0.12, 0.12, 'sine', 1320); break;
      case 'comet': O(330, 0.5, 0.3, 'triangle', 990); break;
      case 'well': O(70, 0.8, 0.5, 'sine', 140); break;
      case 'slash': N(0.16, 0.45, 900, 1.2, 'bandpass', 4200); break;
      case 'eshot': O(700 * j, 0.09, 0.12, 'square', 240); N(0.05, 0.12, 1800); break;
      case 'explode': N(0.8, 0.9, 420, 0.3, 'lowpass', 60); O(95, 0.5, 0.8, 'sine', 28); break;
      case 'hurt': O(180, 0.18, 0.4, 'sawtooth', 70); N(0.1, 0.3, 700); break;
      case 'die': O(320, 0.9, 0.4, 'triangle', 50); break;
      case 'jump': N(0.1, 0.12, 900, 1, 'bandpass', 1900); break;
      case 'dash': N(0.24, 0.4, 700, 0.8, 'bandpass', 3000); break;
      case 'land': O(90, 0.09, 0.25, 'sine', 45); break;
      case 'reload': N(0.04, 0.25, 2400, 4); this.noise(t + 0.13, 0.04, 0.25, 1700, 4); break;
      case 'reloaded': N(0.05, 0.35, 1300, 4); break;
      case 'swap': N(0.04, 0.2, 2000, 3); break;
      case 'coin': O(1320 * j, 0.09, 0.07, 'sine', 1760); break;
      case 'cache': [0, 4, 7, 12].forEach((n, i) => this.bell(12 + n, 0.12, 0.7, sfx, t + i * 0.07)); break;
      case 'health': O(520, 0.25, 0.2, 'sine', 1040); break;
      case 'shield': O(1500 * j, 0.12, 0.16, 'triangle', 1100); break;
      case 'break': N(0.18, 0.4, 1400, 0.8); break;
      case 'gate': O(120, 0.5, 0.4, 'sawtooth', 60); this.bell(-12, 0.3, 1.5); break;
      case 'goal': [0, 7, 12].forEach((n, i) => this.bell(n, 0.25, 1.6, sfx, t + i * 0.12)); break;
      case 'lull': O(600, 0.6, 0.25, 'sine', 90); break; case 'unlull': O(90, 0.35, 0.2, 'sine', 500); break;
      case 'parry': O(2100, 0.2, 0.3, 'triangle', 1500); break;
      case 'click': O(660, 0.05, 0.1, 'triangle', 880); break; case 'buy': [0, 4, 9].forEach((n, i) => this.bell(n + 12, 0.15, 0.6, sfx, t + i * 0.06)); break; case 'deny': O(200, 0.15, 0.2, 'square', 140); break;
    }
  },
  /** A small generative band: drone and plucks when calm, drums and bass as `heat` rises. */
  sequence() {
    if (!this.playing || ctx.state !== 'running') { this.next = ctx.currentTime + 0.05; return; }
    const beat = 60 / TEMPO[this.act] / 4, S = SCALES[this.act], R = ROOT[this.act]; if (this.next < ctx.currentTime - 0.5) this.next = ctx.currentTime;
    this.hot = (this.hot ?? 0) + (this.heat - (this.hot ?? 0)) * 0.03;
    while (this.next < ctx.currentTime + 0.15) {
      const i = this.step++, t = this.next, bar = Math.floor(i / 16), chord = [0, 3, 1, 4][Math.floor(bar / 2) % 4], n = k => S[((chord + k) % 5 + 5) % 5] + 12 * Math.floor((chord + k) / 5), f = s => R * Math.pow(2, s / 12), h = this.hot;
      if (i % 32 === 0) for (const k of [0, 2, 4]) { const a = this.tone(f(n(k) - 12), t, beat * 34, 0.05, 'triangle', f(n(k) - 12), music); a.connect(verb); }
      const seed = (i * 7 + bar * 5 + (bar % 4) * 3) % 16;
      if ([0, 3, 6, 10, 12].includes(i % 16) && seed % 3 !== 1) this.bell(n(seed % 5) + (seed > 9 ? 12 : 0), 0.045 + 0.02 * h, 0.9, music, t);
      if (h > 0.15) { if (i % 4 === 0) this.tone(105, t, 0.14, 0.42 * h, 'sine', 38, music); if (i % 8 === 4) this.noise(t, 0.12, 0.17 * h, 1700, 0.7, 'bandpass', 1700, music); if (i % 2 === 1) this.noise(t, 0.03, 0.06 * h, 7500, 1, 'highpass', 7500, music); if ([0, 3, 6, 8, 11, 14].includes(i % 16)) this.tone(f(n(0) - 24), t, beat * 1.7, 0.2 * h, 'sawtooth', f(n(0) - 24) * 0.99, music); }
      this.next += beat;
    }
  },
};
