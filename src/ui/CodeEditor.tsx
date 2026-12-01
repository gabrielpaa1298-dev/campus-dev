import { useEffect, useRef, useState } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import { runTests, type RunResult } from '../lib/runner';
import { sfx } from '../lib/sound';
import { bus } from '../lib/bus';
import { getState, saveDraft, submitChallenge, update } from '../state/store';
import type { Challenge } from '../data/challenges';
import { skillById } from '../data/skills';

export interface EditorTask extends Omit<Challenge, 'skill' | 'difficulty'> { skill?: string; difficulty?: 1 | 2 | 3; generated?: boolean }

export function CodeEditor({ task, minutes = 30, onAskMentor }: { task: EditorTask; minutes?: number; onAskMentor?: (msg: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [res, setRes] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const saved = !task.generated ? getState().challenges[task.id] : undefined;
  const [passed, setPassed] = useState(!!saved?.passed);
  const passedRef = useRef(passed);

  const run = async () => {
    const code = view.current!.state.doc.toString();
    setRunning(true);
    const r = await runTests(code, task.tests);
    setRunning(false); setRes(r);
    const ok = r.results.length > 0 && r.results.every((t) => t.pass);
    if (task.generated) {
      if (ok && !passedRef.current) update((d) => { d.xp += 20; d.log.unshift({ at: new Date().toISOString(), text: `Exercício da Ada: ${task.title}`, xp: 20 }); });
      if (ok) bus.emit('toast', { kind: 'xp', text: '+20 XP · exercício personalizado aprovado' });
    } else submitChallenge(task.id, code, ok, minutes);
    if (ok) { passedRef.current = true; setPassed(true); sfx('success'); } else sfx('fail');
  };

  useEffect(() => {
    const doc = saved?.code ?? task.starter;
    let t: ReturnType<typeof setTimeout>;
    view.current = new EditorView({
      doc,
      parent: host.current!,
      extensions: [
        basicSetup, javascript(), oneDark,
        keymap.of([{ key: 'Mod-Enter', run: () => { run(); return true; } }]),
        EditorView.updateListener.of((u) => {
          if (!u.docChanged || task.generated) return;
          clearTimeout(t); t = setTimeout(() => saveDraft(task.id, u.state.doc.toString()), 800);
        }),
      ],
    });
    view.current.focus();
    return () => { clearTimeout(t); view.current?.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id]);

  const failing = res?.results.filter((r) => !r.pass) ?? [];
  const reset = () => view.current!.dispatch({ changes: { from: 0, to: view.current!.state.doc.length, insert: task.starter } });

  return (
    <div className="editor-wrap">
      <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        <div className="row">
          {passed ? <span className="tag ok">Aprovado</span> : <span className="tag warn">Pendente</span>}
          {task.skill && <span className="tag">{skillById(task.skill)?.name}</span>}
          {task.difficulty && <span className="tag">{'★'.repeat(task.difficulty)}</span>}
          {saved && <span className="small muted">{saved.attempts} tentativa(s)</span>}
        </div>
        <p style={{ margin: 0 }}>{task.statement}</p>
        <div className="box">
          <h3>Testes ({task.tests.length})</h3>
          <div className="results">
            {task.tests.map((t) => {
              const r = res?.results.find((x) => x.name === t.name);
              return (
                <div key={t.name} className={`res ${r ? (r.pass ? 'pass' : 'fail') : ''}`}>
                  <span>{r ? (r.pass ? '✓' : '✗') : '·'}</span>
                  <span>{t.name}{r?.error && <code>{r.error}</code>}</span>
                </div>
              );
            })}
          </div>
          {res?.error && <p className="small" style={{ color: 'var(--red)' }}>{res.error}</p>}
          {res && <p className="small muted" style={{ marginBottom: 0 }}>{res.results.filter((r) => r.pass).length}/{res.results.length} passaram · {res.ms} ms · executado num Web Worker isolado</p>}
        </div>
        {res && res.logs.length > 0 && <div><div className="small muted">console.log</div><div className="console">{res.logs.join('\n')}</div></div>}
        <div className="row">
          <button className="btn ghost" onClick={() => setShowHint((v) => !v)}>{showHint ? 'Esconder dica' : 'Ver dica'}</button>
          <button className="btn ghost" onClick={reset}>Recomeçar</button>
          {onAskMentor && (
            <button className="btn ghost" onClick={() => onAskMentor(`Estou no desafio "${task.title}". Enunciado: ${task.statement}\n\nMeu código:\n\`\`\`js\n${view.current!.state.doc.toString()}\n\`\`\`\n${failing.length ? `Testes falhando: ${failing.map((f) => `${f.name} (${f.error})`).join('; ')}` : 'Ainda não rodei os testes.'}\n\nMe dê uma dica sem entregar a solução.`)}>
              Pedir dica à Ada
            </button>
          )}
        </div>
        {showHint && <div className="box small">{task.hint}</div>}
      </div>
      <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
        <div className="cm-host" ref={host} />
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="small muted">⌘/Ctrl + Enter para rodar</span>
          <button className="btn primary" onClick={run} disabled={running}>{running ? 'Rodando…' : 'Rodar testes'}</button>
        </div>
      </div>
    </div>
  );
}
