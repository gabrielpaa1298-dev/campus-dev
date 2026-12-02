import { describe, it, expect } from 'vitest';
import { missionsForDay, nextOpenDay, skillProgress, rankInfo } from '../src/state/plan';
import { WEEKS, TOTAL_DAYS } from '../src/data/curriculum';
import { CHALLENGES } from '../src/data/challenges';
import { QUESTIONS } from '../src/data/quizzes';
import { SKILLS } from '../src/data/skills';
import { levelFromXp } from '../src/data/progression';
import type { GameState } from '../src/state/types';

const base = (): GameState => ({
  version: 1,
  profile: { name: 'T', onboarded: true, startDate: '2026-12-01', studyStart: '19:00', appearance: { skin: '#000', hair: '#000', hairStyle: 0, shirt: '#000', pants: '#000' }, equipped: {} },
  done: {}, moved: {}, unlockedDay: 0, challenges: {}, courses: {}, quiz: {}, projects: [], agenda: [], notes: [], log: [], studyMinutes: {}, xp: 0, achievements: {},
  pomodoro: { completed: 0, work: 25, brk: 5 }, settings: { sound: false, dayNight: 'auto' }, mentor: [],
});

describe('cronograma', () => {
  it('tem 24 semanas e 120 dias', () => {
    expect(WEEKS).toHaveLength(24);
    expect(TOTAL_DAYS).toBe(120);
  });
  it('todo desafio referenciado existe e toda habilidade referenciada existe', () => {
    for (const w of WEEKS) {
      for (const c of w.challenges) expect(CHALLENGES.find((x) => x.id === c), c).toBeTruthy();
      for (const k of w.skills) expect(SKILLS.find((x) => x.id === k), k).toBeTruthy();
    }
    for (const c of CHALLENGES) expect(SKILLS.find((x) => x.id === c.skill), c.skill).toBeTruthy();
    for (const q of QUESTIONS) { expect(SKILLS.find((x) => x.id === q.skill), q.skill).toBeTruthy(); expect(q.answer).toBeLessThan(q.options.length); }
  });
  it('dia 1 segue a rotina do doc: 70 + 30 + 20 minutos, com horários', () => {
    const ms = missionsForDay(base(), 0).filter((m) => m.mandatory);
    expect(ms.map((m) => m.minutes)).toEqual([70, 30, 20]);
    expect(ms.map((m) => m.time)).toEqual(['19:00', '20:10', '20:40']);
  });
  it('último dia da semana tem revisão e entrega com evidência', () => {
    const ms = missionsForDay(base(), 4);
    expect(ms.some((m) => m.kind === 'revisao')).toBe(true);
    expect(ms.find((m) => m.kind === 'pratica')?.completion).toBe('evidence');
  });
});

describe('reorganização', () => {
  it('adiar move a missão para o dia seguinte sem bloquear o dia atual', () => {
    const s = base();
    const ms = missionsForDay(s, 0);
    for (const m of ms) if (m.kind !== 'ingles') s.done[m.id] = { at: new Date().toISOString(), minutes: m.minutes };
    s.moved['0:ingles'] = 1;
    expect(nextOpenDay(s)).toBe(1);
    expect(missionsForDay(s, 1).some((m) => m.id === '0:ingles' && m.movedIn)).toBe(true);
  });
  it('desafio aprovado conclui a missão de prática automaticamente', () => {
    const s = base();
    const m = missionsForDay(s, 1).find((x) => x.completion === 'challenge')!;
    s.challenges[m.challengeId!] = { passed: true, attempts: 1, code: '', passedAt: new Date().toISOString() };
    expect(missionsForDay(s, 1).find((x) => x.id === m.id)!.done).toBe(true);
  });
});

describe('progressão', () => {
  it('habilidade sobe com evidências, não com tempo', () => {
    const s = base();
    expect(skillProgress(s).logica).toBe(0);
    s.challenges.parOuImpar = { passed: true, attempts: 1, code: '' };
    s.challenges.fizzBuzz = { passed: true, attempts: 1, code: '' };
    s.challenges.maiorDoArray = { passed: true, attempts: 1, code: '' };
    expect(skillProgress(s).logica).toBeGreaterThan(0);
  });
  it('cargo começa em Iniciante e exige competências', () => {
    const s = base(); s.xp = 99999;
    expect(rankInfo(s).rank.title).toBe('Iniciante');
  });
  it('curva de nível', () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
  });
});

import { COURSES } from '../src/data/courses';
describe('trilha de cursos', () => {
  it('cursos têm habilidades válidas, ids únicos e semanas entre 1 e 48', () => {
    expect(new Set(COURSES.map((c) => c.id)).size).toBe(COURSES.length);
    for (const c of COURSES) {
      for (const k of c.skills) expect(SKILLS.find((x) => x.id === k), `${c.id}:${k}`).toBeTruthy();
      expect(c.url.startsWith('https://')).toBe(true);
      for (const m of c.modules) { expect(m.week).toBeGreaterThanOrEqual(1); expect(m.week).toBeLessThanOrEqual(48); }
    }
  });
  it('cobre os três níveis, do iniciante ao avançado', () => {
    expect([1, 2, 3].every((l) => COURSES.some((c) => c.level === l))).toBe(true);
  });
});

import { queue, nextStep } from '../src/state/guide';
describe('próximo passo', () => {
  it('começa pela preparação do CS50 e depois a aula da semana 0', () => {
    const q = queue();
    const s0 = {} as any;
    const s = { courses: {} } as any; void s0;
    const first = nextStep(s, 1).step!;
    expect(first.courseId).toBe('cs50x');
    expect(first.moduleId).toBe('__setup');
    const cs = q.filter((g) => g.courseId === 'cs50x' && g.moduleId === 's0').map((g) => g.title);
    expect(cs[0]).toContain('Assistir à aula da Semana 0');
    expect(cs).toContain('Resolver o exercício: Starting from Scratch');
  });
});
