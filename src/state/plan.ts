import { WEEKS, TOTAL_DAYS, DAYS_PER_WEEK, MONTHS } from '../data/curriculum';
import { CHALLENGES } from '../data/challenges';
import { QUESTIONS } from '../data/quizzes';
import { SKILLS } from '../data/skills';
import { RANKS, levelFromXp } from '../data/progression';
import { COURSES } from '../data/courses';
import type { GameState, Mission } from './types';

export const todayISO = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const parse = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const isWeekday = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;

export const weekOf = (day: number) => WEEKS[Math.min(Math.floor(day / DAYS_PER_WEEK), WEEKS.length - 1)];

/** Missões-base de um dia do plano (antes de adiamentos). */
function baseMissions(day: number): Omit<Mission, 'done' | 'time'>[] {
  const w = weekOf(day);
  const dw = day % DAYS_PER_WEEK;
  const out: Omit<Mission, 'done' | 'time'>[] = [];
  out.push({ id: `${day}:curso`, day, kind: 'curso', title: w.lessons[dw], detail: w.title, room: w.room, minutes: 70, mandatory: true, completion: 'checklist', weekN: w.n });

  // prática: desafios de código nos dias 2 e 4 (e no 1º se houver um 3º desafio); senão, projeto
  const slot = dw === 1 ? 0 : dw === 3 ? 1 : dw === 0 ? 2 : -1;
  const ch = slot >= 0 ? w.challenges[slot] : undefined;
  if (ch) {
    const c = CHALLENGES.find((x) => x.id === ch)!;
    out.push({ id: `${day}:pratica`, day, kind: 'pratica', title: `Desafio: ${c.title}`, detail: c.statement, room: 'programacao', minutes: 30, mandatory: true, completion: 'challenge', challengeId: ch, weekN: w.n });
  } else if (dw === DAYS_PER_WEEK - 1) {
    out.push({ id: `${day}:pratica`, day, kind: 'pratica', title: `Entrega da semana: ${w.project}`, detail: 'Registre o link do repositório ou do deploy como evidência.', room: 'projetos', minutes: 30, mandatory: true, completion: 'evidence', weekN: w.n });
  } else {
    out.push({ id: `${day}:pratica`, day, kind: 'pratica', title: `Portfólio: ${w.project}`, detail: 'Avance 30 minutos na entrega da semana e faça pelo menos um commit.', room: 'projetos', minutes: 30, mandatory: true, completion: 'checklist', weekN: w.n });
  }
  out.push({ id: `${day}:ingles`, day, kind: 'ingles', title: `Inglês técnico: ${w.english}`, detail: 'Leia em inglês e anote 10 termos novos na Biblioteca.', room: 'biblioteca', minutes: 20, mandatory: true, completion: 'checklist', weekN: w.n });
  if (dw === DAYS_PER_WEEK - 1) {
    out.push({ id: `${day}:revisao`, day, kind: 'revisao', title: `Revisão da semana ${w.n}`, detail: 'Responda 5 questões. As que você errar voltam antes.', room: 'revisao', minutes: 15, mandatory: true, completion: 'quiz', weekN: w.n });
  }
  if (dw === 2) {
    out.push({ id: `${day}:ia`, day, kind: 'ia', title: `IA aplicada: ${w.ai}`, detail: 'Atividade complementar no Laboratório de IA.', room: 'ia', minutes: 20, mandatory: false, completion: 'checklist', weekN: w.n });
  }
  return out;
}

