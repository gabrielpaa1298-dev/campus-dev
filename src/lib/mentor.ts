import { getState } from '../state/store';
import { currentDay, missionsForDay, rankInfo, schedule, streak, weekOf } from '../state/plan';
import { CHALLENGES } from '../data/challenges';
import { QUESTIONS } from '../data/quizzes';
import { SKILLS } from '../data/skills';
import { COURSES } from '../data/courses';
import type { ChatMsg } from '../state/types';
import { supabase, getSession } from './supabase';

type Sample = ((input: unknown, opts?: Record<string, unknown>) => Promise<{ text: string }>) & { json?: (input: unknown, opts?: Record<string, unknown>) => Promise<any> };

let samplePromise: Promise<Sample | null> | null = null;

/**
 * Fonte da IA:
 * 1. Publicado como artifact no Claude → capacidade `sample` (sem chave).
 * 2. Site próprio → rota /api/mentor (chave no servidor, só para quem está logado).
 */
export function getSample(): Promise<Sample | null> {
  const c = (window as unknown as { claude?: { use(n: string): Promise<any> } }).claude;
  if (c?.use) {
    samplePromise ??= Promise.race([c.use('sample'), new Promise<null>((r) => setTimeout(() => r(null), 8000))]).catch(() => null);
    return samplePromise;
  }
  if (supabase) return Promise.resolve(backendSample);
  return Promise.resolve(null);
}

async function callBackend(mode: 'chat' | 'json', input: unknown) {
  const session = await getSession();
  if (!session) throw Object.assign(new Error('login'), { code: 'login' });
  const msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : (input as ChatMsg[]);
  // o primeiro par (contexto + "Entendido.") vira o system prompt do servidor
  let system = '';
  let messages = msgs;
  if (msgs.length >= 2 && msgs[1].role === 'assistant' && msgs[1].content === 'Entendido.') { system = msgs[0].content; messages = msgs.slice(2); }
  const r = await fetch('/api/mentor', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ mode, system, messages }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error ?? 'erro'), { code: r.status === 429 ? 'rate_limited' : r.status === 401 ? 'login' : 'unavailable' });
  return data as { text: string; json?: unknown; proposals?: Proposal[] };
}

const backendSample: Sample = Object.assign(
  async (input: unknown, opts: Record<string, any> = {}) => {
    const res = await callBackend('chat', input);
    for (const p of res.proposals ?? []) await opts.tools?.find((t: any) => t.name === 'propor_adiamento')?.execute(p);
    opts.onText?.({ text: res.text, delta: res.text });
    return { text: res.text };
  },
  { json: async (input: unknown) => (await callBackend('json', input)).json },
);

export function studentContext() {
  const s = getState();
  const { day } = currentDay(s);
  const w = weekOf(day);
  const ri = rankInfo(s);
  const sch = schedule(s);
  const missions = missionsForDay(s, day);
  const weak = SKILLS.filter((k) => (ri.skills[k.id] ?? 0) < 40 && w.skills.includes(k.id)).map((k) => k.name);
  const wrongQs = QUESTIONS.filter((q) => (s.quiz[q.id]?.wrong ?? 0) > 0 && (s.quiz[q.id]?.box ?? 0) === 0).map((q) => q.q).slice(0, 5);
  const failing = CHALLENGES.filter((c) => s.challenges[c.id] && !s.challenges[c.id].passed).map((c) => `${c.title} (${s.challenges[c.id].attempts} tentativas)`);
  return [
    `Aluno: ${s.profile.name}. Objetivo: primeira vaga como dev Full Stack JS/TS em 6 meses, 2h/dia (1h10 curso, 30 min prática/portfólio, 20 min inglês).`,
    `Dia ${day + 1} de 120 do plano · semana ${w.n} (${w.title}) · ${sch.diff >= 0 ? `${sch.diff} dias adiantado` : `${-sch.diff} dias atrasado`} · término previsto ${sch.projectedEnd}.`,
    `Cargo: ${ri.rank.title} · nível ${ri.level} · ${s.xp} XP · sequência ${streak(s)} dias · ${ri.passed} desafios aprovados · ${s.projects.length} projetos entregues.`,
    `Objetivos da semana: ${w.objectives.join('; ')}.`,
    `Missões de hoje: ${missions.map((m) => `[${m.done ? 'x' : ' '}] ${m.id} — ${m.title}`).join(' | ')}.`,
    `Habilidades (%): ${SKILLS.map((k) => `${k.name} ${ri.skills[k.id]}`).join(', ')}.`,
    weak.length ? `Pontos fracos desta semana: ${weak.join(', ')}.` : '',
    wrongQs.length ? `Questões que errou recentemente: ${wrongQs.join(' / ')}.` : '',
    failing.length ? `Desafios ainda não aprovados: ${failing.join(', ')}.` : '',
    `Cursos: ${COURSES.filter((c) => c.track !== 'pago').map((c) => { const p = s.courses?.[c.id]; const n = p ? Object.keys(p.modules).length : 0; return `${c.name} ${n}/${c.modules.length}${p?.cert ? ' (certificado)' : ''}`; }).join('; ')}.`,
  ].filter(Boolean).join('\n');
}

