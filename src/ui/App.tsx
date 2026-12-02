import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type Phaser from 'phaser';
import { startGame } from '../game/Game';
import { bus } from '../lib/bus';
import { sfx } from '../lib/sound';
import { useGame, useReady, pomodoroDone, setPomodoroConfig } from '../state/store';
import { currentDay, missionsForDay, rankInfo, schedule, streak, weekOf, monthOf } from '../state/plan';
import { roomById, ROOMS, type RoomId } from '../data/rooms';
import { TOTAL_DAYS, DAYS_PER_WEEK, WEEKS } from '../data/curriculum';
import { roomRects, MAP_W, MAP_H } from '../game/map';
import { TILE } from '../game/textures';
import type { Mission } from '../state/types';
import { Bar, Avatar, Modal } from './common';
import * as P from './panels';
import { SkillTree } from './SkillTree';
import { MentorChat, ExerciseGenerator } from './Mentor';
import { GuideCard } from './Guide';

const ACTION_PANEL: Record<string, (room: RoomId) => P.Panel> = {
  missions: (room) => ({ kind: 'room', room }),
  planner: () => ({ kind: 'planner' }), wardrobe: () => ({ kind: 'wardrobe' }), courses: () => ({ kind: 'courses' }),
  agenda: () => ({ kind: 'agenda' }), library: () => ({ kind: 'library' }), notes: () => ({ kind: 'notes' }),
  challenges: () => ({ kind: 'challenges' }), projects: () => ({ kind: 'projects' }), review: (room) => ({ kind: 'room', room }),
  mentor: () => ({ kind: 'mentor' }), 'mentor-ex': () => ({ kind: 'mentor-ex' }), trophies: () => ({ kind: 'trophies' }),
  skills: () => ({ kind: 'skills' }), rank: () => ({ kind: 'rank' }), reports: () => ({ kind: 'reports' }),
};

const actionsFor = (m: Mission) => (m.room === 'revisao' ? ['review'] : ['missions']);

