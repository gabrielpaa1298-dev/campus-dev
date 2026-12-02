import { useSyncExternalStore } from 'react';
import type { GameState, Mission, AgendaItem } from './types';
import { pickAdapters, type StorageAdapter } from './persistence';
import { todayISO, currentDay, nextOpenDay, rankInfo, streak } from './plan';
import { ACHIEVEMENTS, XP, COSMETICS } from '../data/progression';
import { CHALLENGES, challengeById } from '../data/challenges';
import { TOTAL_DAYS, DAYS_PER_WEEK, WEEKS } from '../data/curriculum';
import { courseById } from '../data/courses';
import { bus } from '../lib/bus';

export const defaultState = (): GameState => ({
  version: 1,
  profile: {
    name: 'Gabriel', onboarded: false, startDate: todayISO(), studyStart: '19:00',
    appearance: { skin: '#e0a979', hair: '#2b1d14', hairStyle: 0, shirt: '#4f7cff', pants: '#2b2f3a' },
    equipped: {},
  },
  done: {}, moved: {}, unlockedDay: 0, challenges: {}, courses: {}, quiz: {}, projects: [], agenda: [], notes: [], log: [],
  studyMinutes: {}, xp: 0, achievements: {}, pomodoro: { completed: 0, work: 25, brk: 5 },
  settings: { sound: false, dayNight: 'auto' }, mentor: [],
});

let state: GameState = defaultState();
let ready = false;
let adapters: StorageAdapter[] = [];
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

const emit = () => listeners.forEach((l) => l());
export const getState = () => state;
export const storageName = () => adapters[0]?.name ?? '—';
export const isReady = () => ready;

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { state.savedAt = new Date().toISOString(); adapters.forEach((a) => a.save(state)); }, 600);
}

export function update(fn: (d: GameState) => void, opts: { silent?: boolean } = {}) {
  const draft = structuredClone(state);
  const before = rankInfo(state).rank.n;
  fn(draft);
  state = draft;
  if (!opts.silent) checkAchievements(before);
  emit();
  persist();
}

export async function init() {
  adapters = await pickAdapters();
  const loaded = await Promise.all(adapters.map((a) => a.load().catch(() => null)));
  const best = loaded.filter(Boolean).sort((a, b) => (b!.savedAt ?? '').localeCompare(a!.savedAt ?? ''))[0];
  if (best) state = { ...defaultState(), ...best, profile: { ...defaultState().profile, ...best.profile } };
  // migração: passos antigos do CS50 (modelo genérico de 6 passos) → passos exatos (aula, notas, exercícios, nota)
  const cs = state.courses?.cs50x;
  if (cs?.steps && !cs.stepAt) {
    const mods = courseById('cs50x')!.modules;
    for (const [mid, old] of Object.entries(cs.steps)) {
      const total = mods.find((m) => m.id === mid)?.tasks?.length ?? 0;
      const mapped: number[] = [];
      if (old.includes(1)) mapped.push(0);
      if (old.includes(2)) mapped.push(1);
      if (old.includes(5) && total) mapped.push(total - 1);
      cs.steps[mid] = mapped;
    }
    cs.stepAt = {};
  }
  ready = true;
  emit();
}

export function useGame<T>(sel: (s: GameState) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state));
}
export const useReady = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => ready);

// ---------------------------------------------------------------- ações

const now = () => new Date().toISOString();
function grant(d: GameState, xp: number, text: string) {
  d.xp += xp;
  d.log.unshift({ at: now(), text, xp });
  d.log = d.log.slice(0, 300);
  if (xp > 0) bus.emit('toast', { kind: 'xp', text: `+${xp} XP · ${text}` });
}
function addMinutes(d: GameState, minutes: number) {
  const k = todayISO();
  d.studyMinutes[k] = (d.studyMinutes[k] ?? 0) + minutes;
}

