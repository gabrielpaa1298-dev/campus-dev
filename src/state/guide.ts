import { COURSES, type Course, type CourseModule, type Task } from '../data/courses';
import type { GameState } from './types';

/**
 * "Próximo passo": transforma a trilha de cursos numa fila única e linear.
 * Uma tarefa por vez — assistir aula, ler notas, resolver exercício X, conferir nota...
 */
export interface GuideStep {
  key: string;
  courseId: string;
  courseName: string;
  moduleId: string; // '__setup' para a preparação
  moduleTitle: string;
  idx: number;
  total: number;
  title: string;
  url?: string;
  how?: string;
  week: number;
}

export function tasksOf(c: Course, m: CourseModule): Task[] {
  if (m.tasks) return m.tasks;
  return (c.steps ?? []).map((t, i, arr) => ({ t, url: m.url ?? c.url, how: i === arr.length - 1 ? `Entrega que comprova: ${m.deliverable}.` : undefined }));
}

let cache: GuideStep[] | null = null;
export function queue(): GuideStep[] {
  if (cache) return cache;
  const items: (GuideStep & { order: number })[] = [];
  COURSES.forEach((c, ci) => {
    if (c.track === 'pago' || c.track === 'extra') return;
    const first = Math.min(...c.modules.map((m) => m.week));
    (c.setup ?? []).forEach((st, i, arr) => items.push({
      key: `${c.id}:__setup:${i}`, courseId: c.id, courseName: c.name, moduleId: '__setup', moduleTitle: 'Preparação (uma vez só)',
      idx: i, total: arr.length, title: st.title, url: st.url, week: first, order: ci * 1000 + i,
    }));
    c.modules.forEach((m, mi) => {
      const ts = tasksOf(c, m);
      ts.forEach((t, i) => items.push({
        key: `${c.id}:${m.id}:${i}`, courseId: c.id, courseName: c.name, moduleId: m.id, moduleTitle: m.title,
        idx: i, total: ts.length, title: t.t, url: t.url, how: t.how, week: m.week, order: ci * 1000 + 100 + mi * 20 + i,
      }));
    });
  });
  items.sort((a, b) => a.week - b.week || a.order - b.order);
  cache = items;
  return items;
}

export function stepDone(s: GameState, g: GuideStep) {
  const p = s.courses?.[g.courseId];
  if (!p) return false;
  if (g.moduleId === '__setup') return !!p.setup?.[g.idx];
  return !!p.modules[g.moduleId] || !!p.steps?.[g.moduleId]?.includes(g.idx);
}

/** a próxima tarefa: a primeira pendente até a semana atual; se tudo estiver em dia, a primeira adiante */
export function nextStep(s: GameState, curWeek: number): { step: GuideStep | null; ahead: boolean } {
  const q = queue();
  const due = q.find((g) => g.week <= curWeek && !stepDone(s, g));
  if (due) return { step: due, ahead: false };
  return { step: q.find((g) => !stepDone(s, g)) ?? null, ahead: true };
}

export function upcoming(s: GameState, after: GuideStep, n = 3) {
  const q = queue();
  const i = q.findIndex((g) => g.key === after.key);
  return q.slice(i + 1).filter((g) => !stepDone(s, g)).slice(0, n);
}

export function lastDone(s: GameState): GuideStep | null {
  const q = queue();
  let best: { g: GuideStep; at: string } | null = null;
  for (const g of q) {
    const p = s.courses?.[g.courseId];
    const at = g.moduleId === '__setup' ? p?.setup?.[g.idx] : p?.stepAt?.[`${g.moduleId}:${g.idx}`];
    if (at && (!best || at > best.at)) best = { g, at };
  }
  return best?.g ?? null;
}
