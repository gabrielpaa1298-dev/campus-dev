import { ROOMS, type RoomId } from '../data/rooms';
import { T } from './textures';

/**
 * Mapa do campus gerado a partir de uma grade 3x3 de salas, ligadas por corredores
 * (equivalente a um mapa do Tiled, mas versionado como código).
 */
export const ROOM_W = 16; // inclui paredes
export const ROOM_H = 12;
export const GAP = 4;
export const MARGIN = 3;
export const MAP_W = MARGIN * 2 + ROOM_W * 3 + GAP * 2;
export const MAP_H = MARGIN * 2 + ROOM_H * 3 + GAP * 2;

export interface RoomRect { id: RoomId; index: number; x: number; y: number; w: number; h: number; doors: { x: number; y: number; side: 'top' | 'bottom' }[] }

export interface PropDef {
  tex: string;
  /** posição no interior da sala, em tiles (0,0 = canto interno superior esquerdo) */
  x: number;
  y: number;
  /** caixa de colisão em tiles, relativa ao canto superior esquerdo do sprite; omitir = sem colisão */
  body?: [number, number, number, number];
  action?: string;
  label?: string;
  light?: boolean;
  glow?: boolean;
}

export const roomRects: RoomRect[] = ROOMS.map((r, i) => {
  const x = MARGIN + r.col * (ROOM_W + GAP);
  const y = MARGIN + r.row * (ROOM_H + GAP);
  const cx = x + Math.floor(ROOM_W / 2) - 1;
  const doors: RoomRect['doors'] = [];
  if (r.row < 2) doors.push({ x: cx, y: y + ROOM_H - 1, side: 'bottom' });
  if (r.row > 0) doors.push({ x: cx, y, side: 'top' });
  return { id: r.id, index: i, x, y, w: ROOM_W, h: ROOM_H, doors };
});

