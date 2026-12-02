import { useEffect, useMemo, useState } from 'react';
import { roomById, ROOMS, type RoomId } from '../data/rooms';
import { WEEKS, MONTHS, TOTAL_DAYS, DAYS_PER_WEEK, type Link } from '../data/curriculum';
import { CHALLENGES, challengeById } from '../data/challenges';
import { ACHIEVEMENTS, RANKS, COSMETICS } from '../data/progression';
import {
  useGame, getState, completeMission, uncompleteMission, deferMission, advanceDay, answerQuestion, finishQuiz,
  addProject, removeProject, addAgenda, toggleAgenda, removeAgenda, saveNote, removeNote, setProfile, setSettings,
  cosmeticUnlocked, storageName, resetAll, update, toggleCourseModule, registerCertificate, removeCertificate, toggleCourseSetup, toggleModuleStep,
} from '../state/store';
import { currentDay, missionsForDay, weekOf, rankInfo, schedule, pickQuestions, weekStats, streak, todayISO, certCount } from '../state/plan';
import type { Mission, GameState, Appearance } from '../state/types';
import { Modal, Bar, Avatar, fmtDate, fmtDateTime, safeUrl } from './common';
import { COURSES, LEVELS, TRACK_LABEL, courseById, modulesForWeek, type Level } from '../data/courses';
import { CodeEditor } from './CodeEditor';
import { bus } from '../lib/bus';
import { sfx } from '../lib/sound';
import { GuideCard } from './Guide';
import { tasksOf } from '../state/guide';
import { supabase, inClaude, getSession, signInWithEmail, signInWithGoogle, signOut } from '../lib/supabase';

export type Panel =
  | { kind: 'room'; room: RoomId }
  | { kind: 'activity'; mission: Mission }
  | { kind: 'challenge'; id: string; minutes?: number }
  | { kind: 'challenges' | 'review' | 'trophies' | 'rank' | 'reports' | 'agenda' | 'notes' | 'library' | 'courses' | 'projects' | 'planner' | 'wardrobe' | 'settings' | 'skills' | 'mentor' | 'mentor-ex' | 'help' }
  | { kind: 'mentor'; seed?: string }
  | { kind: 'quiz'; missionId: string }
  | { kind: 'courses'; focus?: string; focusModule?: string }
  | { kind: 'guide' };

type Open = (p: Panel) => void;

const RoomPill = ({ id }: { id: RoomId }) => <span className="pill" style={{ borderLeft: `3px solid ${roomById(id).accent}` }}>{roomById(id).name}</span>;

