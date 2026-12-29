/** Collects keyboard, mouse and touch into one input object per simulation step. */
export class Input {
  constructor(canvas, ren) {
    this.ren = ren; this.keys = new Set(); this.once = {}; this.mouse = { x: 0, y: 0, down: false }; this.touch = false; this.stick = null; this.aimStick = null; this.on = false;
    const map = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', Space: 'jump', ArrowUp: 'jump', KeyS: 'down', ArrowDown: 'down' };
    addEventListener('keydown', e => {
      if (!this.on || e.target.closest?.('input,textarea')) return; const k = map[e.code];
      if (k) { if (!this.keys.has(k) && k === 'jump') this.once.jumpP = true; this.keys.add(k); e.preventDefault(); }
      if (e.repeat) return;
      if (e.code.startsWith('Shift')) this.once.dashP = true; else if (e.code === 'KeyQ') this.once.lullP = true; else if (e.code === 'KeyR') this.once.reloadP = true; else if (/^Digit[1-4]$/.test(e.code)) this.once.slot = +e.code[5] - 1; else if (e.code === 'KeyE') this.once.swap = 1;
    });
    addEventListener('keyup', e => { const k = map[e.code]; if (k) this.keys.delete(k); });
    addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false; });
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.touch = false; } });
    canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; this.touch = false; this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.button === 0) { this.mouse.down = true; this.once.fireP = true; } if (e.button === 2) this.once.dashP = true; canvas.setPointerCapture?.(e.pointerId); });
    addEventListener('pointerup', e => { if (e.pointerType !== 'touch' && e.button === 0) this.mouse.down = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { if (this.on) { e.preventDefault(); this.once.swap = e.deltaY > 0 ? 1 : -1; } }, { passive: false });
    this.pads();
  }
  pads() {
    const el = document.getElementById('touch'); const sticks = { move: 'stick', aim: 'aimStick' };
    el.addEventListener('touchstart', e => { e.preventDefault(); this.touch = true; for (const t of e.changedTouches) { const b = t.target.closest('[data-pad]'); if (!b) continue; const k = b.dataset.pad; if (sticks[k]) this[sticks[k]] = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: 0, y: 0, el: b }; else if (k === 'jump') { this.once.jumpP = true; this.keys.add('jump'); this.jumpId = t.identifier; } else if (k === 'swap') this.once.swap = 1; else if (k === 'pause') this.onPause?.(); else this.once[k + 'P'] = true; } }, { passive: false });
    el.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) for (const s of [this.stick, this.aimStick]) if (s?.id === t.identifier) { const dx = t.clientX - s.x0, dy = t.clientY - s.y0, l = Math.hypot(dx, dy) || 1, k = Math.min(1, 46 / l); s.x = dx * k / 46; s.y = dy * k / 46; s.el.style.setProperty('--x', dx * k + 'px'); s.el.style.setProperty('--y', dy * k + 'px'); } }, { passive: false });
    const up = e => { for (const t of e.changedTouches) { for (const n of ['stick', 'aimStick']) if (this[n]?.id === t.identifier) { this[n].el.style.removeProperty('--x'); this[n].el.style.removeProperty('--y'); this[n] = null; } if (t.identifier === this.jumpId) { this.keys.delete('jump'); this.jumpId = null; } } };
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
  }
  read(p) {
    const s = this.stick, a = this.aimStick, o = this.once; this.once = {};
    const i = { left: this.keys.has('left') || s?.x < -0.3, right: this.keys.has('right') || s?.x > 0.3, down: this.keys.has('down') || s?.y > 0.75, jump: this.keys.has('jump'), fire: this.mouse.down, ...o };
    if (this.touch) { if (a && Math.hypot(a.x, a.y) > 0.25) this.dir = { x: a.x, y: a.y }; else if (!a && (i.left || i.right)) this.dir = { x: i.left ? -1 : 1, y: 0 }; const d = this.dir ?? { x: 1, y: 0 }, l = Math.hypot(d.x, d.y) || 1; i.aim = { x: p.x + d.x / l * 300, y: p.y - 14 + d.y / l * 300 }; i.fire = !!a && Math.hypot(a.x, a.y) > 0.55; i.auto = true; }
    else i.aim = this.ren.toWorld(this.mouse.x, this.mouse.y);
    return i;
  }
  clear() { this.once = {}; this.keys.clear(); this.mouse.down = false; }
}