export function completeMission(m: Mission, evidence?: string) {
  update((d) => {
    if (d.done[m.id]) return;
    d.done[m.id] = { at: now(), minutes: m.minutes, evidence };
    addMinutes(d, m.minutes);
    const xp = m.kind === 'curso' ? XP.licao : m.kind === 'ingles' ? XP.ingles : m.completion === 'evidence' ? XP.projetoEtapa * 2 : XP.projetoEtapa;
    grant(d, xp, m.title);
  });
}

export function uncompleteMission(m: Mission) {
  update((d) => { delete d.done[m.id]; }, { silent: true });
}

/** Adia a missão para o próximo dia do plano, sem bagunçar o resto. */
export function deferMission(m: Mission, fromDay: number) {
  update((d) => {
    d.moved[m.id] = Math.min(fromDay + 1, TOTAL_DAYS - 1);
    d.log.unshift({ at: now(), text: `Adiada para amanhã: ${m.title}`, xp: 0 });
  }, { silent: true });
  bus.emit('toast', { kind: 'info', text: 'Missão movida para o próximo dia do plano.' });
}

export function advanceDay() {
  update((d) => { d.unlockedDay = nextOpenDay(d); }, { silent: true });
}

export function saveDraft(id: string, code: string) {
  update((d) => {
    const c = (d.challenges[id] ??= { passed: false, attempts: 0, code });
    c.code = code;
  }, { silent: true });
}

export function submitChallenge(id: string, code: string, passed: boolean, minutes: number) {
  update((d) => {
    const c = (d.challenges[id] ??= { passed: false, attempts: 0, code });
    c.code = code; c.attempts++;
    if (passed && !c.passed) {
      c.passed = true; c.passedAt = now();
      addMinutes(d, minutes);
      const ch = challengeById(id)!;
      grant(d, XP.desafio[ch.difficulty], `Desafio aprovado: ${ch.title}`);
    }
  });
}

export function answerQuestion(qid: string, correct: boolean) {
  update((d) => {
    const q = (d.quiz[qid] ??= { right: 0, wrong: 0, box: 0, last: '' });
    if (correct) { q.right++; q.box = Math.min(q.box + 1, 4); } else { q.wrong++; q.box = 0; }
    q.last = now();
    if (correct) grant(d, XP.questao, 'Questão correta');
  });
}

export function finishQuiz(missionId: string | null, right: number, total: number) {
  update((d) => {
    if (missionId && !d.done[missionId]) d.done[missionId] = { at: now(), minutes: 15, evidence: `${right}/${total}` };
    addMinutes(d, 15);
    if (right === total && total >= 5) d.achievements['quiz-perfeito'] ??= now();
    d.log.unshift({ at: now(), text: `Revisão: ${right}/${total} acertos`, xp: 0 });
  });
}

export function toggleCourseModule(courseId: string, moduleId: string) {
  update((d) => {
    const c = (d.courses[courseId] ??= { modules: {} });
    const m = courseById(courseId)?.modules.find((x) => x.id === moduleId);
    if (c.modules[moduleId]) {
      delete c.modules[moduleId];
      d.xp = Math.max(0, d.xp - XP.moduloCurso);
      d.log.unshift({ at: now(), text: `Módulo desmarcado: ${m?.title ?? moduleId}`, xp: -XP.moduloCurso });
    } else {
      c.modules[moduleId] = now();
      grant(d, XP.moduloCurso, `${courseById(courseId)?.name}: ${m?.title ?? moduleId}`);
    }
  });
}

export function toggleCourseSetup(courseId: string, idx: number) {
  update((d) => {
    const c = (d.courses[courseId] ??= { modules: {} });
    c.setup ??= {};
    if (c.setup[idx]) delete c.setup[idx]; else c.setup[idx] = now();
  }, { silent: true });
}

export function toggleModuleStep(courseId: string, moduleId: string, idx: number) {
  update((d) => {
    const c = (d.courses[courseId] ??= { modules: {} });
    c.steps ??= {};
    const cur = new Set(c.steps[moduleId] ?? []);
    if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
    c.steps[moduleId] = [...cur].sort();
  }, { silent: true });
}

