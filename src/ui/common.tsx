import { useEffect, useRef, type ReactNode } from 'react';
import { drawCharacter } from '../game/textures';
import type { Appearance } from '../state/types';

export function Modal({ title, eyebrow, onClose, children, wide, footer }: { title: ReactNode; eyebrow?: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
        <header>
          <h2>{eyebrow && <span className="eyebrow">{eyebrow}</span>}{title}</h2>
          <button className="x" onClick={onClose} aria-label="Fechar">×</button>
        </header>
        <div className="body">{children}</div>
        {footer && <div style={{ padding: '12px 20px', borderTop: '1px solid var(--line)' }}>{footer}</div>}
      </section>
    </div>
  );
}

export const Bar = ({ value, kind = '' }: { value: number; kind?: string }) => (
  <div className={`bar ${kind}`}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
);

export function Avatar({ a, eq, size = 1 }: { a: Appearance; eq: { hat?: string; glasses?: string; top?: string }; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const src = drawCharacter(a, eq);
    const c = ref.current!; const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, 32, 48, 0, 0, 32, 48);
  }, [a, eq]);
  return <canvas ref={ref} width={32} height={48} style={{ width: 32 * size, height: 48 * size }} />;
}

export const fmtDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const safeUrl = (u: string) => (/^https:\/\//i.test(u.trim()) ? u.trim() : null);
