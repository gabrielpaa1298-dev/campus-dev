import { useGame, completeGuideStep, undoGuideStep } from '../state/store';
import { currentDay, weekOf } from '../state/plan';
import { nextStep, upcoming, lastDone, queue, stepDone } from '../state/guide';
import { sfx } from '../lib/sound';

/**
 * Uma coisa por vez: mostra só a próxima tarefa dos cursos,
 * com o link certo, como fazer e o botão "Feito".
 */
export function GuideCard({ compact, onOpenFull, onCatalog }: { compact?: boolean; onOpenFull?: () => void; onCatalog?: () => void }) {
  const s = useGame((x) => x);
  const curWeek = weekOf(currentDay(s).day).n;
  const { step, ahead } = nextStep(s, curWeek);
  const prev = lastDone(s);
  const q = queue();
  const doneCount = q.filter((g) => stepDone(s, g)).length;

  if (!step) return <div className="guide-card"><b>Trilha de cursos concluída. 🎓</b></div>;

  const inModule = q.filter((g) => g.courseId === step.courseId && g.moduleId === step.moduleId);
  const posInModule = inModule.filter((g) => stepDone(s, g)).length + 1;
  const next = upcoming(s, step, compact ? 1 : 3);

  const done = () => { completeGuideStep(step.courseId, step.moduleId, step.idx, step.total); sfx('xp'); };

  if (compact) return (
    <div className="guide-card compact">
      <div className="small muted">Agora no curso · {step.courseName}</div>
      <button className="guide-title" onClick={onOpenFull}>{step.title}</button>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        {step.url && <a className="btn small" href={step.url} target="_blank" rel="noreferrer">Abrir ↗</a>}
        <button className="btn mint small" onClick={done}>✓ Feito</button>
        <button className="btn ghost small" onClick={onOpenFull}>Como fazer</button>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {ahead && <div className="guide">Tudo desta semana está feito. Este passo é da semana {step.week} — está adiantando. 🚀</div>}
      <div className="guide-card big">
        <div className="small muted">{step.courseName} · {step.moduleTitle} · passo {posInModule} de {step.total}</div>
        <div className="guide-big-title">{step.title}</div>
        {step.how && <p style={{ margin: 0 }}>{step.how}</p>}
        <div className="row">
          {step.url && <a className="btn" href={step.url} target="_blank" rel="noreferrer">1. Abrir ↗</a>}
          <button className="btn primary" onClick={done}>{step.url ? '2. ' : ''}✓ Fiz, próximo passo</button>
        </div>
        <div className="small muted">Só aperte “Fiz” depois de fazer de verdade. Ao terminar todos os passos do módulo, você ganha +20 XP.</div>
      </div>
      {next.length > 0 && (
        <div>
          <div className="small muted" style={{ marginBottom: 6 }}>Depois disso:</div>
          <ol className="list-clean">
            {next.map((g) => <li key={g.key} className="small" style={{ padding: '6px 10px', borderRadius: 8, background: '#13111b', color: 'var(--muted)' }}>{g.title} <span style={{ opacity: 0.7 }}>· {g.courseName}</span></li>)}
          </ol>
        </div>
      )}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="small muted">Semana {step.week}: {q.filter((g) => g.week === step.week && stepDone(s, g)).length} de {q.filter((g) => g.week === step.week).length} passos feitos · trilha toda: {Math.round((doneCount / q.length) * 100)}%</span>
        <span className="row">
          {prev && <button className="btn ghost small" onClick={() => undoGuideStep(prev.courseId, prev.moduleId, prev.idx)}>↶ Desfazer “{prev.title.slice(0, 28)}{prev.title.length > 28 ? '…' : ''}”</button>}
          {onCatalog && <button className="btn ghost small" onClick={onCatalog}>Ver todos os cursos</button>}
        </span>
      </div>
    </div>
  );
}