/** marca uma tarefa do "Próximo passo"; ao completar todas do módulo, conclui o módulo (+XP) */
export function completeGuideStep(courseId: string, moduleId: string, idx: number, total: number) {
  update((d) => {
    const c = (d.courses[courseId] ??= { modules: {} });
    if (moduleId === '__setup') { (c.setup ??= {})[idx] = now(); return; }
    c.steps ??= {}; c.stepAt ??= {};
    const cur = new Set(c.steps[moduleId] ?? []);
    cur.add(idx);
    c.steps[moduleId] = [...cur].sort((a, b) => a - b);
    c.stepAt[`${moduleId}:${idx}`] = now();
    if (cur.size >= total && !c.modules[moduleId]) {
      c.modules[moduleId] = now();
      const course = courseById(courseId);
      grant(d, XP.moduloCurso, `${course?.name}: ${course?.modules.find((m) => m.id === moduleId)?.title ?? moduleId}`);
    }
  });
}

export function undoGuideStep(courseId: string, moduleId: string, idx: number) {
  update((d) => {
    const c = d.courses[courseId];
    if (!c) return;
    if (moduleId === '__setup') { if (c.setup) delete c.setup[idx]; return; }
    c.steps = { ...(c.steps ?? {}), [moduleId]: (c.steps?.[moduleId] ?? []).filter((i) => i !== idx) };
    if (c.stepAt) delete c.stepAt[`${moduleId}:${idx}`];
    if (c.modules[moduleId]) { delete c.modules[moduleId]; d.xp = Math.max(0, d.xp - XP.moduloCurso); }
  }, { silent: true });
}

export function registerCertificate(courseId: string, url: string) {
  update((d) => {
    const c = (d.courses[courseId] ??= { modules: {} });
    const first = !c.cert;
    c.cert = url; c.certAt = now();
    if (first) grant(d, XP.certificado, `Certificado: ${courseById(courseId)?.name}`);
  });
}

export function removeCertificate(courseId: string) {
  update((d) => {
    const c = d.courses[courseId];
    if (!c?.cert) return;
    delete c.cert; delete c.certAt;
    d.xp = Math.max(0, d.xp - XP.certificado);
    d.log.unshift({ at: now(), text: `Certificado removido: ${courseById(courseId)?.name}`, xp: -XP.certificado });
  }, { silent: true });
}

export function addProject(title: string, url: string) {
  update((d) => {
    d.projects.push({ id: crypto.randomUUID(), title, url, at: now() });
    grant(d, XP.projetoEntregue, `Projeto entregue: ${title}`);
  });
}
export function removeProject(id: string) {
  update((d) => {
    const p = d.projects.find((x) => x.id === id);
    d.projects = d.projects.filter((x) => x.id !== id);
    if (p) { d.xp = Math.max(0, d.xp - XP.projetoEntregue); d.log.unshift({ at: now(), text: `Projeto removido: ${p.title}`, xp: -XP.projetoEntregue }); }
  }, { silent: true });
}

export function addAgenda(item: Omit<AgendaItem, 'id' | 'done'>) {
  update((d) => { d.agenda.push({ ...item, id: crypto.randomUUID(), done: false }); d.agenda.sort((a, b) => a.date.localeCompare(b.date)); }, { silent: true });
}
export function toggleAgenda(id: string) {
  update((d) => { const a = d.agenda.find((x) => x.id === id); if (a) { a.done = !a.done; if (a.done) grant(d, 10, `Faculdade: ${a.title}`); } });
}
export function removeAgenda(id: string) { update((d) => { d.agenda = d.agenda.filter((x) => x.id !== id); }, { silent: true }); }

export function saveNote(id: string | null, title: string, body: string) {
  update((d) => {
    const n = id ? d.notes.find((x) => x.id === id) : undefined;
    if (n) { n.title = title; n.body = body; n.at = now(); }
    else d.notes.unshift({ id: crypto.randomUUID(), title, body, at: now() });
  });
}
export function removeNote(id: string) { update((d) => { d.notes = d.notes.filter((x) => x.id !== id); }, { silent: true }); }