export function App() {
  const ready = useReady();
  const s = useGame((x) => x);
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<Phaser.Game | null>(null);
  const [stack, setStack] = useState<P.Panel[]>([]);
  const [room, setRoom] = useState<RoomId | null>(null);
  const [banner, setBanner] = useState<RoomId | null>(null);
  const [toasts, setToasts] = useState<{ id: number; kind: string; text: string }[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [focus, setFocus] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(true);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const open = useCallback((p: P.Panel) => setStack((st) => [...st, p]), []);
  const close = useCallback(() => setStack((st) => st.slice(0, -1)), []);
  const modalOpen = stack.length > 0 || !s.profile.onboarded;

  // jogo
  useEffect(() => {
    if (!ready || game.current) return;
    document.getElementById('boot')?.remove();
    game.current = startGame(host.current!);
    (window as unknown as { __campus?: Phaser.Game }).__campus = game.current;
  }, [ready]);
  useEffect(() => { bus.emit('modal', modalOpen); }, [modalOpen]);

  // eventos do jogo
  useEffect(() => {
    let bt: ReturnType<typeof setTimeout>;
    const offs = [
      bus.on('interact', ({ action, room: r }: { action: string; room: RoomId }) => { const f = ACTION_PANEL[action]; if (f) open(f(r)); }),
      bus.on('room', (r: RoomId | null) => { setRoom(r); if (r) { setBanner(r); clearTimeout(bt); bt = setTimeout(() => setBanner(null), 2600); } }),
      bus.on('toast', (t: { kind: string; text: string }) => {
        const id = Math.random();
        setToasts((ts) => [...ts.slice(-3), { id, ...t }]);
        if (t.kind === 'achievement' || t.kind === 'rank') sfx('success');
        setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), t.kind === 'rank' ? 6000 : 3800);
      }),
    ];
    const iv = setInterval(() => {
      const sc = game.current?.scene.getScene('campus') as unknown as { player?: { x: number; y: number } } | undefined;
      if (sc?.player) setPos({ x: sc.player.x, y: sc.player.y });
    }, 250);
    return () => { offs.forEach((o) => o()); clearInterval(iv); };
  }, [open, modalOpen]);

  // dia atual e alvo da seta-guia
  const { day, finishedToday } = currentDay(s);
  const missions = useMemo(() => missionsForDay(s, day), [s, day]);
  const target = missions.find((m) => m.id === targetId && !m.done) ?? missions.find((m) => !m.done && m.mandatory) ?? missions.find((m) => !m.done);
  useEffect(() => { bus.emit('target', target && !finishedToday ? { room: target.room, actions: actionsFor(target) } : null); }, [target?.id, finishedToday]); // eslint-disable-line react-hooks/exhaustive-deps

  // pomodoro
  const [pomo, setPomo] = useState<{ phase: 'work' | 'break'; end: number; paused?: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!pomo || pomo.paused) return;
    if (now >= pomo.end) {
      sfx('bell');
      if (pomo.phase === 'work') { pomodoroDone(s.pomodoro.work); setPomo({ phase: 'break', end: Date.now() + s.pomodoro.brk * 60000 }); }
      else { bus.emit('toast', { kind: 'info', text: 'Pausa encerrada. Bora para o próximo bloco!' }); setPomo(null); }
    }
  }, [now, pomo, s.pomodoro]);
  const pomoLeft = pomo ? Math.max(0, Math.round(((pomo.paused ?? pomo.end) - (pomo.paused ? 0 : now)) / 1000)) : s.pomodoro.work * 60;
  const mmss = `${String(Math.floor(pomoLeft / 60)).padStart(2, '0')}:${String(pomoLeft % 60).padStart(2, '0')}`;
  const togglePomo = () => {
    if (!pomo) setPomo({ phase: 'work', end: Date.now() + s.pomodoro.work * 60000 });
    else if (pomo.paused) setPomo({ ...pomo, end: Date.now() + pomo.paused * 1000, paused: undefined });
    else setPomo({ ...pomo, paused: Math.round((pomo.end - Date.now()) / 1000) });
  };

  // atalhos
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (modalOpen || (e.target as HTMLElement).closest('input,textarea,select,.cm-editor')) return;
      const map: Record<string, () => void> = { m: () => setTrackerOpen((v) => !v), k: () => open({ kind: 'skills' }), n: () => open({ kind: 'notes' }), p: togglePomo, f: () => setFocus((v) => !v), h: () => open({ kind: 'help' }), c: () => open({ kind: 'guide' }) };
      map[e.key.toLowerCase()]?.();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  if (!ready) return null;
  const ri = rankInfo(s);
  const sch = schedule(s);
  const w = weekOf(day);
  const mo = monthOf(day);
  const st = streak(s);
  const weekStart = (w.n - 1) * DAYS_PER_WEEK;
  const weekPct = ((Math.min(sch.open, weekStart + DAYS_PER_WEEK) - weekStart) / DAYS_PER_WEEK) * 100;
  const monthFirst = WEEKS.findIndex((x) => x.month === mo.n) * DAYS_PER_WEEK;
  const monthLen = WEEKS.filter((x) => x.month === mo.n).length * DAYS_PER_WEEK;
  const monthPct = ((sch.open - monthFirst) / monthLen) * 100;
  const mandatory = missions.filter((m) => m.mandatory);
  const dayPct = (mandatory.filter((m) => m.done).length / Math.max(1, mandatory.length)) * 100;
  const dateStr = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

  const top = stack[stack.length - 1];
  const panel = top && renderPanel(top, open, close);

  return (
    <>
      <div className="game" ref={host} />
      {focus && <div className="focus-dim" />}
      <div className="hud" style={{ opacity: focus ? 0 : 1, pointerEvents: focus ? 'none' : undefined }}>
        <div className="glass card-profile">
          <button className="avatar" onClick={() => open({ kind: 'wardrobe' })} aria-label="Guarda-roupa"><Avatar a={s.profile.appearance} eq={s.profile.equipped} /></button>
          <div style={{ flex: 1 }}>
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}><span className="pname">{s.profile.name} · Nv {ri.level}</span><span className="streak" title="Dias seguidos estudando">🔥 {st}</span></div>
            <button className="prank" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => open({ kind: 'rank' })}>{ri.rank.title}</button>
            <Bar value={(ri.into / ri.need) * 100} />
            <div className="meta"><span>{ri.into}/{ri.need} XP</span><span>{s.xp} XP total</span></div>
          </div>
        </div>

        <div className="glass card-date">
          <b>Dia {day + 1} de {TOTAL_DAYS} · Semana {w.n} · Mês {mo.n}</b>
          <small style={{ textTransform: 'capitalize' }}>{dateStr} · <span className={sch.diff >= 0 ? 'ahead' : 'behind'}>{sch.diff > 0 ? `${sch.diff} dia(s) adiantado` : sch.diff === 0 ? 'em dia' : `${-sch.diff} dia(s) atrasado`}</span></small>
        </div>

        {banner && <div className="glass roomBanner" key={banner}><b style={{ color: roomById(banner).accent }}>{roomById(banner).name}</b><small>{roomById(banner).purpose}</small></div>}

        <aside className="glass tracker">
          <header>
            <h2>{finishedToday ? 'Dia concluído 🎉' : 'Missões de hoje'}</h2>
            <button className="btn ghost small" onClick={() => setTrackerOpen((v) => !v)} aria-expanded={trackerOpen}>{trackerOpen ? 'Recolher' : 'Abrir'}</button>
          </header>
          {trackerOpen && (
            <>
              <GuideCard compact onOpenFull={() => open({ kind: 'guide' })} />
              {target && !finishedToday && (
                <div className="guide">
                  <span>{room === target.room ? <>Você chegou. Interaja (<b>E</b>) com um objeto brilhando.</> : <>Siga a seta até <b>{roomById(target.room).name}</b>.</>}</span>
                </div>
              )}
              {finishedToday && <div className="guide"><span>Tudo feito por hoje. Amanhã abre o dia {day + 2}.</span><button className="btn small" onClick={() => open({ kind: 'planner' })}>Adiantar</button></div>}
              <div className="list">
                {missions.map((m) => (
                  <button key={m.id} className={`mission ${m.done ? 'done' : ''} ${target?.id === m.id && !finishedToday ? 'active' : ''}`}
                    onClick={() => { if (m.done) return; setTargetId(m.id); if (room === m.room) open(m.completion === 'challenge' ? { kind: 'challenge', id: m.challengeId!, minutes: m.minutes } : m.completion === 'quiz' ? { kind: 'quiz', missionId: m.id } : { kind: 'activity', mission: m }); }}>
                    <span className="time">{m.time}</span>
                    <span><span className="t">{m.title}</span><span className="sub"><P.RoomPill id={m.room} /><span>{m.minutes} min</span>{!m.mandatory && <span>· extra</span>}{m.movedIn && <span>· adiada</span>}</span></span>
                    <span className={`check ${m.done ? 'on' : ''}`}>{m.done ? '✓' : ''}</span>
                  </button>
                ))}
                {s.agenda.filter((a) => !a.done && a.date <= new Date().toISOString().slice(0, 10)).map((a) => (
                  <button key={a.id} className="mission" onClick={() => open({ kind: 'agenda' })}><span className="time">Fac.</span><span><span className="t">{a.title}</span><span className="sub"><P.RoomPill id="faculdade" /> {a.kind}</span></span><span className="check" /></button>
                ))}
              </div>
              <div className="progress3">
                <label><span>Hoje</span><Bar value={dayPct} kind="mint" /><span>{Math.round(dayPct)}%</span></label>
                <label><span>Semana {w.n}</span><Bar value={weekPct} /><span>{Math.round(weekPct)}%</span></label>
                <label><span>Mês {mo.n}</span><Bar value={monthPct} kind="violet" /><span>{Math.round(monthPct)}%</span></label>
              </div>
            </>
          )}
        </aside>

        <Minimap pos={pos} target={target && !finishedToday ? target.room : null} />

        <nav className="glass dock" aria-label="Ferramentas">
          <button onClick={togglePomo} className={pomo ? 'on' : ''} title="Pomodoro (P)"><span className="pomo-mini">{mmss}</span><span>{!pomo ? 'Pomodoro' : pomo.paused ? 'Pausado' : pomo.phase === 'work' ? 'Foco' : 'Pausa'}</span></button>
          <button onClick={() => setFocus(true)} title="Modo foco (F)"><span className="ico">◎</span><span>Foco <kbd>F</kbd></span></button>
          <button onClick={() => open({ kind: 'planner' })}><span className="ico">☰</span><span>Plano</span></button>
          <button onClick={() => open({ kind: 'guide' })}><span className="ico">▶</span><span>Próximo <kbd>C</kbd></span></button>
          <button onClick={() => open({ kind: 'courses' })}><span className="ico">🎓</span><span>Cursos</span></button>
          <button onClick={() => open({ kind: 'skills' })}><span className="ico">✦</span><span>Skills <kbd>K</kbd></span></button>
          <button onClick={() => open({ kind: 'notes' })}><span className="ico">✎</span><span>Notas <kbd>N</kbd></span></button>
          <button onClick={() => open({ kind: 'mentor' })}><span className="ico">◆</span><span>Ada</span></button>
          <button onClick={() => open({ kind: 'reports' })}><span className="ico">▤</span><span>Relatório</span></button>
          <button onClick={() => open({ kind: 'settings' })}><span className="ico">⚙</span><span>Ajustes</span></button>
          <button onClick={() => open({ kind: 'help' })}><span className="ico">?</span><span>Ajuda</span></button>
        </nav>
      </div>

      {focus && (
        <div className="glass focus-card">
          <div className="small muted">{pomo?.phase === 'break' ? 'Pausa' : 'Modo foco'}</div>
          <div className="big">{mmss}</div>
          {target && <p style={{ margin: '10px 0 14px' }}>{target.title}</p>}
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary" onClick={togglePomo}>{!pomo ? 'Começar' : pomo.paused ? 'Continuar' : 'Pausar'}</button>
            {pomo && <button className="btn ghost" onClick={() => setPomo(null)}>Parar</button>}
            <button className="btn ghost" onClick={() => setFocus(false)}>Sair do foco</button>
          </div>
          {!pomo && (
            <div className="row small muted" style={{ justifyContent: 'center', marginTop: 12 }}>
              {[[25, 5], [50, 10], [70, 10]].map(([a, b]) => <button key={a} className={`btn ghost small ${s.pomodoro.work === a ? 'on' : ''}`} style={{ borderColor: s.pomodoro.work === a ? 'var(--gold)' : undefined }} onClick={() => setPomodoroConfig(a, b)}>{a}/{b}</button>)}
            </div>
          )}
        </div>
      )}

      <TouchControls />
      <div className="toasts">{toasts.map((t) => <div key={t.id} className={`glass toast ${t.kind}`}>{t.text}</div>)}</div>
      {panel}
      {!s.profile.onboarded && <P.Onboarding onDone={() => open({ kind: 'help' })} />}
    </>
  );
}

