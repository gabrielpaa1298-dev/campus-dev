/**
 * Executa o código do aluno num Web Worker isolado (sem acesso ao DOM, à página ou ao armazenamento),
 * com tempo limite. Se o código travar (laço infinito), o worker é encerrado.
 */
export interface TestResult { name: string; pass: boolean; error?: string }
export interface RunResult { results: TestResult[]; logs: string[]; error?: string; ms: number }

const WORKER_SRC = `
const logs = [];
const fmt = (v) => { try { return typeof v === 'string' ? v : JSON.stringify(v); } catch { return String(v); } };
console.log = (...a) => { if (logs.length < 200) logs.push(a.map(fmt).join(' ')); };
console.error = console.warn = console.info = console.log;
self.fetch = undefined; self.XMLHttpRequest = undefined; self.importScripts = undefined; self.WebSocket = undefined;
const deepEq = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEq(a[k], b[k]));
};
self.onmessage = async (e) => {
  const { code, tests } = e.data;
  const results = [];
  const t0 = performance.now();
  for (const t of tests) {
    try {
      const eq = (a, b) => { if (!deepEq(a, b)) throw new Error('esperado ' + fmt(b) + ', recebido ' + fmt(a)); };
      const ok = (c) => { if (!c) throw new Error('condição não atendida'); };
      const fn = new Function('eq', 'ok', '__src', '"use strict";\\n' + code + '\\nreturn (async () => {\\n' + t.code + '\\n})();');
      await fn(eq, ok, code);
      results.push({ name: t.name, pass: true });
    } catch (err) {
      results.push({ name: t.name, pass: false, error: (err && err.message) || String(err) });
    }
  }
  self.postMessage({ results, logs, ms: Math.round(performance.now() - t0) });
};`;

let url: string | null = null;

export function runTests(code: string, tests: { name: string; code: string }[], timeoutMs = 4000): Promise<RunResult> {
  url ??= URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
  return new Promise((resolve) => {
    const w = new Worker(url!);
    const timer = setTimeout(() => {
      w.terminate();
      resolve({ results: tests.map((t) => ({ name: t.name, pass: false, error: 'tempo esgotado' })), logs: [], error: `Tempo limite de ${timeoutMs / 1000}s excedido — talvez um laço infinito?`, ms: timeoutMs });
    }, timeoutMs);
    w.onmessage = (e) => { clearTimeout(timer); w.terminate(); resolve(e.data); };
    w.onerror = (e) => { clearTimeout(timer); w.terminate(); resolve({ results: tests.map((t) => ({ name: t.name, pass: false, error: e.message })), logs: [], error: e.message, ms: 0 }); };
    w.postMessage({ code, tests });
  });
}
