// Level building blocks. Heights are in tiles above the chunk's entry floor.
// A mission strings chunks together; '~name' uses the mirrored version.
//
// Spawn letters: L light, M medium, H heavy, F flyer, T turret, K sniper
// (each mission's roster decides which automaton that is),
// R relay, * cinder cache, + health, c crate, b barrel, X exit, P player start.
class Chunk {
  constructor(w) { this.w = w; this.g = Array(w).fill(0); this.cells = []; this.items = []; this.roofs = Array(w).fill(null); this.vents = []; }
  ground(x, w, h) { for (let i = x; i < x + w; i++) this.g[i] = h; return this; }
  pit(x, w, depth = 4, kind = 'liquid') { this.ground(x, w, -depth); for (let i = x; i < x + w; i++) this.cells.push([i, -depth, kind]); return this; }
  spikes(x, w) { for (let i = x; i < x + w; i++) this.cells.push([i, this.g[i], 'spikes']); return this; }
  plat(x, w, h) { for (let i = x; i < x + w; i++) this.cells.push([i, h - 1, 'oneway']); return this; }
  /** Solid block whose top surface is at height h. */
  box(x, w, h, t = 1) { for (let i = x; i < x + w; i++) for (let j = 1; j <= t; j++) this.cells.push([i, h - j, 'solid']); return this; }
  roof(h, x = 0, w = this.w - x) { for (let i = x; i < x + w; i++) this.roofs[i] = h; return this; }
  vent(x, w, rise) { this.vents.push([x, w, this.g[x], rise]); return this; }
  gates(l, r) { this.gate = [l, r]; return this; }
  put(t, x, h = this.g[x], wave = 0) { this.items.push({ t, x, h, wave }); return this; }
  many(t, xs, h, wave = 0) { for (const x of xs) this.put(t, x, h ?? this.g[x], wave); return this; }
  hold(points) { this.holdPoints = points; return this; }
  sign(x, text) { this.items.push({ t: 'sign', x, h: this.g[x], text }); return this; }
}
const C = w => new Chunk(w);
export const CHUNKS = {
  start: () => C(16).ground(11, 5, 1).put('P', 4).put('c', 9).put('c', 13, 1),
  end: () => C(16).put('X', 11).put('c', 4),
  flats: () => C(32).ground(7, 6, 1).ground(16, 5, 2).ground(25, 7, 1).plat(9, 5, 4).plat(18, 6, 6)
    .many('L', [10, 19, 27]).put('L', 11, 4).put('*', 21, 6).put('c', 23).put('b', 14),
  pitjump: () => C(30).pit(7, 5).pit(18, 6).plat(20, 2, 1).plat(12, 4, 4).put('L', 14).put('F', 9, 5).put('F', 21, 6).put('M', 26).put('+', 14, 4),
  towers: () => C(36).pit(6, 25, 6).ground(9, 3, 1).ground(16, 3, 3).ground(23, 3, 2).plat(20, 2, 5).plat(28, 2, 2)
    .put('L', 10).put('M', 17).put('L', 24).put('F', 13, 7).put('F', 27, 7).put('*', 20, 5).put('K', 33),
  stairsUp: () => C(32).ground(6, 5, 2).ground(11, 5, 4).ground(16, 6, 6).ground(22, 10, 8)
    .put('L', 9).put('M', 14).put('L', 19).put('M', 27).put('b', 18).plat(9, 3, 7).put('*', 10, 7),
  drop: () => C(30).ground(6, 6, -2).ground(12, 6, -5).ground(18, 12, -8).plat(16, 5, -2).plat(23, 4, -4)
    .put('L', 9).put('M', 15).put('L', 18, -2).many('L', [22, 27]).put('*', 25, -4).put('b', 24),
  corridor: () => C(34).roof(6).ground(12, 5, 1).ground(22, 6, 1).put('T', 10, 5).put('T', 25, 5)
    .many('L', [14, 20]).put('M', 26).put('b', 18).put('c', 30).put('c', 31),
  doubleDeck: () => C(38).roof(11).box(7, 9, 5).box(20, 11, 5).plat(16, 4, 5).plat(4, 3, 3).plat(31, 3, 3)
    .many('L', [12, 24]).put('M', 29).put('M', 10, 5).put('L', 23, 5).put('H', 27, 5).put('*', 30, 5).put('b', 18).put('+', 8, 5),
  arena: () => C(36).roof(12).plat(8, 5, 4).plat(23, 5, 4).plat(14, 8, 7).gates(2, 33)
    .many('L', [14, 21, 27]).put('M', 25, 4).put('L', 10, 4, 1).many('M', [12, 24], undefined, 1).put('F', 18, 9, 1).put('H', 28, 0, 1).put('+', 18, 7),
  arenaSmall: () => C(30).plat(7, 4, 3).plat(19, 4, 3).gates(2, 27).many('L', [14, 20]).put('L', 21, 3)
    .many('L', [12, 18, 23], undefined, 1).put('F', 15, 6, 1).put('+', 8, 3),
  ventShaft: () => C(28).ground(15, 13, 10).vent(11, 3, 14).plat(6, 3, 4).put('*', 7, 4).put('L', 8).put('F', 12, 8).put('M', 20).put('L', 24),
  bridge: () => C(44).pit(6, 32, 5).plat(8, 6, 1).plat(16, 5, 2).box(23, 3, 1).plat(28, 7, 2).ground(38, 6, 2)
    .put('L', 11, 1).put('L', 18, 2).put('M', 32, 2).put('F', 14, 7).put('F', 25, 7).put('K', 41).put('*', 24, 1),
  nest: () => C(36).ground(10, 4, 2).ground(18, 7, 4).box(20, 4, 9, 1).plat(15, 3, 7).put('K', 22, 9).put('*', 21, 9)
    .put('M', 12).many('L', [21, 28]).put('M', 32).put('b', 16),
  bunker: () => C(38).box(10, 15, 5).box(10, 1, 5, 2).box(24, 1, 5, 2).plat(6, 3, 3).many('L', [14, 18]).put('H', 21)
    .many('b', [16, 23]).put('M', 15, 5).put('K', 20, 5).many('c', [12, 13]).put('L', 32).put('+', 17, 5),
  climb: () => C(24).ground(17, 7, 14).roof(20, 0, 24).plat(7, 5, 3).plat(1, 5, 6).plat(8, 5, 8).plat(2, 5, 11).plat(10, 5, 13)
    .put('L', 10, 3).put('L', 3, 6).put('M', 10, 8).put('T', 14, 19).put('F', 8, 15).put('*', 3, 11).put('M', 21),
  thorns: () => C(40).ground(6, 26, -1).spikes(6, 26).box(9, 3, 1, 2).box(15, 4, 2, 3).plat(21, 3, 3).box(26, 3, 2, 3)
    .put('L', 17, 2).put('M', 27, 2).put('F', 20, 7).put('F', 12, 6).put('*', 22, 3).put('M', 36),
  twoWays: () => C(42).roof(12).ground(8, 26, -5).box(10, 9, 1).box(22, 9, 1).plat(19, 3, 1).plat(31, 3, -2).plat(8, 2, -2)
    .many('L', [14, 26], 1).put('M', 24, 1).many('L', [15, 22]).put('H', 27).put('*', 13, -5).put('T', 16, -1).put('T', 26, 11).put('+', 30),
  gauntlet: () => C(44).roof(8).ground(10, 4, 1).ground(20, 4, 2).ground(30, 4, 1).spikes(16, 2).spikes(26, 2)
    .many('T', [8, 22, 34], 7).many('M', [12, 32]).put('H', 39).many('L', [22, 28]).put('+', 36).put('b', 14),
  relayRoom: () => C(36).roof(11).plat(8, 5, 3).box(15, 7, 5).plat(24, 5, 3).put('R', 18, 5).many('L', [11, 26], 3).put('M', 20)
    .put('M', 30).put('T', 18, 10).put('b', 14).put('c', 6),
  relayPerch: () => C(34).ground(12, 10, 3).plat(8, 3, 5).box(15, 5, 7).put('R', 17, 7).put('L', 14).put('M', 20).put('L', 27).put('F', 10, 8).put('F', 24, 8).put('*', 9, 5),
  relayCellar: () => C(36).roof(8).ground(11, 14, -6).plat(11, 3, -3).plat(22, 3, -3).box(14, 8, 0).put('R', 18, -6).put('M', 15, -6).put('M', 22, -6)
    .many('L', [17, 20], 0).put('T', 18, 7).put('*', 24, -6).put('+', 30),
  gardens: () => C(40).pit(12, 6, 3).pit(24, 6, 3).plat(5, 5, 3).plat(12, 6, 4).plat(20, 4, 6).plat(26, 5, 4).plat(32, 5, 7)
    .many('F', [10, 21, 30], 9).many('L', [14, 28], 4).put('M', 21).put('L', 34).put('K', 34, 7).put('*', 22, 6),
  chasm: () => C(46).pit(7, 32, 8).ground(14, 3, -2).vent(14, 3, 11).ground(27, 3, -1).vent(27, 3, 11).plat(20, 4, 3).ground(39, 7, 2)
    .put('F', 11, 6).put('F', 24, 7).put('F', 33, 6).put('L', 22, 3).put('M', 42).put('*', 28, 9),
  overlook: () => C(38).ground(14, 5, 3).ground(19, 19, 6).plat(9, 4, 5).many('L', [16, 23]).put('M', 21).put('H', 30).put('K', 27).put('c', 34).put('b', 25).put('+', 10, 5),
  cratehall: () => C(34).roof(7).ground(12, 8, 1).many('c', [6, 7, 8, 15, 16, 23, 24, 25]).many('b', [9, 17, 22]).put('M', 14).put('L', 18).put('M', 26).put('L', 28).put('T', 20, 6).put('*', 5),
  descent: () => C(26).ground(5, 21, -12).box(8, 14, -2).plat(5, 3, -4).box(5, 12, -6).plat(17, 4, -6).plat(5, 2, -9).plat(18, 5, -9).roof(5)
    .put('L', 14, -2).put('M', 12, -6).put('L', 20, -9).put('M', 15).put('L', 10).put('*', 7),
  hold: () => C(46).roof(14).plat(7, 6, 4).plat(33, 6, 4).box(18, 10, 4).plat(12, 6, 8).plat(28, 6, 8).gates(2, 43).put('+', 23, 4).put('+', 14, 8)
    .many('c', [20, 26], 4).hold([[6, 0], [40, 0], [10, 4], [36, 4], [15, 8], [31, 8], [23, 11]]),
  bossA: () => C(40).plat(7, 6, 4).plat(27, 6, 4).gates(2, 37).put('BOSS', 27).put('+', 9, 4).put('+', 30, 4),
  bossB: () => C(40).roof(15).plat(5, 5, 4).plat(30, 5, 4).plat(12, 5, 7).plat(23, 5, 7).gates(2, 37).put('BOSS', 20, 9).put('+', 7, 4).put('+', 32, 4),
  bossC: () => C(42).roof(14).box(8, 5, 3, 1).box(29, 5, 3, 1).plat(17, 8, 5).gates(2, 39).put('BOSS', 21, 10).put('+', 20, 5).put('+', 22, 5),
  bossD: () => C(40).plat(6, 7, 4).plat(27, 7, 4).plat(16, 8, 7).gates(2, 37).put('BOSS', 29).put('+', 19, 7),
  bossE: () => C(46).roof(17).plat(6, 6, 4).plat(34, 6, 4).plat(13, 5, 7).plat(28, 5, 7).box(20, 6, 3, 1).gates(2, 43).put('BOSS', 23, 10).put('+', 8, 4).put('+', 37, 4),
};
