import { useState } from 'react';
import { SKILLS } from '../data/skills';
import { CHALLENGES } from '../data/challenges';
import { WEEKS } from '../data/curriculum';
import { useGame } from '../state/store';
import { skillProgress } from '../state/plan';
import { Bar } from './common';

const BRANCH_COLOR: Record<string, string> = { Fundamentos: '#c59bff', Ferramentas: '#ff9f43', 'Front-end': '#7aa2ff', 'Back-end': '#3ee6a8', IA: '#4fd8ff', Carreira: '#ffd54a' };
const CW = 138, RH = 76, PAD = 36, NODE = 30;

export function SkillTree() {
  const s = useGame((x) => x);
  const prog = skillProgress(s);
  const [sel, setSel] = useState(SKILLS[0].id);
  const cols = Math.max(...SKILLS.map((k) => k.x)) + 1, rows = Math.max(...SKILLS.map((k) => k.y)) + 1;
  const W = cols * CW + PAD * 2, H = rows * RH + PAD * 2 - 20;
  const pos = (id: string) => { const k = SKILLS.find((x) => x.id === id)!; return { x: PAD + k.x * CW + 30, y: PAD + k.y * RH }; };
  const unlocked = (id: string) => SKILLS.find((k) => k.id === id)!.prereqs.every((p) => prog[p] >= 50);
  const k = SKILLS.find((x) => x.id === sel)!;
  const weeks = WEEKS.filter((w) => w.skills.includes(k.id));
  const chs = CHALLENGES.filter((c) => c.skill === k.id);

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="tree">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Árvore de habilidades">
          {SKILLS.flatMap((n) => n.prereqs.map((p) => {
            const a = pos(p), b = pos(n.id); const on = prog[p] >= 50;
            return <path key={`${p}-${n.id}`} d={`M${a.x + NODE} ${a.y} C ${a.x + NODE + 50} ${a.y}, ${b.x - NODE - 50} ${b.y}, ${b.x - NODE} ${b.y}`} fill="none" stroke={on ? '#ffd54a' : '#3a3452'} strokeWidth={on ? 2.5 : 1.5} strokeDasharray={on ? '' : '4 4'} />;
          }))}
          {SKILLS.map((n) => {
            const { x, y } = pos(n.id); const p = prog[n.id]; const c = BRANCH_COLOR[n.branch]; const open = unlocked(n.id);
            const R = NODE - 4, circ = 2 * Math.PI * R;
            return (
              <g key={n.id} className="skill-node" onClick={() => setSel(n.id)} opacity={open ? 1 : 0.45} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSel(n.id)}>
                <rect x={x - NODE + 4} y={y - NODE + 4} width={(NODE - 4) * 2} height={(NODE - 4) * 2} rx={8} fill={p >= 100 ? c : '#1b1726'} stroke={sel === n.id ? '#fff' : c} strokeWidth={sel === n.id ? 3 : 1.5} />
                <circle cx={x} cy={y} r={R - 6} fill="none" stroke="#2a2538" strokeWidth={4} />
                <circle cx={x} cy={y} r={R - 6} fill="none" stroke={c} strokeWidth={4} strokeDasharray={`${(p / 100) * circ * ((R - 6) / R)} 999`} transform={`rotate(-90 ${x} ${y})`} strokeLinecap="round" />
                <text x={x} y={y + 5} textAnchor="middle" fontSize="13" fill={p >= 100 ? '#1a1420' : '#fff'}>{p}</text>
                <text x={x} y={y + NODE + 14} textAnchor="middle" fontSize="12.5" fill="#d9d3e6">{n.name}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="grid2">
        <div className="box">
          <div className="row" style={{ justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>{k.name}</h3><span className="tag" style={{ background: BRANCH_COLOR[k.branch], color: '#1a1420' }}>{k.branch}</span></div>
          <div style={{ margin: '10px 0 6px' }}><Bar value={prog[k.id]} /></div>
          <p className="small" style={{ margin: '6px 0' }}><b>Critério de domínio:</b> {k.mastery}</p>
          <p className="small muted" style={{ margin: 0 }}>Pré-requisitos: {k.prereqs.length ? k.prereqs.map((p) => `${SKILLS.find((x) => x.id === p)?.name} (${prog[p]}%)`).join(', ') : 'nenhum'} · desbloqueia com 50% em cada pré-requisito.</p>
        </div>
        <div className="box small">
          <h3>Como evoluir</h3>
          <p style={{ margin: '0 0 6px' }}>O percentual vem de evidências: aulas concluídas (40%), desafios com testes aprovados (35%) e acertos na revisão (25%).</p>
          {weeks.length > 0 && <p style={{ margin: '0 0 6px' }}><b>Semanas:</b> {weeks.map((w) => `${w.n} · ${w.title}`).join(' / ')}</p>}
          {chs.length > 0 && <p style={{ margin: 0 }}><b>Desafios:</b> {chs.map((c) => `${s.challenges[c.id]?.passed ? '✓' : '○'} ${c.title}`).join(' · ')}</p>}
        </div>
      </div>
    </div>
  );
}
