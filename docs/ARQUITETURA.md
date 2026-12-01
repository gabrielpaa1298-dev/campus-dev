# Arquitetura

## Decisões

| Pedido | Decisão | Por quê |
|---|---|---|
| Next.js + TypeScript | **Vite + React + TypeScript** | O Campus é um app de uma página só com um jogo em canvas; não há SEO nem rotas de servidor. Vite dá build mais rápido, bundle menor e gera um HTML único para publicar. Migrar para Next.js depois é simples (o app vira um Client Component) se surgir um back-end próprio. |
| Phaser 3 | **Phaser 3.80** | Tilemap, física arcade, câmera e animações prontos; maduro e estável. |
| Tiled Map Editor | **Mapa gerado por código** (`src/game/map.ts`) | Salas, portas e mobília ficam versionadas e testáveis. Para desenhar no Tiled, exporte JSON e troque `buildGrid()` por `this.make.tilemap({ key })`. |
| Tailwind CSS | **CSS próprio com variáveis** (`src/styles.css`) | A interface tem identidade forte e poucos componentes; um arquivo de CSS é menor e mais legível do que classes utilitárias aqui. |
| Supabase + PostgreSQL | **Camada `StorageAdapter`** com dois adaptadores prontos (artifact do Claude e `localStorage`) | O Supabase entra como um terceiro adaptador sem mexer no resto (esquema abaixo). |
| Monaco Editor | **CodeMirror 6** | Monaco pesa ~5 MB e depende de workers por CDN; CodeMirror é modular, leve e funciona dentro de um HTML único. |
| API de IA | **Capacidade `sample` do Claude** na versão publicada | Sem chave exposta no navegador. Fora do Claude, crie um endpoint no back-end (abaixo). |

## Fluxo de dados

```
React (HUD, painéis) ──bus──▶ Phaser (CampusScene)
        ▲                          │
        │ useGame()                │ 'interact', 'room'
        │                          ▼
   store.ts ◀── ações (completeMission, submitChallenge, …)
        │
   persistence.ts ──▶ Claude db (por usuário)  +  localStorage (cache)
```

- **`state/plan.ts`** é a regra de negócio pura: gera as missões de cada dia a partir do cronograma, aplica adiamentos, calcula o dia atual, o atraso, o progresso das habilidades e o cargo. Tudo testado em `tests/plan.test.ts`.
- **`lib/runner.ts`** executa o código do aluno num Web Worker criado a partir de um Blob, sem `fetch`, DOM ou armazenamento, com tempo limite (o worker é encerrado se travar).
- **XP vem de evidências**: desafios aprovados pelos testes valem mais que aulas marcadas; projetos exigem link; cargos exigem percentuais de habilidade, desafios e projetos.

## Supabase (próximo passo)

```sql
create table public.campus_state (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.campus_state enable row level security;
create policy "dono lê" on public.campus_state for select using (auth.uid() = user_id);
create policy "dono grava" on public.campus_state for insert with check (auth.uid() = user_id);
create policy "dono atualiza" on public.campus_state for update using (auth.uid() = user_id);
```

Adaptador (em `persistence.ts`):

```ts
export const supabaseAdapter = (sb: SupabaseClient, userId: string): StorageAdapter => ({
  name: 'Supabase',
  async load() {
    const { data } = await sb.from('campus_state').select('state').eq('user_id', userId).maybeSingle();
    return (data?.state as GameState) ?? null;
  },
  async save(s) { await sb.from('campus_state').upsert({ user_id: userId, state: s, updated_at: new Date().toISOString() }); },
});
```

## Mentora fora do Claude

Crie um endpoint (ex.: `/api/mentor` numa função serverless) que recebe `{ history, context }`, chama a API de IA com a chave guardada no servidor e devolve o texto. Em `lib/mentor.ts`, troque `getSample()` por um `fetch` para esse endpoint. Nunca coloque a chave no front-end.

## Roadmap

- [ ] Adaptador Supabase + login
- [ ] TypeScript nos desafios (transpilar com `typescript` carregado sob demanda)
- [ ] Integração com GitHub (listar commits do dia como evidência)
- [ ] Mapa no Tiled com mais decoração e salas desbloqueáveis
- [ ] Trilhas sonoras ambiente por sala
