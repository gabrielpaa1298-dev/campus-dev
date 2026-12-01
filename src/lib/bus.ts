type Handler = (payload: any) => void;
const handlers = new Map<string, Set<Handler>>();
/** eventos de estado: quem se inscreve depois recebe o último valor imediatamente */
const STICKY = new Set(['target', 'modal']);
const last = new Map<string, unknown>();

/** Barramento simples entre o motor do jogo (Phaser) e a interface (React). */
export const bus = {
  on(evt: string, h: Handler) {
    if (!handlers.has(evt)) handlers.set(evt, new Set());
    handlers.get(evt)!.add(h);
    if (STICKY.has(evt) && last.has(evt)) h(last.get(evt));
    return () => handlers.get(evt)!.delete(h);
  },
  emit(evt: string, payload?: unknown) {
    if (STICKY.has(evt)) last.set(evt, payload);
    handlers.get(evt)?.forEach((h) => h(payload));
  },
};