export function missionsForDay(s: GameState, day: number): Mission[] {
  const list: Omit<Mission, 'done' | 'time'>[] = [];
  for (const m of baseMissions(day)) if (s.moved[m.id] === undefined) list.push(m);
  // missões adiadas para este dia
  for (const [id, to] of Object.entries(s.moved)) {
    if (to !== day) continue;
    const from = Number(id.split(':')[0]);
    const m = baseMissions(from).find((x) => x.id === id);
    if (m) list.push({ ...m, movedIn: true });
  }
  const order = { curso: 0, pratica: 1, ingles: 2, revisao: 3, ia: 4, agenda: 5 } as const;
  list.sort((a, b) => order[a.kind] - order[b.kind] || a.day - b.day);
  let [h, mi] = s.profile.studyStart.split(':').map(Number);
  let t = h * 60 + mi;
  return list.map((m) => {
    const time = `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    t += m.minutes;
    return { ...m, time, done: isDone(s, m) };
  });
}

export function isDone(s: GameState, m: Pick<Mission, 'id' | 'completion' | 'challengeId'>) {
  if (m.completion === 'challenge' && m.challengeId && s.challenges[m.challengeId]?.passed) return true;
  return !!s.done[m.id];
}

const dayComplete = (s: GameState, d: number) => missionsForDay(s, d).filter((m) => m.mandatory).every((m) => m.done);
const dayCompletedOn = (s: GameState, d: number) => {
  const ms = missionsForDay(s, d).filter((m) => m.mandatory);
  return ms.map((m) => s.done[m.id]?.at ?? (m.challengeId ? s.challenges[m.challengeId]?.passedAt : undefined) ?? '').sort().pop()?.slice(0, 10) ?? '';
};

/** Primeiro dia do plano com missão obrigatória pendente. */
export function nextOpenDay(s: GameState) {
  let d = 0;
  while (d < TOTAL_DAYS && dayComplete(s, d)) d++;
  return d;
}

/**
 * Dia exibido hoje: se o dia anterior foi concluído HOJE, mostramos ele concluído
 * (descanso merecido) — a menos que o aluno tenha clicado em "adiantar".
 */
export function currentDay(s: GameState) {
  const open = nextOpenDay(s);
  if (open > 0 && open > s.unlockedDay && dayCompletedOn(s, open - 1) === todayISO()) return { day: open - 1, finishedToday: true };
  return { day: Math.min(open, TOTAL_DAYS - 1), finishedToday: open >= TOTAL_DAYS };
}

export function schedule(s: GameState) {
  const start = parse(s.profile.startDate);
  const today = parse(todayISO());
  let expected = 0;
  for (const d = new Date(start); d < today; d.setDate(d.getDate() + 1)) if (isWeekday(d)) expected++;
  const open = nextOpenDay(s);
  const remaining = TOTAL_DAYS - open;
  const end = new Date(today);
  let left = remaining;
  while (left > 0) { end.setDate(end.getDate() + 1); if (isWeekday(end)) left--; }
  return { expected: Math.min(expected, TOTAL_DAYS), open, diff: open - Math.min(expected, TOTAL_DAYS), projectedEnd: todayISO(end) };
}

/** Progresso de cada habilidade (0–100) baseado em evidências. */
export function skillProgress(s: GameState): Record<string, number> {
  const res: Record<string, number> = {};
  for (const sk of SKILLS) {
    const parts: [number, number][] = []; // [valor, peso]
    const lessonDays: number[] = [];
    WEEKS.forEach((w, wi) => { if (w.skills.includes(sk.id)) for (let i = 0; i < DAYS_PER_WEEK; i++) lessonDays.push(wi * DAYS_PER_WEEK + i); });
    if (lessonDays.length) parts.push([lessonDays.filter((d) => s.done[`${d}:curso`]).length / lessonDays.length, 0.4]);
    if (sk.id === 'ingles') {
      const n = Object.keys(s.done).filter((k) => k.endsWith(':ingles')).length;
      parts.push([n / TOTAL_DAYS, 1]);
    }
    const chs = CHALLENGES.filter((c) => c.skill === sk.id);
    if (chs.length) parts.push([chs.filter((c) => s.challenges[c.id]?.passed).length / chs.length, 0.35]);
    const qs = QUESTIONS.filter((q) => q.skill === sk.id);
    if (qs.length) parts.push([qs.filter((q) => (s.quiz[q.id]?.box ?? 0) >= 1).length / qs.length, 0.25]);
    const mods = COURSES.filter((c) => c.track !== 'pago' && c.skills.includes(sk.id)).flatMap((c) => c.modules.map((m) => !!s.courses?.[c.id]?.modules[m.id]));
    if (mods.length) parts.push([mods.filter(Boolean).length / mods.length, 0.3]);
    if (sk.id === 'portfolio' || sk.id === 'carreira') parts.push([Math.min(s.projects.length / 3, 1), 0.4]);
    if (sk.id === 'ia_api' || sk.id === 'agentes') {
      const n = Object.keys(s.done).filter((k) => k.endsWith(':ia')).length;
      parts.push([Math.min(n / (sk.id === 'ia_api' ? 12 : 24), 1), 0.6]);
    }
    const wsum = parts.reduce((a, p) => a + p[1], 0) || 1;
    res[sk.id] = Math.round((parts.reduce((a, p) => a + p[0] * p[1], 0) / wsum) * 100);
  }
  return res;
}

export function rankInfo(s: GameState) {
  const sp = skillProgress(s);
  const passed = Object.values(s.challenges).filter((c) => c.passed).length;
  const meets = (i: number) => {
    const r = RANKS[i].req;
    return r.skills.every((k) => (sp[k.id] ?? 0) >= k.min) && passed >= r.challenges && s.projects.length >= r.projects && certCount(s) >= (r.certs ?? 0);
  };
  let idx = 0;
  while (idx + 1 < RANKS.length && meets(idx + 1)) idx++;
  const next = RANKS[idx + 1];
  const nextReqs = next ? [
    ...next.req.skills.map((k) => ({ label: `${SKILLS.find((x) => x.id === k.id)?.name} ${k.min}%`, ok: (sp[k.id] ?? 0) >= k.min, cur: `${sp[k.id] ?? 0}%` })),
    { label: `${next.req.challenges} desafios aprovados`, ok: passed >= next.req.challenges, cur: String(passed) },
    { label: `${next.req.projects} projetos entregues`, ok: s.projects.length >= next.req.projects, cur: String(s.projects.length) },
    ...(next.req.certs ? [{ label: `${next.req.certs} certificados de curso`, ok: certCount(s) >= next.req.certs, cur: String(certCount(s)) }] : []),
  ] : [];
  return { rank: RANKS[idx], next, nextReqs, skills: sp, passed, ...levelFromXp(s.xp) };
}

export const certCount = (s: GameState) => Object.values(s.courses ?? {}).filter((c) => c.cert).length;

export function streak(s: GameState) {
  const days = new Set(Object.values(s.done).map((d) => d.at.slice(0, 10)));
  Object.values(s.challenges).forEach((c) => c.passedAt && days.add(c.passedAt.slice(0, 10)));
  const d = parse(todayISO());
  if (!days.has(todayISO(d))) d.setDate(d.getDate() - 1); // hoje ainda pode estudar
  let n = 0;
  while (days.has(todayISO(d))) {
    n++; d.setDate(d.getDate() - 1);
    // fins de semana não quebram a sequência
    while (!isWeekday(d) && !days.has(todayISO(d))) d.setDate(d.getDate() - 1);
  }
  return n;
}

export const monthOf = (day: number) => MONTHS[weekOf(day).month - 1];

/** Seleção espaçada (Leitner) de questões até o mês atual. */
export function pickQuestions(s: GameState, month: number, n = 5) {
  const pool = QUESTIONS.filter((q) => q.month <= month);
  const score = (id: string) => { const q = s.quiz[id]; return q ? q.box * 10 + (q.last ? 1 : 0) : -1; };
  return [...pool].sort((a, b) => score(a.id) - score(b.id) || (a.month === month ? -1 : 1)).slice(0, n);
}

export function weekStats(s: GameState) {
  const out: { date: string; minutes: number }[] = [];
  const d = parse(todayISO());
  d.setDate(d.getDate() - 13);
  for (let i = 0; i < 14; i++) { const k = todayISO(d); out.push({ date: k, minutes: s.studyMinutes[k] ?? 0 }); d.setDate(d.getDate() + 1); }
  return out;
}
