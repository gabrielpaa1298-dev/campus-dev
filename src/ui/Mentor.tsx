import { useEffect, useRef, useState } from 'react';
import { askMentor, generateExercise, getSample, type Proposal, type GeneratedExercise } from '../lib/mentor';
import { deferMission, getState, setMentor, useGame } from '../state/store';
import { currentDay, missionsForDay, weekOf } from '../state/plan';
import type { ChatMsg } from '../state/types';
import { CodeEditor } from './CodeEditor';

const QUICK = [
  'Explique o assunto de hoje como se eu estivesse começando',
  'Onde estou mais fraco e o que devo revisar?',
  'Avalie meu desempenho desta semana',
  'Faça 3 perguntas para testar se eu entendi a semana',
];

export function MentorChat({ seed }: { seed?: string }) {
  const history = useGame((s) => s.mentor);
  const [msgs, setMsgs] = useState<ChatMsg[]>(history);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [avail, setAvail] = useState<boolean | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => { getSample().then((s) => setAvail(!!s)); return () => abort.current?.abort(); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);
  useEffect(() => { if (seed && avail) send(seed); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [seed, avail]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next: ChatMsg[] = [...msgs, { role: 'user', content: text.trim() }];
    setMsgs([...next, { role: 'assistant', content: '…' }]); setInput(''); setBusy(true); setErr('');
    abort.current = new AbortController();
    try {
      const reply = await askMentor(next.slice(-16), (t) => setMsgs([...next, { role: 'assistant', content: t }]), (p) => setProposals((ps) => [...ps, p]), abort.current.signal);
      const fin = [...next, { role: 'assistant' as const, content: reply }];
      setMsgs(fin); setMentor(fin);
    } catch (e: any) {
      setMsgs(next);
      setErr(e?.code === 'rate_limited' ? 'Muitas perguntas seguidas — espere um minuto.' : e?.code === 'not_granted' ? 'Você não autorizou a mentora a usar o Claude nesta página.' : e?.code === 'login' ? 'Entre na sua conta (Ajustes → Conta) para conversar com a Ada.' : 'A mentora não conseguiu responder agora. Tente de novo.');
    } finally { setBusy(false); }
  }

  if (avail === false) return (
    <div className="box">
      <h3>Mentora indisponível nesta versão</h3>
      <p className="small muted" style={{ margin: 0 }}>A Ada funciona no artifact do claude.ai ou no site publicado na Vercel com Supabase e a chave da API configurados (veja o README). Todo o resto do Campus funciona normalmente.</p>
    </div>
  );

  const s = getState();
  const { day } = currentDay(s);
  const todays = missionsForDay(s, day);

  return (
    <div className="chat">
      {msgs.length === 0 && <p className="muted small" style={{ margin: 0 }}>Oi, {s.profile.name}! Eu vejo seu cronograma, suas missões e onde você está errando. Vou te guiar com dicas — a resposta pronta fica com você. 🙂</p>}
      {msgs.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.content}</div>)}
      {proposals.map((p, i) => {
        const m = todays.find((x) => x.id === p.missionId);
        if (!m || m.done) return null;
        return (
          <div key={i} className="proposal">
            <b>Ada sugere adiar:</b> {m.title}<div className="small muted">{p.reason}</div>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn primary" onClick={() => { deferMission(m, day); setProposals((ps) => ps.filter((_, j) => j !== i)); }}>Aprovar</button>
              <button className="btn ghost" onClick={() => setProposals((ps) => ps.filter((_, j) => j !== i))}>Recusar</button>
            </div>
          </div>
        );
      })}
      {err && <p className="small" style={{ color: 'var(--red)', margin: 0 }}>{err}</p>}
      <div ref={end} />
      <div className="row">{QUICK.map((q) => <button key={q} className="btn ghost small" disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); send(input); }} style={{ flexWrap: 'nowrap' }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pergunte qualquer coisa à Ada…" disabled={busy || avail === null} />
        <button className="btn primary" disabled={busy || !input.trim()}>Enviar</button>
      </form>
      {msgs.length > 0 && <button className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => { setMsgs([]); setMentor([]); }}>Limpar conversa</button>}
    </div>
  );
}

export function ExerciseGenerator({ onAskMentor }: { onAskMentor: (m: string) => void }) {
  const s = getState();
  const w = weekOf(currentDay(s).day);
  const [focus, setFocus] = useState(w.title);
  const [ex, setEx] = useState<GeneratedExercise | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [avail, setAvail] = useState<boolean | null>(null);
  useEffect(() => { getSample().then((x) => setAvail(!!x?.json)); }, []);

  if (avail === false) return <p className="muted">O gerador usa a mentora Ada, disponível quando o Campus está aberto como artifact no claude.ai.</p>;
  if (ex) return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><b>{ex.title}</b><button className="btn ghost" onClick={() => setEx(null)}>Gerar outro</button></div>
      <CodeEditor task={{ id: `gen-${ex.title}`, title: ex.title, statement: ex.statement, starter: ex.starter, tests: ex.tests, hint: ex.hint, generated: true }} onAskMentor={onAskMentor} />
    </div>
  );
  return (
    <form style={{ display: 'grid', gap: 10 }} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      try { setEx(await generateExercise(focus)); } catch (e: any) { setErr(e?.code === 'login' ? 'Entre na sua conta (Ajustes → Conta) para usar o gerador.' : 'Não consegui gerar o exercício agora. Tente outro tema ou de novo em instantes.'); } finally { setBusy(false); }
    }}>
      <p className="muted small" style={{ margin: 0 }}>A Ada cria um exercício sob medida para seus pontos fracos, com testes que rodam no editor. Vale +20 XP quando aprovado.</p>
      <label className="small">Tema<input value={focus} onChange={(e) => setFocus(e.target.value)} /></label>
      <div className="row">{w.skills.map((k) => <button type="button" key={k} className="btn ghost small" onClick={() => setFocus(`${w.title} — foco em ${k}`)}>{k}</button>)}</div>
      {err && <p className="small" style={{ color: 'var(--red)', margin: 0 }}>{err}</p>}
      <button className="btn primary" disabled={busy || avail === null}>{busy ? 'A Ada está criando…' : 'Gerar exercício'}</button>
    </form>
  );
}