export function pomodoroDone(minutes: number) {
  update((d) => { d.pomodoro.completed++; addMinutes(d, minutes); grant(d, XP.pomodoro, `Pomodoro de ${minutes} min`); });
}

export function setProfile(p: Partial<GameState['profile']>) { update((d) => { d.profile = { ...d.profile, ...p }; }, { silent: true }); }
export function setSettings(p: Partial<GameState['settings']>) { update((d) => { d.settings = { ...d.settings, ...p }; }, { silent: true }); }
export function setPomodoroConfig(work: number, brk: number) { update((d) => { d.pomodoro.work = work; d.pomodoro.brk = brk; }, { silent: true }); }
export function savePos(x: number, y: number) {
  state = { ...state, pos: { x: Math.round(x), y: Math.round(y) } };
  persist();
}
export function setMentor(history: GameState['mentor']) {
  update((d) => { d.mentor = history.slice(-30); d.achievements['mentor'] ??= now(); });
}

export function resetAll() {
  update((d) => { Object.assign(d, defaultState(), { profile: { ...defaultState().profile, onboarded: true, name: d.profile.name, appearance: d.profile.appearance } }); }, { silent: true });
}

export function cosmeticUnlocked(s: GameState, unlock: string) {
  const [k, v] = unlock.split(':');
  return k === 'rank' ? rankInfo(s).rank.n >= Number(v) : !!s.achievements[v];
}

// ---------------------------------------------------------------- conquistas

function checkAchievements(rankBefore: number) {
  const d = state;
  const has = (id: string) => !!d.achievements[id];
  const give = (id: string) => {
    if (has(id)) return;
    d.achievements[id] = now();
    const a = ACHIEVEMENTS.find((x) => x.id === id)!;
    d.xp += 25;
    d.log.unshift({ at: now(), text: `Conquista: ${a.title}`, xp: 25 });
    bus.emit('toast', { kind: 'achievement', text: `🏆 ${a.title} — ${a.desc}` });
  };
  const doneCount = Object.keys(d.done).length + Object.values(d.challenges).filter((c) => c.passed).length;
  if (doneCount > 0) give('primeiro-passo');
  if (Object.values(d.challenges).some((c) => c.passed)) give('primeiro-verde');
  const open = nextOpenDay(d);
  if (open > 0) give('dia-completo');
  if (open >= DAYS_PER_WEEK) give('semana-1');
  const monthEnd = (m: number) => WEEKS.filter((w) => w.month <= m).length * DAYS_PER_WEEK;
  if (open >= monthEnd(1)) give('mes-1');
  if (open >= monthEnd(3)) give('mes-3');
  if (open >= TOTAL_DAYS) give('mes-6');
  const st = streak(d);
  if (st >= 3) give('streak-3');
  if (st >= 7) give('streak-7');
  if (st >= 30) give('streak-30');
  const passed = Object.values(d.challenges).filter((c) => c.passed).length;
  if (passed >= 10) give('desafios-10');
  if (passed >= CHALLENGES.length) give('desafios-todos');
  if (d.pomodoro.completed >= 10) give('pomodoro-10');
  if (d.projects.length >= 1) give('projeto-1');
  if (d.projects.length >= 3) give('projeto-3');
  if (d.notes.length >= 5) give('notas-5');
  const certs = Object.entries(d.courses ?? {}).filter(([, c]) => c.cert);
  if (certs.length >= 1) give('certificado-1');
  if (certs.length >= 5) give('certificados-5');
  if (certs.filter(([id]) => courseById(id)?.provider === 'Anthropic Academy').length >= 3) give('anthropic-3');
  const r = rankInfo(d).rank;
  if (r.n > rankBefore) {
    bus.emit('toast', { kind: 'rank', text: `Promoção! Agora você é ${r.title}${r.unlock ? ` · desbloqueou: ${r.unlock}` : ''}` });
    bus.emit('rankup', r.n);
  }
}

export const allCosmetics = COSMETICS;
export { currentDay };