/** Mobília de cada sala. Interior útil: x 0..13, y 0..9 (porta central em x 6..7). */
export const PROPS: Record<RoomId, PropDef[]> = {
  quarto: [
    { tex: 'window', x: 1, y: -1 }, { tex: 'window', x: 9.5, y: -1 },
    { tex: 'bed', x: 0.25, y: 0.4, body: [0, 0, 0.75, 1] },
    { tex: 'rug', x: 4.5, y: 3.5 },
    { tex: 'planner', x: 10.5, y: 0.6, body: [0, 0.3, 1, 0.4], action: 'planner', label: 'Planejar o dia', light: true },
    { tex: 'wardrobe', x: 12.6, y: 4, body: [0, 0.3, 0.75, 0.7], action: 'wardrobe', label: 'Guarda-roupa' },
    { tex: 'plant', x: 0.3, y: 8.5, body: [0, 0.5, 0.5, 0.25] }, { tex: 'plant', x: 12.9, y: 8.5, body: [0, 0.5, 0.5, 0.25] },
    { tex: 'lamp', x: 3.2, y: 0.3, light: true },
  ],
  cursos: [
    { tex: 'screen', x: 5, y: -0.6, action: 'courses', label: 'Ver cursos do cronograma', glow: true },
    { tex: 'desk_pc', x: 1, y: 3, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Abrir aula do dia', glow: true },
    { tex: 'desk_pc', x: 4, y: 3, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Abrir aula do dia', glow: true },
    { tex: 'desk_pc', x: 9, y: 3, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Abrir aula do dia', glow: true },
    { tex: 'desk_pc', x: 12, y: 3, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Abrir aula do dia', glow: true },
    { tex: 'sofa', x: 1, y: 7.5, body: [0, 0.2, 1.5, 0.4] }, { tex: 'sofa', x: 10.5, y: 7.5, body: [0, 0.2, 1.5, 0.4] },
    { tex: 'plant', x: 13.2, y: 0.4, body: [0, 0.5, 0.5, 0.25] },
  ],
  faculdade: [
    { tex: 'blackboard', x: 5, y: -0.5, action: 'missions', label: 'Aula do CS50' },
    { tex: 'clock', x: 1.5, y: -0.6 },
    { tex: 'teacher_desk', x: 9.5, y: 1.6, body: [0, 0.3, 1.25, 0.4], action: 'agenda', label: 'Agenda de provas e trabalhos' },
    ...[0, 1, 2].flatMap((r) => [1.5, 4, 9, 11.5].map((x) => ({ tex: 'student_desk', x, y: 4 + r * 1.9, body: [0, 0.2, 0.75, 0.3] as [number, number, number, number], action: 'missions', label: 'Estudar a aula do dia' }))),
    { tex: 'lamp', x: 0.2, y: 0.4, light: true },
  ],
  biblioteca: [
    ...[0, 2, 9.9, 11.9].map((x) => ({ tex: 'bookshelf', x, y: -0.5, body: [0, 0.4, 1, 0.6] as [number, number, number, number], action: 'library', label: 'Materiais e documentação' })),
    { tex: 'bookshelf', x: 0, y: 4, body: [0, 0.2, 1, 0.8], action: 'library', label: 'Materiais e documentação' },
    { tex: 'bookshelf', x: 12, y: 4, body: [0, 0.2, 1, 0.8], action: 'library', label: 'Materiais e documentação' },
    { tex: 'workbench', x: 3.5, y: 4.4, body: [0, 0.3, 1.5, 0.4], action: 'missions', label: 'Leitura de inglês técnico' },
    { tex: 'planner', x: 8.5, y: 4.6, body: [0, 0.3, 1, 0.4], action: 'notes', label: 'Minhas anotações' },
    { tex: 'lamp', x: 4.6, y: 7.6, light: true }, { tex: 'lamp', x: 9.6, y: 7.6, light: true },
    { tex: 'plant', x: 1.5, y: 8.4, body: [0, 0.5, 0.5, 0.25] }, { tex: 'plant', x: 12, y: 8.4, body: [0, 0.5, 0.5, 0.25] },
  ],
  programacao: [
    { tex: 'kanban', x: 1, y: -0.6, action: 'challenges', label: 'Todos os desafios' },
    { tex: 'server', x: 12.9, y: -0.3, body: [0, 0.5, 0.75, 0.6] },
    ...[[1, 2.6], [4.5, 2.6], [8.5, 2.6], [1, 6], [4.5, 6], [8.5, 6], [11.5, 6]].map(([x, y]) => ({ tex: 'desk_pc', x, y, body: [0, 0.4, 1, 0.3] as [number, number, number, number], action: 'missions', label: 'Abrir editor de código', glow: true })),
  ],
  projetos: [
    { tex: 'kanban', x: 5, y: -0.6, action: 'projects', label: 'Projetos do portfólio' },
    { tex: 'workbench', x: 0.6, y: 2.5, body: [0, 0.3, 1.5, 0.4], action: 'missions', label: 'Trabalhar no projeto' },
    { tex: 'workbench', x: 9.8, y: 2.5, body: [0, 0.3, 1.5, 0.4], action: 'missions', label: 'Trabalhar no projeto' },
    { tex: 'desk_pc', x: 4.5, y: 6, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Trabalhar no projeto', glow: true },
    { tex: 'printer3d', x: 12.8, y: 6.5, body: [0, 0.6, 0.75, 0.3] },
    { tex: 'printer3d', x: 0.4, y: 6.5, body: [0, 0.6, 0.75, 0.3] },
    { tex: 'lamp', x: 8.5, y: 0, light: true },
  ],
  revisao: [
    { tex: 'flashboard', x: 5, y: -0.6, action: 'review', label: 'Revisão e flashcards' },
    ...[[1.5, 3.5], [4, 3.5], [9, 3.5], [11.5, 3.5], [1.5, 6.5], [11.5, 6.5]].map(([x, y]) => ({ tex: 'student_desk', x, y, body: [0, 0.2, 0.75, 0.3] as [number, number, number, number], action: 'review', label: 'Fazer revisão' })),
    { tex: 'rug', x: 5, y: 5.5 },
    { tex: 'lamp', x: 0.2, y: 0.2, light: true }, { tex: 'lamp', x: 13.2, y: 0.2, light: true },
  ],
  ia: [
    ...[0.2, 1.1, 12, 12.9].map((x) => ({ tex: 'server', x, y: -0.3, body: [0, 0.5, 0.75, 0.6] as [number, number, number, number] })),
    { tex: 'holo', x: 4, y: 2.5, body: [0.2, 0.7, 0.6, 0.3], action: 'missions', label: 'Atividade de IA', glow: true },
    { tex: 'holo', x: 9, y: 2.5, body: [0.2, 0.7, 0.6, 0.3], action: 'mentor-ex', label: 'Gerar exercício com IA', glow: true },
    { tex: 'desk_pc', x: 1, y: 7, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Atividade de IA', glow: true },
    { tex: 'desk_pc', x: 11, y: 7, body: [0, 0.4, 1, 0.3], action: 'missions', label: 'Atividade de IA', glow: true },
  ],
  conquistas: [
    { tex: 'trophy_case', x: 0.5, y: -0.5, body: [0, 0.5, 1.5, 0.5], action: 'trophies', label: 'Conquistas e medalhas' },
    { tex: 'trophy_case', x: 11, y: -0.5, body: [0, 0.5, 1.5, 0.5], action: 'trophies', label: 'Conquistas e medalhas' },
    { tex: 'skilltree', x: 5.8, y: 1.2, body: [0.3, 0.8, 0.9, 0.4], action: 'skills', label: 'Árvore de habilidades', glow: true },
    { tex: 'pedestal', x: 2, y: 5, body: [0, 0.7, 0.75, 0.4], action: 'rank', label: 'Seu cargo e próximos requisitos' },
    { tex: 'chart_board', x: 10.5, y: 5, action: 'reports', label: 'Relatórios de desempenho' },
    { tex: 'lamp', x: 5, y: 7.5, light: true }, { tex: 'lamp', x: 9, y: 7.5, light: true },
  ],
};

export function buildGrid(): number[][] {
  const g: number[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    const row: number[] = [];
    for (let x = 0; x < MAP_W; x++) {
      const border = x < MARGIN - 1 || y < MARGIN - 1 || x >= MAP_W - MARGIN + 1 || y >= MAP_H - MARGIN + 1;
      const hedge = x === MARGIN - 1 || y === MARGIN - 1 || x === MAP_W - MARGIN || y === MAP_H - MARGIN;
      row.push(border ? T.grass : hedge ? T.hedge : (x + y) % 2 ? T.plaza : T.plaza2);
    }
    g.push(row);
  }
  for (const r of roomRects) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const edge = x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1;
      g[y][x] = edge ? -1 : (x + y) % 2 ? T.floorA(r.index) : T.floorB(r.index);
    }
    for (const d of r.doors) for (let i = 0; i < 2; i++) g[d.y][d.x + i] = T.floorA(r.index);
    // tapete na frente das portas, do lado do corredor
    for (const d of r.doors) for (let i = 0; i < 2; i++) g[d.side === 'bottom' ? d.y + 1 : d.y - 1][d.x + i] = T.mat;
  }
  // paredes; a parede de cima ganha uma "face" de 1 tile (efeito 2.5D)
  for (const r of roomRects) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (g[y][x] === -1) g[y][x] = T.wallTop(r.index);
    for (const f of wallFaces().filter((f) => f.room === r.index)) g[f.y][f.x] = T.wallFace(r.index);
  }
  // emblemas nos cruzamentos dos corredores
  for (const cx of [0, 1]) for (const cy of [0, 1]) {
    const x = MARGIN + ROOM_W * (cx + 1) + GAP * cx + 1, y = MARGIN + ROOM_H * (cy + 1) + GAP * cy + 1;
    g[y][x] = T.emblem; g[y][x + 1] = T.emblem; g[y + 1][x] = T.emblem; g[y + 1][x + 1] = T.emblem;
  }
  return g;
}

/** Faixa "frontal" da parede de cima de cada sala (efeito 2.5D), desenhada uma linha abaixo do topo. */
export function wallFaces(): { x: number; y: number; room: number }[] {
  const out: { x: number; y: number; room: number }[] = [];
  for (const r of roomRects) for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
    if (r.doors.some((d) => d.side === 'top' && (x === d.x || x === d.x + 1))) continue;
    out.push({ x, y: r.y + 1, room: r.index });
  }
  return out;
}

export const roomAt = (tx: number, ty: number) => roomRects.find((r) => tx > r.x && tx < r.x + r.w - 1 && ty > r.y && ty < r.y + r.h - 1);