function renderPanel(p: P.Panel, open: (p: P.Panel) => void, close: () => void) {
  switch (p.kind) {
    case 'room': return <P.RoomPanel room={p.room} open={open} onClose={close} />;
    case 'activity': return <P.ActivityPanel mission={p.mission} open={open} onClose={close} />;
    case 'challenge': return <P.ChallengePanel id={p.id} minutes={p.minutes} open={open} onClose={close} />;
    case 'challenges': return <P.ChallengesList open={open} onClose={close} />;
    case 'quiz': return <P.ReviewPanel missionId={p.missionId} onClose={close} />;
    case 'review': return <P.ReviewPanel onClose={close} />;
    case 'trophies': return <P.TrophiesPanel onClose={close} />;
    case 'rank': return <P.RankPanel onClose={close} />;
    case 'reports': return <P.ReportsPanel onClose={close} />;
    case 'agenda': return <P.AgendaPanel onClose={close} />;
    case 'notes': return <P.NotesPanel onClose={close} />;
    case 'library': return <P.LibraryPanel onClose={close} />;
    case 'guide': return <Modal title="Próximo passo" eyebrow="Uma coisa de cada vez — faça, marque e siga" onClose={close}><GuideCard onCatalog={() => open({ kind: 'courses' })} /></Modal>;
    case 'courses': return <P.CoursesPanel onClose={close} focus={'focus' in p ? p.focus : undefined} focusModule={'focusModule' in p ? p.focusModule : undefined} />;
    case 'projects': return <P.ProjectsPanel onClose={close} />;
    case 'planner': return <P.PlannerPanel open={open} onClose={close} />;
    case 'wardrobe': return <P.WardrobePanel onClose={close} />;
    case 'settings': return <P.SettingsPanel onClose={close} />;
    case 'help': return <P.HelpPanel onClose={close} />;
    case 'skills': return <Modal wide title="Árvore de habilidades" eyebrow="Organizada pelo seu cronograma · clique numa habilidade" onClose={close}><SkillTree /></Modal>;
    case 'mentor': return <Modal title="Mentora Ada" eyebrow="Laboratório de IA · ela conhece seu cronograma e seu progresso" onClose={close}><MentorChat seed={'seed' in p ? p.seed : undefined} /></Modal>;
    case 'mentor-ex': return <Modal wide title="Exercício personalizado" eyebrow="Gerado pela Ada para o seu momento" onClose={close}><ExerciseGenerator onAskMentor={(seed) => open({ kind: 'mentor', seed })} /></Modal>;
  }
}