export const MENTOR_RULES = `Você é Ada, mentora de programação dentro do Campus Dev, uma universidade virtual em pixel art.
Regras:
- Responda em português do Brasil, de forma curta e direta (até ~150 palavras, salvo se pedirem mais).
- Priorize o aprendizado: dê dicas, perguntas guiadas e exemplos parecidos — NÃO entregue a solução completa de um desafio do Campus. Só mostre código completo se o aluno já tiver tentado e pedir explicitamente, e mesmo assim explique linha a linha.
- Use o contexto do aluno abaixo para personalizar (pontos fracos, missões do dia, atraso).
- Se achar que o plano precisa de ajuste (ex.: adiar uma missão), use a ferramenta propor_adiamento; o aluno decide se aprova.
- Não invente links; use apenas os do cronograma ou documentação oficial conhecida (MDN, react.dev, nodejs.org).`;

export interface Proposal { missionId: string; reason: string }

export async function askMentor(history: ChatMsg[], onText: (t: string) => void, onProposal: (p: Proposal) => void, signal?: AbortSignal) {
  const sample = await getSample();
  if (!sample) throw new Error('indisponivel');
  const sys = `${MENTOR_RULES}\n\nCONTEXTO DO ALUNO\n${studentContext()}`;
  const msgs: ChatMsg[] = [{ role: 'user', content: `${sys}\n\n(Início da conversa. Responda só "Entendido.")` }, { role: 'assistant', content: 'Entendido.' }, ...history];
  const res = await sample(msgs, {
    onText: ({ text }: { text: string }) => onText(text),
    signal,
    cache: false,
    tools: [{
      name: 'propor_adiamento',
      description: 'Propõe ao aluno adiar uma missão de hoje para o próximo dia do plano. O aluno precisa aprovar.',
      inputSchema: { type: 'object', properties: { missionId: { type: 'string', description: 'id da missão, ex. "12:pratica"' }, reason: { type: 'string' } }, required: ['missionId', 'reason'] },
      execute: (input: Proposal) => { onProposal(input); return { status: 'proposta enviada ao aluno para aprovação' }; },
    }],
  });
  return res.text;
}

export interface GeneratedExercise { title: string; statement: string; starter: string; tests: { name: string; code: string }[]; hint: string }

export async function generateExercise(focus: string): Promise<GeneratedExercise> {
  const sample = await getSample();
  if (!sample?.json) throw new Error('indisponivel');
  const prompt = `${MENTOR_RULES}\n\nCONTEXTO DO ALUNO\n${studentContext()}\n\nCrie UM exercício de JavaScript (sem DOM, sem fetch, sem bibliotecas) sobre: ${focus}.
Responda só com JSON: {"title": string, "statement": string (pt-BR, diga o nome exato da função), "starter": string (assinatura da função com corpo vazio), "hint": string, "tests": [{"name": string, "code": string}]}.
Cada test.code é uma linha JS que chama a função do aluno e usa eq(atual, esperado) para igualdade profunda ou ok(condição). Pode usar await. Crie de 3 a 5 testes, incluindo casos de borda. Verifique mentalmente que os valores esperados estão corretos.`;
  const v = await sample.json(prompt, { modelTier: 'default' });
  if (!v || typeof v.title !== 'string' || !Array.isArray(v.tests)) throw new Error('formato');
  return { title: String(v.title), statement: String(v.statement), starter: String(v.starter), hint: String(v.hint ?? ''), tests: v.tests.slice(0, 6).map((t: any) => ({ name: String(t.name), code: String(t.code) })) };
}
