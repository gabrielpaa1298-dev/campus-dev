/**
 * Função serverless da Vercel que liga a mentora Ada à API do Claude.
 * - A chave ANTHROPIC_API_KEY fica só no servidor.
 * - Só atende alunos logados (token do Supabase), para ninguém gastar seus créditos.
 * Corpo: { mode: 'chat' | 'json', system: string, messages: [{role, content}] }
 * Resposta: { text, proposals?: [{missionId, reason}], json? }
 */
declare const process: { env: Record<string, string | undefined> };

export const config = { runtime: 'edge' };

const MAX_MSGS = 20;
const MAX_CHARS = 24000;

const PROPOSAL_TOOL = {
  name: 'propor_adiamento',
  description: 'Propõe ao aluno adiar uma missão de hoje para o próximo dia do plano. O aluno precisa aprovar.',
  input_schema: {
    type: 'object',
    properties: { missionId: { type: 'string', description: 'id da missão, ex. "12:pratica"' }, reason: { type: 'string' } },
    required: ['missionId', 'reason'],
  },
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function userFromToken(token: string) {
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, authorization: `Bearer ${token}` } });
  return r.ok ? ((await r.json()) as { id: string }) : null;
}

type Block = { type: string; text?: string; name?: string; input?: { missionId: string; reason: string } };

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'método não permitido' }, 405);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: 'mentora não configurada' }, 503);

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = token ? await userFromToken(token) : null;
  if (!user) return json({ error: 'faça login para usar a mentora' }, 401);

  let body: { mode?: string; system?: string; messages?: { role: string; content: string }[] };
  try { body = await req.json(); } catch { return json({ error: 'corpo inválido' }, 400); }
  const messages = (body.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_MSGS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'mensagens inválidas' }, 400);
  const system = String(body.system ?? '').slice(0, MAX_CHARS);
  const isJson = body.mode === 'json';

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      max_tokens: isJson ? 1500 : 900,
      system,
      messages,
      ...(isJson ? {} : { tools: [PROPOSAL_TOOL] }),
    }),
  });
  if (r.status === 429) return json({ error: 'muitas perguntas seguidas', code: 'rate_limited' }, 429);
  if (!r.ok) return json({ error: 'a IA não respondeu' }, 502);

  const data = (await r.json()) as { content: Block[] };
  const text = data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  const proposals = data.content.filter((b) => b.type === 'tool_use' && b.name === PROPOSAL_TOOL.name).map((b) => b.input);

  if (isJson) {
    const m = text.match(/\{[\s\S]*\}/);
    try { return json({ text, json: m ? JSON.parse(m[0]) : null }); } catch { return json({ text, json: null }); }
  }
  return json({ text: text || (proposals.length ? 'Sugeri um ajuste no seu plano — veja abaixo e decida.' : ''), proposals });
}