function Minimap({ pos, target }: { pos: { x: number; y: number } | null; target: RoomId | null }) {
  const W = MAP_W, H = MAP_H;
  return (
    <div className="glass minimap" aria-label="Mapa do campus">
      <svg viewBox={`0 0 ${W} ${H}`}>
        <rect x={2} y={2} width={W - 4} height={H - 4} rx={1.5} fill="#2a2636" />
        {roomRects.map((r) => {
          const def = ROOMS[r.index];
          const short = ['Quarto', 'Cursos', 'Faculdade', 'Biblioteca', 'Código', 'Projetos', 'Revisão', 'IA', 'Troféus'][r.index];
          return (
            <g key={r.id}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={0.8} fill={def.floorA} stroke={target === r.id ? '#ffd54a' : def.wall} strokeWidth={target === r.id ? 0.9 : 0.5} />
              <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 1} textAnchor="middle" fontSize={3.4} fill="#fff" fontFamily="Inter, sans-serif">{short}</text>
            </g>
          );
        })}
        {pos && <circle cx={pos.x / TILE} cy={pos.y / TILE} r={1.3} fill="#ffd54a" stroke="#1a1420" strokeWidth={0.4} />}
      </svg>
    </div>
  );
}

function TouchControls() {
  const pad = useRef<HTMLDivElement>(null);
  const [k, setK] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent) => {
    const r = pad.current!.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    setK({ x, y }); bus.emit('touch-dir', { x, y });
  };
  const end = () => { setK({ x: 0, y: 0 }); bus.emit('touch-dir', { x: 0, y: 0 }); };
  return (
    <>
      <div className="touchpad"><div className="pad" ref={pad} onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => e.buttons && move(e)} onPointerUp={end} onPointerCancel={end}>
        <div className="knob" style={{ transform: `translate(${k.x * 40}px, ${k.y * 40}px)` }} />
      </div></div>
      <button className="touch-e" onClick={() => bus.emit('touch-interact')}>E</button>
    </>
  );
}

export default App;
