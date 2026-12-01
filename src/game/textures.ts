import Phaser from 'phaser';
import { ROOMS } from '../data/rooms';
import type { Appearance } from '../state/types';
import { COSMETICS } from '../data/progression';

/**
 * Toda a pixel art é desenhada por código (sem arquivos de imagem):
 * 1 "pixel" de arte = 2 px na tela. Tiles têm 16x16 pixels de arte (32 px).
 */
export const TILE = 32;
const U = 2;

type Px = (x: number, y: number, w: number, h: number, c: string) => void;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w * U; c.height = h * U;
  const ctx = c.getContext('2d')!;
  const px: Px = (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(x * U, y * U, ww * U, hh * U); };
  return { c, ctx, px };
}

function add(scene: Phaser.Scene, key: string, w: number, h: number, draw: (px: Px, ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const { c, ctx, px } = canvas(w, h);
  draw(px, ctx);
  scene.textures.addCanvas(key, c);
}

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
};

// ------------------------------------------------------------------ tileset
export const T = {
  grass: 0, plaza: 1, plaza2: 2, hedge: 3, mat: 4,
  floorA: (r: number) => 5 + r * 4, floorB: (r: number) => 6 + r * 4, wallTop: (r: number) => 7 + r * 4, wallFace: (r: number) => 8 + r * 4,
  emblem: 5 + 9 * 4,
};
export const TILE_COUNT = T.emblem + 1;