export function LinkList({ links }: { links: Link[] }) {
  return <div className="links" style={{ display: 'grid', gap: 6 }}>{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer"><span>{l.label}</span><span>Abrir ↗</span></a>)}</div>;
}

// ------------------------------------------------------------------ sala
export function RoomPanel({ room, open, onClose }: { room: RoomId; open: Open; onClose: () => void }) {
  const s = useGame((x) => x);
  const r = roomById(room);
  const { day } = currentDay(s);
  const today = missionsForDay(s, day).filter((m) => m.room === room);
  const extra: Record<RoomId, [string, Panel][]> = {
    quarto: [['Planejar o dia', { kind: 'planner' }], ['Guarda-roupa', { kind: 'wardrobe' }]],
    cursos: [['Trilha de cursos e certificados', { kind: 'courses' }]],
    faculdade: [['Agenda de provas e trabalhos', { kind: 'agenda' }]],
    biblioteca: [['Materiais da semana', { kind: 'library' }], ['Minhas anotações', { kind: 'notes' }]],
    programacao: [['Todos os desafios', { kind: 'challenges' }]],
    projetos: [['Projetos do portfólio', { kind: 'projects' }]],
    revisao: [['Revisão livre', { kind: 'review' }]],
    ia: [['Conversar com a Ada', { kind: 'mentor' }], ['Gerar exercício com IA', { kind: 'mentor-ex' }], ['Cursos da Anthropic', { kind: 'courses', focus: 'anth-api' }]],
    conquistas: [['Árvore de habilidades', { kind: 'skills' }], ['Conquistas', { kind: 'trophies' }], ['Relatórios', { kind: 'reports' }], ['Cargo e requisitos', { kind: 'rank' }]],
  };
  const agendaToday = room === 'faculdade' ? s.agenda.filter((a) => !a.done && a.date <= todayISO()) : [];
  return (
    <Modal title={r.name} eyebrow={r.purpose} onClose={onClose}>
      <h3>Missões de hoje aqui</h3>
      {today.length === 0 && agendaToday.length === 0 && <p className="muted small">Nenhuma missão do dia nesta sala. Veja o painel de missões para saber onde ir.</p>}
      <div style={{ display: 'grid', gap: 6, marginBottom: 14 }}>
        {today.map((m) => (
          <button key={m.id} className={`mission ${m.done ? 'done' : ''}`} onClick={() => open(m.completion === 'challenge' ? { kind: 'challenge', id: m.challengeId!, minutes: m.minutes } : m.completion === 'quiz' ? (m.done ? { kind: 'review' } : { kind: 'quiz', missionId: m.id }) : { kind: 'activity', mission: m })}>
            <span className="time">{m.time}</span>
            <span><span className="t">{m.title}</span><span className="sub">{m.minutes} min {m.mandatory ? '' : '· complementar'}{m.movedIn ? ' · adiada' : ''}</span></span>
            <span className={`check ${m.done ? 'on' : ''}`}>{m.done ? '✓' : ''}</span>
          </button>
        ))}
        {agendaToday.map((a) => (
          <button key={a.id} className="mission" onClick={() => open({ kind: 'agenda' })}>
            <span className="time">{fmtDate(a.date)}</span><span><span className="t">{a.title}</span><span className="sub">{a.kind} da faculdade</span></span><span className="check" />
          </button>
        ))}
      </div>
      <div className="row">{extra[room].map(([label, p]) => <button key={label} className="btn" onClick={() => open(p)}>{label}</button>)}</div>
    </Modal>
  );
}

// ------------------------------------------------------------------ atividade
export function ActivityPanel({ mission, open, onClose }: { mission: Mission; open: Open; onClose: () => void }) {
  const s = useGame((x) => x);
  const m = missionsForDay(s, mission.day).find((x) => x.id === mission.id) ?? { ...mission, done: !!s.done[mission.id] };
  const w = WEEKS.find((x) => x.n === m.weekN)!;
  const { day } = currentDay(s);
  const objectives = m.kind === 'curso' ? w.objectives : m.kind === 'ingles' ? ['Ler o material em inglês sem tradutor automático', 'Anotar 10 termos técnicos novos com o significado', 'Escrever 2 frases usando os termos'] : m.kind === 'ia' ? [w.ai, 'Registrar o que aprendeu nas anotações'] : ['Avançar 30 minutos no projeto', 'Fazer pelo menos um commit com mensagem clara'];
  const [ticks, setTicks] = useState<boolean[]>(objectives.map(() => m.done));
  const [evidence, setEvidence] = useState(s.done[m.id]?.evidence ?? '');
  const links = m.kind === 'ingles' ? w.links.slice(0, 2) : m.kind === 'ia' ? [{ label: 'Documentação da API do Claude', url: 'https://docs.claude.com' }] : w.links;
  const canFinish = m.completion === 'evidence' ? !!safeUrl(evidence) : ticks.every(Boolean);

  return (
    <Modal title={m.title} eyebrow={`Semana ${w.n} · ${w.title} · ${m.minutes} min · ${roomById(m.room).name}`} onClose={onClose}
      footer={
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            {!m.done && m.day === day && <button className="btn ghost" onClick={() => { deferMission(m, day); onClose(); }}>Adiar para amanhã</button>}
            <button className="btn ghost" onClick={() => open({ kind: 'mentor', seed: `Me ajude com a atividade "${m.title}" (semana ${w.n}: ${w.title}). Por onde começo?` })}>Perguntar à Ada</button>
          </div>
          {m.done
            ? <button className="btn" onClick={() => uncompleteMission(m)}>Desmarcar</button>
            : <button className="btn primary" disabled={!canFinish} onClick={() => { completeMission(m, evidence || undefined); sfx('xp'); onClose(); }}>Concluir missão</button>}
        </div>
      }>
      <p style={{ marginTop: 0 }}>{m.detail}</p>
      {m.kind === 'curso' && (
        <div className="box" style={{ marginBottom: 12 }}>
          <h3>Plano da semana</h3>
          <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>{w.lessons.map((l, i) => <li key={l} style={{ fontWeight: i === m.day % DAYS_PER_WEEK ? 700 : 400, color: i === m.day % DAYS_PER_WEEK ? 'var(--gold)' : undefined }}>{l}</li>)}</ol>
        </div>
      )}
      {(m.kind === 'curso' || m.kind === 'ia') && <div style={{ marginBottom: 12 }}><GuideCard compact onOpenFull={() => open({ kind: 'guide' })} /></div>}
      <h3>Objetivos</h3>
      <div className="list-clean" style={{ marginBottom: 14 }}>
        {objectives.map((o, i) => (
          <label key={o} className="objective"><input type="checkbox" checked={ticks[i]} disabled={m.done} onChange={(e) => setTicks((t) => t.map((v, j) => (j === i ? e.target.checked : v)))} /><span>{o}</span></label>
        ))}
      </div>
      {m.completion === 'evidence' && (
        <label className="small" style={{ display: 'block', marginBottom: 14 }}>
          Link da entrega (repositório ou deploy, começando com https://)
          <input value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="https://github.com/…" disabled={m.done} />
        </label>
      )}
      <h3>Materiais</h3>
      <LinkList links={links} />
      <p className="small muted">Os links abrem em outra aba; seu progresso continua salvo aqui.</p>
    </Modal>
  );
}

// ------------------------------------------------------------------ desafios
export function ChallengePanel({ id, minutes, open, onClose }: { id: string; minutes?: number; open: Open; onClose: () => void }) {
  const c = challengeById(id)!;
  return (
    <Modal wide title={c.title} eyebrow="Sala de programação · desafio com testes automáticos" onClose={onClose}>
      <CodeEditor task={c} minutes={minutes ?? 30} onAskMentor={(msg) => open({ kind: 'mentor', seed: msg })} />
    </Modal>
  );
}

export function ChallengesList({ open, onClose }: { open: Open; onClose: () => void }) {
  const s = useGame((x) => x);
  const { day } = currentDay(s);
  const curWeek = weekOf(day).n;
  const unlockWeek = (id: string) => WEEKS.find((w) => w.challenges.includes(id))?.n ?? 1;
  return (
    <Modal title="Desafios de código" eyebrow={`${Object.values(s.challenges).filter((c) => c.passed).length} de ${CHALLENGES.length} aprovados`} onClose={onClose}>
      <div style={{ display: 'grid', gap: 6 }}>
        {CHALLENGES.map((c) => {
          const st = s.challenges[c.id]; const wk = unlockWeek(c.id); const locked = wk > curWeek + 1;
          return (
            <button key={c.id} className="mission" disabled={locked} style={{ opacity: locked ? 0.5 : 1 }} onClick={() => open({ kind: 'challenge', id: c.id })}>
              <span className="time">S{wk}</span>
              <span><span className="t">{c.title} {'★'.repeat(c.difficulty)}</span><span className="sub">{locked ? `libera na semana ${wk - 1}` : c.statement.slice(0, 80) + '…'}</span></span>
              <span className={`check ${st?.passed ? 'on' : ''}`}>{st?.passed ? '✓' : ''}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------------ revisão
export function ReviewPanel({ missionId, onClose }: { missionId?: string; onClose: () => void }) {
  const s = getState();
  const month = weekOf(currentDay(s).day).month;
  const qs = useMemo(() => pickQuestions(s, month, 5), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const done = i >= qs.length;
  const q = qs[i];
  return (
    <Modal title={missionId ? 'Revisão da semana' : 'Revisão livre'} eyebrow={`Questões até o mês ${month} · repetição espaçada (as que você erra voltam primeiro)`} onClose={onClose}>
      {!done ? (
        <div>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}><span className="small muted">Questão {i + 1} de {qs.length}</span><span className="tag">{q.skill}</span></div>
          <p style={{ fontSize: 17, fontWeight: 600, marginTop: 0 }}>{q.q}</p>
          {q.options.map((o, j) => (
            <button key={o} className={`opt ${picked !== null && j === q.answer ? 'right' : ''} ${picked === j && j !== q.answer ? 'wrong' : ''}`} disabled={picked !== null}
              onClick={() => { setPicked(j); const ok = j === q.answer; if (ok) setRight((r) => r + 1); answerQuestion(q.id, ok); sfx(ok ? 'xp' : 'fail'); }}>{o}</button>
          ))}
          {picked !== null && (
            <div className="box small" style={{ marginTop: 6 }}>
              <b>{picked === q.answer ? 'Isso!' : 'Quase.'}</b> {q.why}
              <div style={{ marginTop: 10, textAlign: 'right' }}><button className="btn primary" onClick={() => { setPicked(null); const ni = i + 1; setI(ni); if (ni >= qs.length) finishQuiz(missionId ?? null, right, qs.length); }}>{i + 1 < qs.length ? 'Próxima' : 'Ver resultado'}</button></div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ font: '600 56px var(--pixel)', color: right === qs.length ? 'var(--mint)' : 'var(--gold)' }}>{right}/{qs.length}</div>
          <p className="muted">{right === qs.length ? 'Gabarito! Essas questões só voltam mais tarde.' : 'As questões que você errou vão aparecer de novo nas próximas revisões.'}</p>
          <button className="btn primary" onClick={onClose}>Voltar ao campus</button>
        </div>
      )}
    </Modal>
  );
}

// ------------------------------------------------------------------ conquistas e cargo
export function TrophiesPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  return (
    <Modal title="Conquistas" eyebrow={`${Object.keys(s.achievements).length} de ${ACHIEVEMENTS.length} medalhas · +25 XP cada`} onClose={onClose}>
      <h3>Certificados</h3>
      {certCount(s) === 0 ? <p className="small muted">Nenhum certificado ainda. Eles aparecem aqui quando você registra o link na Trilha de cursos.</p> : (
        <div className="grid2" style={{ marginBottom: 16 }}>{COURSES.filter((c) => s.courses[c.id]?.cert).map((c) => (
          <a key={c.id} className="ach on" href={safeUrl(s.courses[c.id].cert!) ?? '#'} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="medal">🎓</div><div><b>{c.name}</b><div className="small muted">{c.provider} · {fmtDate(s.courses[c.id].certAt!)}</div></div>
          </a>
        ))}</div>
      )}
      <h3>Medalhas</h3>
      <div className="grid2">
        {ACHIEVEMENTS.map((a) => (
          <div key={a.id} className={`ach ${s.achievements[a.id] ? 'on' : ''}`}>
            <div className="medal">{s.achievements[a.id] ? '★' : '?'}</div>
            <div><b>{a.title}</b><div className="small muted">{a.desc}{s.achievements[a.id] ? ` · ${fmtDate(s.achievements[a.id])}` : ''}</div></div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function RankPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const ri = rankInfo(s);
  return (
    <Modal title={ri.rank.title} eyebrow={`Seu cargo no Campus · nível ${ri.level}`} onClose={onClose}>
      <p className="small muted" style={{ marginTop: 0 }}>Cargos dependem de competências demonstradas — habilidades, desafios aprovados e projetos entregues —, não de tempo conectado. Do 5 em diante, são metas para depois dos 6 meses.</p>
      {ri.next && (
        <div className="box" style={{ marginBottom: 12 }}>
          <h3>Para virar {ri.next.title}</h3>
          <div className="list-clean">{ri.nextReqs.map((r) => <div key={r.label} className="row" style={{ justifyContent: 'space-between' }}><span>{r.ok ? '✓' : '○'} {r.label}</span><span className={r.ok ? 'tag ok' : 'tag'}>{r.cur}</span></div>)}</div>
        </div>
      )}
      <div className="ranks">{RANKS.map((r) => (
        <div key={r.n} className={`rank-row ${r.n === ri.rank.n ? 'cur' : ''}`} style={{ opacity: r.n > ri.rank.n ? 0.55 : 1 }}>
          <b>{r.n}</b><span>{r.title}</span><span className="small muted">{r.unlock ? `desbloqueia ${r.unlock}` : ''}</span>
        </div>
      ))}</div>
    </Modal>
  );
}

// ------------------------------------------------------------------ relatórios
export function ReportsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const stats = weekStats(s);
  const max = Math.max(60, ...stats.map((d) => d.minutes));
  const total = Object.values(s.studyMinutes).reduce((a, b) => a + b, 0);
  const last7 = stats.slice(7).reduce((a, b) => a + b.minutes, 0);
  const sch = schedule(s);
  return (
    <Modal title="Relatórios de desempenho" eyebrow="Horas registradas por missões, desafios e pomodoros" onClose={onClose}>
      <div className="grid2" style={{ marginBottom: 14 }}>
        <div className="box"><div className="muted small">Total estudado</div><div style={{ font: '600 30px var(--pixel)' }}>{(total / 60).toFixed(1)} h</div></div>
        <div className="box"><div className="muted small">Últimos 7 dias</div><div style={{ font: '600 30px var(--pixel)' }}>{(last7 / 60).toFixed(1)} h <span className="small muted">meta 10 h</span></div></div>
        <div className="box"><div className="muted small">Plano</div><div style={{ font: '600 30px var(--pixel)' }}>{sch.open}/{TOTAL_DAYS} <span className="small muted">dias</span></div><div className={`small ${sch.diff >= 0 ? 'ahead' : 'behind'}`}>{sch.diff >= 0 ? `${sch.diff} dia(s) adiantado` : `${-sch.diff} dia(s) atrasado`} · término {fmtDate(sch.projectedEnd)}</div></div>
      </div>
      <h3>Minutos por dia (14 dias)</h3>
      <div className="bars">{stats.map((d) => (
        <div key={d.date}><em>{d.minutes || ''}</em><i className={d.date === todayISO() ? 'today' : ''} style={{ height: `${(d.minutes / max) * 120}px` }} /><span>{d.date.slice(8)}/{d.date.slice(5, 7)}</span></div>
      ))}</div>
      <h3 style={{ marginTop: 18 }}>Histórico</h3>
      <div className="list-clean small">{s.log.slice(0, 40).map((l, i) => <div key={i} className="row" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', paddingBottom: 4 }}><span>{l.text}</span><span className="muted">{l.xp ? `${l.xp > 0 ? '+' : ''}${l.xp} XP · ` : ''}{fmtDateTime(l.at)}</span></div>)}</div>
      {s.log.length === 0 && <p className="muted small">Nada ainda — conclua sua primeira missão.</p>}
    </Modal>
  );
}

// ------------------------------------------------------------------ faculdade
export function AgendaPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const [title, setTitle] = useState(''); const [date, setDate] = useState(todayISO()); const [kind, setKind] = useState<'prova' | 'trabalho' | 'aula' | 'outro'>('prova');
  const upcoming = s.agenda.filter((a) => !a.done); const past = s.agenda.filter((a) => a.done);
  return (
    <Modal title="Calendário acadêmico" eyebrow="Provas, trabalhos e aulas da faculdade (ADS ou outra)" onClose={onClose}>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; addAgenda({ title: title.trim(), date, kind }); setTitle(''); }} style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        <input style={{ flex: '2 1 220px' }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Prova de Banco de Dados" />
        <input style={{ flex: '1 1 140px' }} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <select style={{ flex: '1 1 120px' }} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="prova">Prova</option><option value="trabalho">Trabalho</option><option value="aula">Aula</option><option value="outro">Outro</option></select>
        <button className="btn primary">Adicionar</button>
      </form>
      {upcoming.length === 0 && <p className="muted small">Nada agendado. Itens vencidos aparecem como missão na Sala da faculdade.</p>}
      <div style={{ display: 'grid', gap: 6 }}>{[...upcoming, ...past].map((a) => (
        <div key={a.id} className="box row" style={{ justifyContent: 'space-between', opacity: a.done ? 0.6 : 1 }}>
          <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" style={{ width: 18 }} checked={a.done} onChange={() => toggleAgenda(a.id)} /><span><b>{a.title}</b> <span className="tag">{a.kind}</span><div className={`small ${!a.done && a.date < todayISO() ? 'behind' : 'muted'}`}>{fmtDate(a.date)}{!a.done && a.date < todayISO() ? ' · atrasado' : ''}</div></span></label>
          <button className="btn ghost small" onClick={() => removeAgenda(a.id)}>Remover</button>
        </div>
      ))}</div>
    </Modal>
  );
}

// ------------------------------------------------------------------ biblioteca
export function NotesPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const [edit, setEdit] = useState<{ id: string | null; title: string; body: string } | null>(null);
  const [q, setQ] = useState('');
  const list = s.notes.filter((n) => (n.title + n.body).toLowerCase().includes(q.toLowerCase()));
  if (edit) return (
    <Modal title={edit.id ? 'Editar anotação' : 'Nova anotação'} onClose={() => setEdit(null)}
      footer={<div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn ghost" onClick={() => setEdit(null)}>Cancelar</button><button className="btn primary" disabled={!edit.title.trim()} onClick={() => { saveNote(edit.id, edit.title.trim(), edit.body); setEdit(null); }}>Salvar</button></div>}>
      <div style={{ display: 'grid', gap: 10 }}>
        <input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="Título (ex.: Termos de inglês — semana 5)" />
        <textarea style={{ minHeight: 260, fontFamily: 'var(--mono)', fontSize: 14 }} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} placeholder="Escreva aqui…" />
      </div>
    </Modal>
  );
  return (
    <Modal title="Anotações" eyebrow={`${s.notes.length} anotações`} onClose={onClose}>
      <div className="row" style={{ marginBottom: 12, flexWrap: 'nowrap' }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" /><button className="btn primary" onClick={() => setEdit({ id: null, title: `Semana ${weekOf(currentDay(s).day).n} — `, body: '' })}>Nova</button></div>
      <div style={{ display: 'grid', gap: 6 }}>{list.map((n) => (
        <div key={n.id} className="box">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{n.title}</b><span className="small muted">{fmtDateTime(n.at)}</span></div>
          <p className="small" style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{n.body.slice(0, 280)}{n.body.length > 280 ? '…' : ''}</p>
          <div className="row"><button className="btn ghost small" onClick={() => setEdit({ id: n.id, title: n.title, body: n.body })}>Editar</button><button className="btn ghost small" onClick={() => removeNote(n.id)}>Apagar</button></div>
        </div>
      ))}</div>
      {s.notes.length === 0 && <p className="muted small">Use para os 10 termos de inglês do dia, resumos e dúvidas para a Ada.</p>}
    </Modal>
  );
}

export function LibraryPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const w = weekOf(currentDay(s).day);
  const [m, setM] = useState(w.month);
  return (
    <Modal title="Biblioteca" eyebrow="Documentação e materiais do cronograma" onClose={onClose}>
      <h3>Desta semana · {w.title}</h3>
      <LinkList links={w.links} />
      <div className="row" style={{ margin: '18px 0 8px' }}>{MONTHS.map((x) => <button key={x.n} className={`btn ${m === x.n ? 'primary' : 'ghost'}`} onClick={() => setM(x.n)}>Mês {x.n}</button>)}</div>
      <p className="small muted" style={{ marginTop: 0 }}>{MONTHS[m - 1].title} — {MONTHS[m - 1].goal}</p>
      <LinkList links={[...new Map(WEEKS.filter((x) => x.month === m).flatMap((x) => x.links).map((l) => [l.url, l])).values()]} />
    </Modal>
  );
}

export function CoursesPanel({ onClose, focus, focusModule }: { onClose: () => void; focus?: string; focusModule?: string }) {
  const s = useGame((x) => x);
  const curWeek = weekOf(currentDay(s).day).n;
  const curLevel: Level = curWeek <= 8 ? 1 : 2;
  const [level, setLevel] = useState<Level>(focus ? courseById(focus)?.level ?? curLevel : curLevel);
  const [openId, setOpenId] = useState<string | null>(focus ?? null);
  const [cert, setCert] = useState('');
  const certs = certCount(s);
  const order = { principal: 0, ia: 1, extra: 2, pago: 3 };
  const list = COURSES.filter((c) => c.level === level).sort((a, b) => order[a.track] - order[b.track] || a.modules[0].week - b.modules[0].week);
  return (
    <Modal wide title="Trilha de cursos" eyebrow={`${certs} certificado(s) registrado(s) · cada módulo vale +20 XP e cada certificado +150 XP`} onClose={onClose}>
      <div className="row" style={{ marginBottom: 10 }}>
        {LEVELS.map((l) => {
          const cs = COURSES.filter((c) => c.level === l.id && c.track !== 'pago');
          const got = cs.filter((c) => s.courses[c.id]?.cert).length;
          return <button key={l.id} className={`btn ${level === l.id ? 'primary' : 'ghost'}`} onClick={() => { setLevel(l.id); setOpenId(null); }}>{l.id}. {l.title} <span className="small" style={{ opacity: 0.7 }}>{got}/{cs.length}</span></button>;
        })}
      </div>
      <p className="small muted" style={{ marginTop: 0 }}>{LEVELS.find((l) => l.id === level)!.desc} Cada curso tem um passo a passo: faça a preparação uma vez e, em cada módulo, siga os passos no site oficial. O módulo só pode ser concluído depois de todos os passos e da entrega.</p>
      <div style={{ display: 'grid', gap: 8 }}>
        {list.map((c) => {
          const p = s.courses[c.id];
          const done = c.modules.filter((m) => p?.modules[m.id]).length;
          const isOpen = openId === c.id;
          const weeks = [...new Set(c.modules.map((m) => m.week))];
          return (
            <div key={c.id} className="box" style={{ borderColor: p?.cert ? 'var(--mint)' : undefined }}>
              <button onClick={() => { setOpenId(isOpen ? null : c.id); setCert(''); }} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} aria-expanded={isOpen}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div style={{ flex: '1 1 300px' }}>
                    <b style={{ fontSize: 15.5 }}>{c.name}</b>
                    <div className="small muted">{c.provider} · {c.language} · {weeks[0] > 24 ? 'fase 2, ' : ''}{weeks.length > 1 ? `semanas ${weeks[0]}–${weeks[weeks.length - 1]}` : `semana ${weeks[0]}`}</div>
                  </div>
                  <div className="row">
                    <span className="tag">{TRACK_LABEL[c.track]}</span>
                    <span className={`tag ${c.cost.startsWith('Grátis') ? 'ok' : 'warn'}`}>{c.cost}</span>
                    {p?.cert ? <span className="tag ok">🎓 Certificado</span> : <span className="tag">{done}/{c.modules.length}</span>}
                  </div>
                </div>
                <div style={{ marginTop: 8 }}><Bar value={(done / c.modules.length) * 100} kind={p?.cert ? 'mint' : ''} /></div>
              </button>
              {isOpen && (
                <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                  <p className="small" style={{ margin: 0 }}><b>Por que fazer:</b> {c.why}</p>
                  <p className="small muted" style={{ margin: 0 }}><b>Certificado:</b> {c.certificate}</p>
                  {c.note && <p className="small muted" style={{ margin: 0 }}>⚠ {c.note}</p>}
                  <CourseSteps courseId={c.id} focusModule={focusModule} curWeek={curWeek} />
                  <div className="row">
                    <a className="btn" href={c.url} target="_blank" rel="noreferrer">Abrir curso ↗</a>
                  </div>
                  {p?.cert ? (
                    <div className="row small" style={{ justifyContent: 'space-between' }}>
                      <span>Certificado: <a href={safeUrl(p.cert) ?? '#'} target="_blank" rel="noreferrer">{p.cert}</a></span>
                      <button className="btn ghost small" onClick={() => removeCertificate(c.id)}>Remover</button>
                    </div>
                  ) : !c.certificate.startsWith('Não emite') && (
                    <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); if (safeUrl(cert)) { registerCertificate(c.id, cert.trim()); setCert(''); sfx('success'); } }}>
                      <input value={cert} onChange={(e) => setCert(e.target.value)} placeholder="Link do certificado (https://…)" />
                      <button className="btn primary" disabled={!safeUrl(cert)}>Registrar</button>
                    </form>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

function CourseSteps({ courseId, focusModule, curWeek }: { courseId: string; focusModule?: string; curWeek: number }) {
  const s = useGame((x) => x);
  const c = courseById(courseId)!;
  const p = s.courses[c.id];
  const setup = c.setup ?? [];
  const setupDone = setup.every((_, i) => p?.setup?.[i]);
  const firstOpen = c.modules.find((m) => !p?.modules[m.id])?.id;
  const [openMod, setOpenMod] = useState<string | undefined>(focusModule ?? firstOpen);
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {setup.length > 0 && (
        <div className="box" style={{ borderColor: setupDone ? 'var(--line)' : 'var(--gold)' }}>
          <h3>{setupDone ? '✓ Preparação feita' : '1º passo: preparação (uma vez só)'}</h3>
          <div className="list-clean">
            {setup.map((st, i) => (
              <div key={i} className={`step-row ${p?.setup?.[i] ? 'ok' : ''}`}>
                <input type="checkbox" aria-label={`Marcar preparação ${i + 1}`} checked={!!p?.setup?.[i]} onChange={() => toggleCourseSetup(c.id, i)} />
                {st.url ? <a className="step-link" href={st.url} target="_blank" rel="noreferrer"><b>{i + 1}.</b> {st.title} <span className="step-go">abrir ↗</span></a> : <span className="step-link"><b>{i + 1}.</b> {st.title}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
      <h3 style={{ margin: '4px 0 0' }}>Módulos — siga os passos e só então conclua</h3>
      {c.modules.map((m, mi) => {
        const tasks = tasksOf(c, m);
        const steps = tasks.map((t) => t.t);
        const done = !!p?.modules[m.id];
        const ticked = new Set(p?.steps?.[m.id] ?? []);
        const all = steps.every((_, i) => ticked.has(i));
        const isOpen = openMod === m.id;
        return (
          <div key={m.id} className="box" style={{ padding: 0, borderColor: done ? 'var(--mint)' : m.week === curWeek ? 'var(--gold)' : undefined }}>
            <button onClick={() => setOpenMod(isOpen ? undefined : m.id)} aria-expanded={isOpen} style={{ all: 'unset', cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center', padding: '10px 12px', width: '100%', boxSizing: 'border-box' }}>
              <span className={`check ${done ? 'on' : ''}`}>{done ? '✓' : mi + 1}</span>
              <span style={{ flex: 1 }}>{m.title}<span className="small muted" style={{ display: 'block' }}>Semana {m.week}{m.week === curWeek ? ' · esta semana' : ''} · {done ? 'concluído' : `${ticked.size}/${steps.length} passos`}</span></span>
              <span className="muted">{isOpen ? '▴' : '▾'}</span>
            </button>
            {isOpen && (
              <div style={{ padding: '0 12px 12px', display: 'grid', gap: 8 }}>
                <p className="small muted" style={{ margin: 0 }}>Clique no passo para abrir exatamente onde fazer. Fez? Marque o quadrado.</p>
                <ol className="list-clean">
                  {steps.map((st, i) => {
                    const t = tasks[i];
                    const isNext = !done && !ticked.has(i) && steps.findIndex((_, j) => !ticked.has(j)) === i;
                    return (
                      <li key={i} className={`step-row ${ticked.has(i) ? 'ok' : ''} ${isNext ? 'next' : ''}`}>
                        <input type="checkbox" aria-label={`Marcar passo ${i + 1} como feito`} checked={ticked.has(i)} disabled={done} onChange={() => toggleModuleStep(c.id, m.id, i)} />
                        {t.url ? (
                          <a className="step-link" href={t.url} target="_blank" rel="noreferrer" title="Abrir exatamente onde fazer este passo">
                            <b>{i + 1}.</b> {st} <span className="step-go">abrir ↗</span>
                            {t.how && <span className="small muted" style={{ display: 'block', fontWeight: 400 }}>{t.how}</span>}
                          </a>
                        ) : (
                          <span className="step-link"><b>{i + 1}.</b> {st}{t.how && <span className="small muted" style={{ display: 'block' }}>{t.how}</span>}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <div className="small"><b>Entrega que comprova:</b> {m.deliverable}</div>
                {done ? <button className="btn ghost" style={{ justifySelf: 'start' }} onClick={() => toggleCourseModule(c.id, m.id)}>Desmarcar módulo</button>
                  : <button className="btn primary" style={{ justifySelf: 'start' }} disabled={!all || !setupDone} onClick={() => { toggleCourseModule(c.id, m.id); sfx('xp'); const nx = c.modules[mi + 1]; if (nx) setOpenMod(nx.id); }}>
                      {!setupDone ? 'Faça a preparação primeiro' : !all ? 'Marque todos os passos para concluir' : 'Concluir módulo (+20 XP)'}
                    </button>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function WeekCourses({ week, open }: { week: number; open: Open }) {
  const s = useGame((x) => x);
  const items = modulesForWeek(week);
  if (!items.length) return null;
  return (
    <div className="box" style={{ marginBottom: 12 }}>
      <h3>Cursos desta semana</h3>
      <div className="list-clean">
        {items.map(({ course, module }) => {
          const done = !!s.courses[course.id]?.modules[module.id];
          return (
            <button key={course.id + module.id} className="objective" style={{ textAlign: 'left', width: '100%' }} onClick={() => open({ kind: 'courses', focus: course.id, focusModule: module.id })}>
              <span className={`check ${done ? 'on' : ''}`}>{done ? '✓' : ''}</span>
              <span style={{ flex: 1 }}><b>{course.name}</b> — {module.title}<span className="small muted" style={{ display: 'block' }}>{done ? 'Concluído' : 'Abrir o passo a passo →'}</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ projetos
export function ProjectsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const [title, setTitle] = useState(''); const [url, setUrl] = useState('');
  return (
    <Modal title="Projetos do portfólio" eyebrow="Cada projeto entregue (com link) vale +120 XP e conta para os cargos" onClose={onClose}>
      <form style={{ display: 'grid', gap: 8, marginBottom: 14 }} onSubmit={(e) => { e.preventDefault(); if (title.trim() && safeUrl(url)) { addProject(title.trim(), url.trim()); setTitle(''); setUrl(''); sfx('success'); } }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nome do projeto (ex.: ConverFlow)" />
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/… ou link do deploy" />
        <button className="btn primary" disabled={!title.trim() || !safeUrl(url)}>Registrar entrega</button>
      </form>
      <p className="small muted">Requisitos do doc: README completo, prints, link funcionando e, em pelo menos um, testes. Sugestões fora de apostas: ConverFlow, painel de tráfego Meta Ads, OfferSpy, app de receitas.</p>
      <div style={{ display: 'grid', gap: 6 }}>{s.projects.map((p) => (
        <div key={p.id} className="box row" style={{ justifyContent: 'space-between' }}>
          <div><b>{p.title}</b><div className="small"><a href={safeUrl(p.url) ?? '#'} target="_blank" rel="noreferrer">{p.url}</a></div></div>
          <button className="btn ghost small" onClick={() => removeProject(p.id)}>Remover</button>
        </div>
      ))}</div>
    </Modal>
  );
}

// ------------------------------------------------------------------ quarto
export function PlannerPanel({ open, onClose }: { open: Open; onClose: () => void }) {
  const s = useGame((x) => x);
  const { day, finishedToday } = currentDay(s);
  const ms = missionsForDay(s, day);
  const sch = schedule(s);
  const w = weekOf(day);
  return (
    <Modal title={finishedToday ? 'Dia concluído! 🎉' : `Plano de hoje · dia ${day + 1}`} eyebrow={`Semana ${w.n} de 24 · ${w.title}`} onClose={onClose}>
      {finishedToday && (
        <div className="box" style={{ marginBottom: 12 }}>
          <p style={{ margin: '0 0 8px' }}>Você concluiu as missões obrigatórias do dia {day + 1}. Amanhã o dia {day + 2} abre sozinho.</p>
          {day + 1 < TOTAL_DAYS && <button className="btn primary" onClick={() => advanceDay()}>Adiantar: começar o dia {day + 2} agora</button>}
        </div>
      )}
      <div style={{ display: 'grid', gap: 6, marginBottom: 14 }}>{ms.map((m) => (
        <div key={m.id} className={`mission ${m.done ? 'done' : ''}`}>
          <span className="time">{m.time}</span>
          <span><span className="t">{m.title}</span><span className="sub"><RoomPill id={m.room} /> {m.minutes} min {m.mandatory ? '' : '· complementar'}</span></span>
          <span className="row" style={{ flexWrap: 'nowrap' }}>
            {!m.done && !finishedToday && <button className="btn ghost small" title="Mover para o próximo dia do plano" onClick={() => deferMission(m, day)}>Adiar</button>}
            <span className={`check ${m.done ? 'on' : ''}`}>{m.done ? '✓' : ''}</span>
          </span>
        </div>
      ))}</div>
      <div className="grid2">
        <label className="small">Horário de início dos estudos<input type="time" value={s.profile.studyStart} onChange={(e) => e.target.value && setProfile({ studyStart: e.target.value })} /></label>
        <div className="box small"><b className={sch.diff >= 0 ? 'ahead' : 'behind'}>{sch.diff >= 0 ? `${sch.diff} dia(s) adiantado` : `${-sch.diff} dia(s) atrasado`}</b><div className="muted">Término previsto em {fmtDate(sch.projectedEnd)}. Atrasos só empurram a data final — nada se perde.</div></div>
      </div>
      <h3 style={{ marginTop: 16 }}>Os 6 meses</h3>
      <div style={{ display: 'grid', gap: 6 }}>{MONTHS.map((mo) => {
        const first = WEEKS.findIndex((x) => x.month === mo.n) * DAYS_PER_WEEK, len = WEEKS.filter((x) => x.month === mo.n).length * DAYS_PER_WEEK;
        const pct = Math.max(0, Math.min(100, ((sch.open - first) / len) * 100));
        return <div key={mo.n} className="box"><div className="row" style={{ justifyContent: 'space-between' }}><b>Mês {mo.n} — {mo.title}</b><span className="small muted">{Math.round(pct)}%</span></div><div className="small muted" style={{ margin: '2px 0 6px' }}>{mo.goal}</div><Bar value={pct} kind="mint" /></div>;
      })}</div>
      <div className="box" style={{ marginTop: 6 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><b>Fase 2 — Avançado (semanas 25 a 48)</b><button className="btn small" onClick={() => open({ kind: 'courses' })}>Ver trilha</button></div>
        <div className="small muted">React avançado, GraphQL, React Native, Next.js, CS50 Web, System Design, CS50 AI e AWS — o caminho de júnior até os cargos avançados do Campus.</div>
      </div>
      <div className="row" style={{ marginTop: 14 }}><button className="btn ghost" onClick={() => open({ kind: 'settings' })}>Ajustes e backup</button></div>
    </Modal>
  );
}

// ------------------------------------------------------------------ guarda-roupa / onboarding
const SKINS = ['#f3d2b3', '#e0a979', '#c68642', '#8d5a3b', '#5c3a24'];
const HAIRS = ['#2b1d14', '#5a3a22', '#c9a35a', '#1b1b1b', '#b5462c', '#7aa2ff', '#e9e9f2'];
const SHIRTS = ['#4f7cff', '#ff5d73', '#3ee6a8', '#ffd54a', '#c59bff', '#e9e9f2', '#2b2f3a'];
const PANTS = ['#2b2f3a', '#3a4a6b', '#5a4632', '#1b1b1b', '#6b6f7a'];

function AppearanceEditor({ a, onChange }: { a: Appearance; onChange: (a: Appearance) => void }) {
  const sw = (list: string[], key: keyof Appearance) => <div className="swatches">{list.map((c) => <button key={c} type="button" aria-label={c} className={`sw ${a[key] === c ? 'on' : ''}`} style={{ background: c }} onClick={() => onChange({ ...a, [key]: c })} />)}</div>;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div><div className="small muted">Pele</div>{sw(SKINS, 'skin')}</div>
      <div><div className="small muted">Cabelo</div>{sw(HAIRS, 'hair')}</div>
      <div><div className="small muted">Estilo</div><div className="row">{(['Curto', 'Longo', 'Volumoso'] as const).map((l, i) => <button key={l} type="button" className={`btn ${a.hairStyle === i ? 'primary' : 'ghost'}`} onClick={() => onChange({ ...a, hairStyle: i as 0 | 1 | 2 })}>{l}</button>)}</div></div>
      <div><div className="small muted">Camiseta</div>{sw(SHIRTS, 'shirt')}</div>
      <div><div className="small muted">Calça</div>{sw(PANTS, 'pants')}</div>
    </div>
  );
}

export function WardrobePanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const set = (p: Partial<GameState['profile']>) => { setProfile(p); bus.emit('appearance'); };
  return (
    <Modal title="Guarda-roupa" eyebrow="Recompensas cosméticas desbloqueadas por cargo e conquistas" onClose={onClose}>
      <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
        <div className="box" style={{ display: 'grid', placeItems: 'center', padding: 20 }}><Avatar a={s.profile.appearance} eq={s.profile.equipped} size={3} /></div>
        <div style={{ flex: '1 1 300px' }}><AppearanceEditor a={s.profile.appearance} onChange={(appearance) => set({ appearance })} /></div>
      </div>
      <h3 style={{ marginTop: 16 }}>Acessórios</h3>
      <div className="grid2">{COSMETICS.map((c) => {
        const ok = cosmeticUnlocked(s, c.unlock); const on = s.profile.equipped[c.slot] === c.id;
        const [k, v] = c.unlock.split(':');
        return (
          <button key={c.id} className={`ach ${ok ? 'on' : ''}`} disabled={!ok} style={{ textAlign: 'left', outline: on ? '2px solid var(--gold)' : undefined }} onClick={() => set({ equipped: { ...s.profile.equipped, [c.slot]: on ? undefined : c.id } })}>
            <div className="medal" style={{ background: ok ? c.color : undefined }}>{ok ? '' : '🔒'}</div>
            <div><b>{c.name}</b><div className="small muted">{ok ? (on ? 'Equipado · clique para tirar' : 'Clique para equipar') : k === 'rank' ? `Cargo ${RANKS[Number(v) - 1].title}` : `Conquista: ${ACHIEVEMENTS.find((a) => a.id === v)?.title}`}</div></div>
          </button>
        );
      })}</div>
    </Modal>
  );
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const s = getState();
  const [name, setName] = useState(s.profile.name);
  const [a, setA] = useState(s.profile.appearance);
  const [start, setStart] = useState(s.profile.studyStart);
  const [date, setDate] = useState(s.profile.startDate);
  const [step, setStep] = useState(0);
  return (
    <div className="overlay">
      <section className="modal" style={{ width: 'min(640px,100%)' }}>
        <header><h2><span className="eyebrow">Matrícula no Campus Dev</span>{step === 0 ? 'Crie seu personagem' : 'Sua rotina de estudos'}</h2></header>
        <div className="body">
          {step === 0 ? (
            <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
              <div className="box" style={{ display: 'grid', placeItems: 'center', padding: 20 }}><Avatar a={a} eq={{}} size={3} /></div>
              <div style={{ flex: '1 1 280px', display: 'grid', gap: 10 }}>
                <label className="small">Nome<input value={name} onChange={(e) => setName(e.target.value)} /></label>
                <AppearanceEditor a={a} onChange={setA} />
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              <p style={{ margin: 0 }}>Seu cronograma de 6 meses virou <b>120 dias de missões</b> (dias úteis), 2 h por dia: 1h10 de curso, 30 min de prática/portfólio e 20 min de inglês.</p>
              <div className="grid2">
                <label className="small">Início do plano<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
                <label className="small">Horário de estudo<input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
              </div>
              <div className="box small">
                <b>Controles</b>
                <div>WASD ou setas para andar · <b>E</b> para interagir · siga a <span style={{ color: 'var(--gold)' }}>seta dourada</span> até a sala da próxima missão · Esc fecha janelas.</div>
              </div>
            </div>
          )}
        </div>
        <div style={{ padding: '12px 20px', borderTop: '1px solid var(--line)' }} className="row">
          {step === 1 && <button className="btn ghost" onClick={() => setStep(0)}>Voltar</button>}
          <span style={{ flex: 1 }} />
          {step === 0 ? <button className="btn primary" disabled={!name.trim()} onClick={() => setStep(1)}>Continuar</button>
            : <button className="btn primary" onClick={() => { setProfile({ name: name.trim(), appearance: a, studyStart: start || '19:00', startDate: date || todayISO(), onboarded: true }); bus.emit('appearance'); onDone(); }}>Entrar no campus</button>}
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ ajustes
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const s = useGame((x) => x);
  const [imp, setImp] = useState('');
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState(false);
  const json = JSON.stringify(s);
  return (
    <Modal title="Ajustes" onClose={onClose}>
      <div className="grid2">
        <div className="box"><h3>Som</h3><button className={`btn ${s.settings.sound ? 'primary' : ''}`} onClick={() => setSettings({ sound: !s.settings.sound })}>{s.settings.sound ? 'Efeitos ligados' : 'Efeitos desligados'}</button></div>
        <div className="box"><h3>Dia e noite</h3><div className="row">{(['auto', 'day', 'night'] as const).map((m) => <button key={m} className={`btn ${s.settings.dayNight === m ? 'primary' : 'ghost'}`} onClick={() => setSettings({ dayNight: m })}>{m === 'auto' ? 'Pelo relógio' : m === 'day' ? 'Dia' : 'Noite'}</button>)}</div></div>
      </div>
      <AccountBox />
      <div className="box" style={{ marginTop: 12 }}>
        <h3>Salvamento</h3>
        <p className="small muted" style={{ marginTop: 0 }}>Seu progresso é salvo automaticamente em: <b style={{ color: 'var(--ink)' }}>{storageName()}</b>{storageName() !== 'Este navegador' ? ' (e uma cópia neste navegador)' : ''}. Último salvamento: {s.savedAt ? fmtDateTime(s.savedAt) : '—'}.</p>
        <div className="row"><button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(json); setMsg('Backup copiado. Cole num arquivo .json.'); } catch { setMsg('Não consegui copiar; selecione o texto abaixo.'); setImp(json); } }}>Copiar backup (JSON)</button></div>
        <textarea style={{ marginTop: 10, minHeight: 80, fontFamily: 'var(--mono)', fontSize: 12 }} value={imp} onChange={(e) => setImp(e.target.value)} placeholder="Cole um backup aqui para restaurar" />
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn" disabled={!imp.trim()} onClick={() => { try { const v = JSON.parse(imp); if (v?.version !== 1 || !v.profile) throw 0; update((d) => Object.assign(d, v), { silent: true }); bus.emit('appearance'); setMsg('Backup restaurado.'); } catch { setMsg('Esse texto não é um backup válido do Campus Dev.'); } }}>Restaurar backup</button>
          {!confirm ? <button className="btn ghost" onClick={() => setConfirm(true)}>Zerar progresso…</button>
            : <button className="btn" style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={() => { resetAll(); setConfirm(false); setMsg('Progresso zerado.'); }}>Confirmar: apagar tudo</button>}
        </div>
        {msg && <p className="small" style={{ marginBottom: 0 }}>{msg}</p>}
      </div>
      <p className="small muted">Sequência atual: {streak(s)} dia(s). Fins de semana não quebram a sequência.</p>
    </Modal>
  );
}

function AccountBox() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { getSession().then((x) => setEmail(x?.user.email ?? null)); }, []);
  if (!supabase || inClaude()) return null;
  return (
    <div className="box" style={{ marginTop: 12 }}>
      <h3>Conta</h3>
      {email ? (
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="small">Conectado como <b>{email}</b>. Seu progresso sincroniza entre computador e celular.</span>
          <button className="btn ghost" onClick={async () => { await signOut(); location.reload(); }}>Sair</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          <p className="small muted" style={{ margin: 0 }}>Entre para salvar na nuvem e usar a mentora Ada. O progresso deste navegador vai junto.</p>
          <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={async (e) => { e.preventDefault(); try { await signInWithEmail(input.trim()); setMsg('Enviamos um link de acesso para o seu e-mail.'); } catch { setMsg('Não consegui enviar o link. Confira o e-mail.'); } }}>
            <input type="email" value={input} onChange={(e) => setInput(e.target.value)} placeholder="seu@email.com" required />
            <button className="btn primary">Receber link</button>
          </form>
          <button className="btn" onClick={() => signInWithGoogle().catch(() => setMsg('Login com Google ainda não foi ativado no Supabase.'))}>Entrar com Google</button>
          {msg && <p className="small" style={{ margin: 0 }}>{msg}</p>}
        </div>
      )}
      {email === undefined && <span className="small muted">Verificando…</span>}
    </div>
  );
}

export function HelpPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Como jogar" onClose={onClose}>
      <div className="grid2 small">
        <div className="box"><h3>Movimento</h3>WASD ou setas. No celular, use o direcional e o botão E.</div>
        <div className="box"><h3>Interagir</h3><b>E</b> ou espaço perto de computadores, quadros, estantes e da mentora Ada.</div>
        <div className="box"><h3>Missões</h3>Clique numa missão no painel para a seta dourada te guiar até a sala certa.</div>
        <div className="box"><h3>Evolução</h3>XP vem de evidências: testes aprovados, revisões e projetos com link. Cargos exigem habilidades.</div>
        <div className="box"><h3>Atalhos</h3>M missões · C cursos · K habilidades · N anotações · P pomodoro · F foco · Esc fecha.</div>
        <div className="box"><h3>Salas</h3>{ROOMS.map((r) => r.name).join(' · ')}</div>
      </div>
    </Modal>
  );
}

export { RoomPill };
