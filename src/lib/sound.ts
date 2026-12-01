import { getState } from '../state/store';

let ctx: AudioContext | null = null;

/** Efeitos sonoros sintetizados (sem arquivos de áudio). Desligados por padrão. */
export function sfx(kind: 'click' | 'xp' | 'door' | 'success' | 'fail' | 'bell') {
  if (!getState().settings.sound) return;
  try {
    ctx ??= new AudioContext();
    const notes: Record<string, number[]> = {
      click: [660], xp: [523, 784], door: [220, 180], success: [523, 659, 784, 1046], fail: [300, 220], bell: [880, 660, 880],
    };
    notes[kind].forEach((f, i) => {
      const o = ctx!.createOscillator(); const g = ctx!.createGain();
      o.type = kind === 'door' ? 'triangle' : 'square';
      o.frequency.value = f;
      const t = ctx!.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.14);
    });
  } catch { /* áudio indisponível */ }
}