function seeded(i: number) { let s = i * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

export function buildTileset(scene: Phaser.Scene) {
  add(scene, 'tiles', 16 * TILE_COUNT, 16, (px) => {
    const at = (i: number, f: (x: number, y: number, w: number, h: number, c: string) => void) => (x: number, y: number, w: number, h: number, c: string) => f(i * 16 + x, y, w, h, c);
    // grama
    { const p = at(T.grass, px); p(0, 0, 16, 16, '#3f7a4a'); const r = seeded(1); for (let k = 0; k < 14; k++) p(Math.floor(r() * 15), Math.floor(r() * 15), 1, 2, r() > .5 ? '#4f8f57' : '#356a3f'); }
    // piso da praça
    for (const [idx, base] of [[T.plaza, '#c9c2b4'], [T.plaza2, '#c2bbac']] as const) {
      const p = at(idx, px); p(0, 0, 16, 16, base); p(0, 0, 16, 1, shade(base, .06)); p(0, 15, 16, 1, shade(base, -.08)); p(15, 0, 1, 16, shade(base, -.06)); p(7, 0, 1, 16, shade(base, -.04)); p(0, 7, 16, 1, shade(base, -.04));
    }
    // cerca viva
    { const p = at(T.hedge, px); p(0, 0, 16, 16, '#2b5a34'); const r = seeded(3); for (let k = 0; k < 18; k++) p(Math.floor(r() * 14), Math.floor(r() * 14), 2, 2, r() > .5 ? '#3a7444' : '#21482a'); p(0, 14, 16, 2, '#1a3a21'); }
    // capacho
    { const p = at(T.mat, px); p(0, 0, 16, 16, '#c9c2b4'); p(1, 3, 14, 10, '#7a4b33'); p(2, 4, 12, 8, '#8f5a3e'); for (let x = 3; x < 13; x += 2) p(x, 5, 1, 6, '#7a4b33'); }
    ROOMS.forEach((room, ri) => {
      // pisos (dois tons para padrão xadrez/tábuas)
      [room.floorA, room.floorB].forEach((base, j) => {
        const p = at(j ? T.floorB(ri) : T.floorA(ri), px);
        p(0, 0, 16, 16, base);
        if (['quarto', 'biblioteca', 'faculdade'].includes(room.id)) { // tábuas de madeira
          for (let y = 0; y < 16; y += 4) { p(0, y + 3, 16, 1, shade(base, -.07)); p(((y / 4) % 2) * 8 + 3, y, 1, 3, shade(base, -.05)); }
        } else { p(0, 0, 16, 1, shade(base, .05)); p(0, 15, 16, 1, shade(base, -.06)); p(15, 0, 1, 16, shade(base, -.05)); }
      });
      const wt = at(T.wallTop(ri), px); wt(0, 0, 16, 16, room.wall); wt(0, 0, 16, 2, shade(room.wall, .1)); wt(0, 14, 16, 2, shade(room.wall, -.08));
      const wf = at(T.wallFace(ri), px); wf(0, 0, 16, 16, shade(room.wall, .14)); wf(0, 0, 16, 3, shade(room.wall, .02)); wf(0, 3, 16, 1, room.accent); wf(0, 13, 16, 3, shade(room.wall, -.02));
      for (let x = 2; x < 16; x += 6) wf(x, 6, 1, 6, shade(room.wall, .08));
    });
    // emblema do campus na praça
    { const p = at(T.emblem, px); p(0, 0, 16, 16, '#c9c2b4'); p(2, 2, 12, 12, '#3a4158'); p(3, 3, 10, 10, '#4f7cff'); p(5, 6, 2, 4, '#fff'); p(4, 7, 1, 2, '#fff'); p(9, 6, 2, 4, '#fff'); p(11, 7, 1, 2, '#fff'); p(7, 5, 2, 1, '#ffd54a'); p(7, 10, 2, 1, '#ffd54a'); }
  });
}

// ------------------------------------------------------------------ objetos
export function buildProps(scene: Phaser.Scene) {
  const wood = '#8a5a3c', woodD = '#6b4329', metalD = '#5f6678', dark = '#1b1f2a';
  // mesa com computador (2x1 tiles + monitor)
  add(scene, 'desk_pc', 32, 22, (p) => {
    p(1, 10, 30, 8, woodD); p(0, 8, 32, 4, wood); p(2, 18, 2, 4, woodD); p(28, 18, 2, 4, woodD);
    p(10, 0, 12, 9, dark); p(11, 1, 10, 6, '#3ee6a8'); p(12, 2, 5, 1, '#c8ffe9'); p(12, 4, 7, 1, '#9af5d0'); p(15, 9, 2, 1, metalD);
    p(4, 9, 5, 2, '#d7dbe6'); p(23, 9, 2, 2, '#d7dbe6');
  });
  add(scene, 'monitor_glow', 16, 12, (p) => { p(0, 0, 16, 12, 'rgba(62,230,168,0.35)'); });
  add(scene, 'bookshelf', 32, 32, (p) => {
    p(0, 0, 32, 32, woodD); p(1, 1, 30, 30, '#4a2f22');
    const cols = ['#c44d58', '#4f7cff', '#e6b45a', '#3ee6a8', '#c59bff', '#ff9f43', '#e9e9f2'];
    for (let row = 0; row < 3; row++) {
      p(1, 10 + row * 10, 30, 2, wood);
      let x = 2; let i = row * 3;
      while (x < 29) { const w = 2 + (i % 3 === 0 ? 1 : 0); const h = 6 + (i % 2); p(x, 10 + row * 10 - h, w, h, cols[i % cols.length]); x += w + (i % 4 === 0 ? 1 : 0); i++; }
    }
  });
  add(scene, 'bed', 24, 32, (p) => {
    p(0, 0, 24, 32, woodD); p(1, 2, 22, 29, '#e9e9f2'); p(3, 3, 18, 6, '#ffffff'); p(1, 12, 22, 19, '#4f7cff'); p(1, 12, 22, 2, '#7aa2ff'); p(0, 0, 24, 3, wood);
  });
  add(scene, 'wardrobe', 24, 32, (p) => {
    p(0, 0, 24, 32, woodD); p(1, 1, 22, 30, wood); p(11, 2, 2, 28, woodD); p(8, 14, 2, 4, '#ffd54a'); p(14, 14, 2, 4, '#ffd54a'); p(0, 30, 24, 2, '#4a2f22');
  });
  add(scene, 'planner', 32, 22, (p) => {
    p(0, 8, 32, 4, wood); p(1, 12, 30, 6, woodD); p(2, 18, 2, 4, woodD); p(28, 18, 2, 4, woodD);
    p(4, 2, 12, 7, '#f6efe0'); p(5, 3, 10, 1, '#c44d58'); for (let y = 5; y < 9; y += 2) p(5, y, 9, 1, '#b8ae98');
    p(19, 3, 6, 6, '#ffd54a'); p(21, 0, 2, 3, '#e9e9f2');
  });
  add(scene, 'plant', 16, 24, (p) => {
    p(4, 16, 8, 8, '#b5643c'); p(3, 15, 10, 2, '#c97a4e');
    p(7, 6, 2, 10, '#2f6b3a'); p(2, 4, 6, 6, '#3f8f4f'); p(8, 2, 6, 7, '#4fa85f'); p(4, 9, 8, 6, '#3f8f4f'); p(9, 5, 3, 2, '#7fd18a');
  });
  add(scene, 'rug', 64, 40, (p) => { p(0, 0, 64, 40, '#7a3e5a'); p(2, 2, 60, 36, '#9a4f72'); p(6, 6, 52, 28, '#7a3e5a'); p(8, 8, 48, 24, '#c97a9a'); });
  add(scene, 'blackboard', 64, 24, (p) => {
    p(0, 0, 64, 22, woodD); p(2, 2, 60, 18, '#1f3a2e'); p(6, 6, 20, 1, '#e9e9f2'); p(6, 9, 14, 1, '#e9e9f2'); p(30, 5, 10, 10, 'rgba(255,255,255,.0)');
    p(32, 6, 1, 9, '#e9e9f2'); p(32, 14, 10, 1, '#e9e9f2'); p(34, 12, 2, 2, '#ffd54a'); p(38, 9, 2, 5, '#ffd54a'); p(46, 7, 12, 1, '#c9e4a6'); p(46, 10, 9, 1, '#c9e4a6'); p(2, 20, 60, 2, '#c9a37a');
  });
  add(scene, 'student_desk', 24, 18, (p) => { p(0, 4, 24, 4, wood); p(1, 8, 22, 4, woodD); p(2, 12, 2, 6, woodD); p(20, 12, 2, 6, woodD); p(6, 1, 8, 4, '#f6efe0'); p(16, 2, 1, 3, '#4f7cff'); });
  add(scene, 'teacher_desk', 40, 22, (p) => { p(0, 8, 40, 5, wood); p(1, 13, 38, 7, woodD); p(4, 3, 10, 6, '#c44d58'); p(5, 4, 8, 1, '#f6efe0'); p(26, 2, 8, 7, '#e9e9f2'); p(27, 3, 6, 1, '#c44d58'); p(27, 5, 4, 1, '#4f7cff'); });
  add(scene, 'clock', 16, 16, (p) => { p(3, 1, 10, 14, '#e9e9f2'); p(1, 3, 14, 10, '#e9e9f2'); p(4, 2, 8, 12, '#fff'); p(7, 4, 2, 5, dark); p(8, 7, 4, 2, dark); });
  add(scene, 'screen', 64, 30, (p) => { p(0, 0, 64, 2, metalD); p(2, 2, 60, 26, '#e9e9f2'); p(4, 4, 56, 22, '#1f2540'); p(8, 8, 20, 2, '#7aa2ff'); p(8, 12, 30, 1, '#9db8ff'); p(8, 15, 26, 1, '#9db8ff'); p(42, 8, 14, 14, '#ff5d73'); p(47, 12, 4, 6, '#fff'); });
  add(scene, 'sofa', 48, 20, (p) => { p(0, 0, 48, 8, '#4a5a8a'); p(0, 6, 48, 10, '#5b6ea6'); p(0, 4, 4, 14, '#4a5a8a'); p(44, 4, 4, 14, '#4a5a8a'); p(2, 16, 3, 4, dark); p(43, 16, 3, 4, dark); });
  add(scene, 'workbench', 48, 24, (p) => {
    p(0, 8, 48, 5, '#d0d4dc'); p(1, 13, 46, 7, metalD); p(2, 20, 3, 4, dark); p(43, 20, 3, 4, dark);
    p(4, 3, 14, 6, dark); p(5, 4, 12, 4, '#ff9f43'); p(24, 4, 6, 5, '#4f7cff'); p(34, 2, 10, 7, '#e9e9f2'); p(36, 4, 6, 1, '#ff9f43'); p(36, 6, 4, 1, '#3ee6a8');
  });
  add(scene, 'kanban', 64, 28, (p) => {
    p(0, 0, 64, 26, '#e9e9f2'); p(1, 1, 62, 24, '#f8f8fc'); p(21, 2, 1, 22, '#c8cbd6'); p(42, 2, 1, 22, '#c8cbd6');
    const notes = [[3, 4, '#ffd54a'], [3, 12, '#ffd54a'], [24, 4, '#7aa2ff'], [24, 12, '#ff9f43'], [45, 4, '#3ee6a8'], [45, 12, '#3ee6a8'], [52, 18, '#3ee6a8']] as const;
    notes.forEach(([x, y, c]) => { p(x, y, 8, 6, c); p(x + 1, y + 2, 5, 1, 'rgba(0,0,0,.25)'); });
  });
  add(scene, 'printer3d', 24, 28, (p) => { p(0, 22, 24, 6, dark); p(1, 0, 2, 22, metalD); p(21, 0, 2, 22, metalD); p(1, 0, 22, 2, metalD); p(10, 6, 4, 4, '#ff9f43'); p(8, 14, 8, 8, '#4fd8ff'); });
  add(scene, 'flashboard', 64, 28, (p) => {
    p(0, 0, 64, 26, '#3a2f4f'); p(2, 2, 60, 22, '#4b3f63');
    for (let i = 0; i < 6; i++) { const x = 4 + (i % 3) * 20, y = 4 + Math.floor(i / 3) * 10; p(x, y, 16, 8, i % 2 ? '#c59bff' : '#f6efe0'); p(x + 2, y + 2, 10, 1, '#4b3f63'); p(x + 2, y + 4, 6, 1, '#4b3f63'); }
  });
  add(scene, 'server', 24, 36, (p) => {
    p(0, 0, 24, 36, '#0b1418'); p(1, 1, 22, 34, '#16262d');
    for (let y = 3; y < 33; y += 5) { p(3, y, 18, 3, '#0b1418'); p(4, y + 1, 2, 1, '#4fd8ff'); p(7, y + 1, 1, 1, '#3ee6a8'); }
  });
  add(scene, 'server_led', 24, 36, (p) => { for (let y = 3; y < 33; y += 5) { p(4, y + 1, 2, 1, '#bff3ff'); p(17, y + 1, 2, 1, y % 2 ? '#ff5d73' : '#3ee6a8'); } });
  add(scene, 'holo', 32, 32, (p) => {
    p(6, 24, 20, 8, '#0b1418'); p(8, 22, 16, 3, '#16262d'); p(10, 23, 12, 1, '#4fd8ff');
    p(8, 2, 16, 18, 'rgba(79,216,255,0.22)'); p(10, 4, 12, 1, '#bff3ff'); p(10, 8, 8, 1, '#4fd8ff'); p(10, 11, 10, 1, '#4fd8ff'); p(10, 14, 6, 1, '#4fd8ff');
  });
  add(scene, 'trophy_case', 48, 32, (p) => {
    p(0, 0, 48, 32, woodD); p(2, 2, 44, 26, 'rgba(200,230,255,0.35)'); p(2, 15, 44, 2, wood);
    [[6, 6], [20, 4], [34, 6]].forEach(([x, y]) => { p(x, y, 8, 5, '#ffd54a'); p(x + 3, y + 5, 2, 3, '#e0b030'); p(x + 1, y + 8, 6, 2, '#c08a20'); });
    p(8, 20, 6, 6, '#c0c6d6'); p(24, 21, 6, 5, '#d08a4a'); p(36, 19, 6, 7, '#ffd54a');
  });
  add(scene, 'pedestal', 24, 36, (p) => { p(2, 26, 20, 10, '#d8d2c0'); p(0, 24, 24, 3, '#efe9d8'); p(6, 4, 12, 20, '#ffd54a'); p(9, 0, 6, 6, '#ffe08a'); p(8, 10, 8, 2, '#c08a20'); });
  add(scene, 'skilltree', 48, 40, (p) => {
    p(8, 32, 32, 8, '#2b220c'); p(10, 30, 28, 3, '#5b4a1f');
    p(22, 10, 4, 22, '#c08a20'); p(12, 16, 10, 2, '#c08a20'); p(26, 12, 10, 2, '#c08a20');
    [[8, 12], [18, 4], [32, 8], [38, 18], [6, 22]].forEach(([x, y], i) => { p(x, y, 6, 6, i % 2 ? '#ffd54a' : '#4fd8ff'); p(x + 1, y + 1, 2, 2, '#fff'); });
  });
  add(scene, 'chart_board', 48, 28, (p) => { p(0, 0, 48, 26, '#e9e9f2'); p(2, 2, 44, 22, '#fff'); [[6, 14], [12, 10], [18, 12], [24, 6], [30, 8], [36, 4]].forEach(([x, h]) => p(x, 22 - h * 1.4, 4, h * 1.4, '#ffd54a')); p(4, 22, 40, 1, '#5b4a1f'); });
  add(scene, 'window', 40, 20, (p) => { p(0, 0, 40, 20, '#e9e9f2'); p(2, 2, 36, 16, '#9fd3ff'); p(19, 2, 2, 16, '#e9e9f2'); p(4, 4, 8, 2, '#d6efff'); p(24, 4, 6, 2, '#d6efff'); });
  add(scene, 'lamp', 16, 32, (p) => { p(7, 8, 2, 22, '#3a3f4f'); p(4, 30, 8, 2, '#3a3f4f'); p(3, 0, 10, 9, '#ffe08a'); p(5, 2, 6, 5, '#fff6cf'); });
  add(scene, 'tree', 48, 56, (p) => {
    p(20, 38, 8, 16, '#6b4329'); p(14, 52, 20, 4, 'rgba(0,0,0,.18)');
    p(6, 14, 36, 26, '#2f6b3a'); p(10, 6, 28, 12, '#3f8f4f'); p(2, 20, 12, 14, '#3f8f4f'); p(34, 18, 12, 14, '#356f40'); p(14, 10, 10, 6, '#5fb06a'); p(28, 22, 6, 4, '#5fb06a');
  });
  add(scene, 'bench', 40, 18, (p) => { p(0, 2, 40, 4, '#8a5a3c'); p(0, 8, 40, 4, '#a06c48'); p(3, 12, 3, 6, '#3a3f4f'); p(34, 12, 3, 6, '#3a3f4f'); });
  add(scene, 'streetlamp', 16, 48, (p) => { p(7, 8, 2, 38, '#2a2f3d'); p(4, 46, 8, 2, '#2a2f3d'); p(3, 2, 10, 7, '#2a2f3d'); p(4, 4, 8, 4, '#ffe08a'); });
  add(scene, 'arrow', 16, 12, (p) => { p(5, 0, 6, 6, '#ffd54a'); p(1, 5, 14, 2, '#ffd54a'); p(3, 7, 10, 2, '#ffd54a'); p(5, 9, 6, 2, '#ffd54a'); p(7, 11, 2, 1, '#ffd54a'); p(6, 1, 2, 4, '#fff6cf'); });
  add(scene, 'sparkle', 12, 12, (p) => { p(5, 0, 2, 12, '#fff6cf'); p(0, 5, 12, 2, '#fff6cf'); p(4, 4, 4, 4, '#ffd54a'); });
  add(scene, 'shadow', 14, 6, (p) => { p(2, 0, 10, 6, 'rgba(0,0,0,.22)'); p(0, 1, 14, 4, 'rgba(0,0,0,.22)'); });

  // luz radial (usada para "apagar" a escuridão à noite e para brilho aditivo)
  if (scene.textures.exists('light')) scene.textures.remove('light');
  const lc = document.createElement('canvas'); lc.width = lc.height = 256;
  const lx = lc.getContext('2d')!; const gr = lx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  lx.fillStyle = gr; lx.fillRect(0, 0, 256, 256);
  scene.textures.addCanvas('light', lc);
}

// ------------------------------------------------------------------ personagem
/** Spritesheet 4 direções x 4 quadros (16x24 px de arte cada). Ordem: baixo, esquerda, direita, cima. */
const FW = 16, FH = 24;
export function drawCharacter(a: Appearance, equipped: { hat?: string; glasses?: string; top?: string }) {
  const hat = COSMETICS.find((c) => c.id === equipped.hat);
  const glasses = COSMETICS.find((c) => c.id === equipped.glasses);
  const top = COSMETICS.find((c) => c.id === equipped.top);
  const shirt = top?.color ?? a.shirt;
  const { c, px } = canvas(FW * 4, FH * 4);
  const outline = '#1a1420';
  for (let dir = 0; dir < 4; dir++) {
    for (let f = 0; f < 4; f++) {
      const ox = f * FW, oy = dir * FH;
      const P = (x: number, y: number, w: number, h: number, col: string) => px(ox + x, oy + y, w, h, col);
      const step = f === 1 ? 1 : f === 3 ? -1 : 0;
      const bob = f % 2 ? 1 : 0;
      // pernas
      P(5, 18 + 0, 3, 5 - (step > 0 ? 1 : 0), a.pants); P(8, 18, 3, 5 - (step < 0 ? 1 : 0), a.pants);
      P(5, 22 - (step > 0 ? 1 : 0), 3, 1, outline); P(8, 22 - (step < 0 ? 1 : 0), 3, 1, outline);
      // tronco
      P(4, 11 + bob, 8, 8, shirt); P(4, 11 + bob, 8, 1, shade(shirt, .12)); P(4, 18 + bob, 8, 1, shade(shirt, -.15));
      if (top?.id === 'hoodie') { P(6, 12 + bob, 1, 3, '#e9e9f2'); P(9, 12 + bob, 1, 3, '#e9e9f2'); }
      if (top?.id === 'jacket') { P(7, 11 + bob, 2, 8, '#e9e9f2'); }
      // braços
      const armSwing = dir === 0 || dir === 3 ? step : 0;
      if (dir !== 2) P(3, 12 + bob + armSwing, 2, 6, shirt), P(3, 17 + bob + armSwing, 2, 1, a.skin);
      if (dir !== 1) P(11, 12 + bob - armSwing, 2, 6, shirt), P(11, 17 + bob - armSwing, 2, 1, a.skin);
      // cabeça
      P(4, 2 + bob, 8, 9, a.skin); P(3, 4 + bob, 1, 5, a.skin); P(12, 4 + bob, 1, 5, a.skin);
      // cabelo
      if (dir === 3) P(3, 1 + bob, 10, 8, a.hair);
      else {
        P(3, 1 + bob, 10, 3, a.hair);
        if (a.hairStyle === 1) { P(3, 3 + bob, 2, 6, a.hair); P(11, 3 + bob, 2, 6, a.hair); }
        if (a.hairStyle === 2) { P(4, 0 + bob, 8, 1, a.hair); P(2, 2 + bob, 2, 3, a.hair); P(12, 2 + bob, 2, 3, a.hair); }
        if (dir === 1) P(9, 3 + bob, 4, 4, a.hair);
        if (dir === 2) P(3, 3 + bob, 4, 4, a.hair);
      }
      // olhos
      if (dir === 0) { P(5, 6 + bob, 2, 2, outline); P(9, 6 + bob, 2, 2, outline); P(7, 9 + bob, 2, 1, shade(a.skin, -.2)); }
      if (dir === 1) P(5, 6 + bob, 2, 2, outline);
      if (dir === 2) P(9, 6 + bob, 2, 2, outline);
      if (glasses && dir !== 3) {
        if (dir === 0) { P(4, 5 + bob, 4, 3, glasses.color); P(8, 5 + bob, 4, 3, glasses.color); P(5, 6 + bob, 2, 1, '#9fd3ff'); P(9, 6 + bob, 2, 1, '#9fd3ff'); }
        else P(dir === 1 ? 4 : 8, 5 + bob, 4, 3, glasses.color);
      }
      // acessório de cabeça
      if (hat) {
        if (hat.id === 'cap') { P(3, 0 + bob, 10, 3, hat.color); if (dir === 0) P(4, 3 + bob, 8, 1, shade(hat.color, -.2)); if (dir === 1) P(1, 2 + bob, 3, 1, hat.color); if (dir === 2) P(12, 2 + bob, 3, 1, hat.color); }
        if (hat.id === 'beanie') { P(3, -0 + bob, 10, 4, hat.color); P(3, 3 + bob, 10, 1, shade(hat.color, -.2)); P(7, 0 + bob, 2, 1, '#fff'); }
        if (hat.id === 'crown') { P(4, 0 + bob, 8, 2, hat.color); P(4, -0 + bob, 1, 1, hat.color); P(7, 0 + bob, 2, 1, '#ff5d73'); }
        if (hat.id === 'headset') { P(3, 0 + bob, 10, 1, hat.color); P(2, 4 + bob, 2, 4, '#3a3f4f'); P(12, 4 + bob, 2, 4, '#3a3f4f'); }
        if (hat.id === 'gradcap') { P(2, 0 + bob, 12, 2, hat.color); P(5, 2 + bob, 6, 1, hat.color); P(12, 2 + bob, 1, 4, '#ffd54a'); }
      }
    }
  }
  return c;
}

export function buildCharacter(scene: Phaser.Scene, key: string, a: Appearance, equipped: { hat?: string; glasses?: string; top?: string }) {
  const c = drawCharacter(a, equipped);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, c)!;
  for (let i = 0; i < 16; i++) tex.add(i, 0, (i % 4) * FW * U, Math.floor(i / 4) * FH * U, FW * U, FH * U);
}

export function buildNpc(scene: Phaser.Scene) {
  buildCharacter(scene, 'ada', { skin: '#8d5a3b', hair: '#4fd8ff', hairStyle: 1, shirt: '#e9e9f2', pants: '#16262d' }, { glasses: 'glasses' });
}
