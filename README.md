# Campus Dev 🎓🕹️

Uma universidade virtual em pixel art que transforma um cronograma real de 6 meses — **de iniciante a desenvolvedor Full Stack JavaScript/TypeScript** — num RPG jogável. Você anda pelo campus, entra nas salas, interage com computadores e quadros e cumpre as missões do dia. Seu personagem evolui conforme você aprende de verdade.

> Projeto pessoal de Gabriel Araújo, feito para usar todos os dias durante a própria formação como programador.

## O que já funciona

| Área | Detalhes |
|---|---|
| **Mundo 2D** | Campus top-down com 9 salas (quarto, cursos, faculdade, biblioteca, programação, projetos, revisão, IA, conquistas), corredores, colisão, câmera que segue o personagem e minimapa. Toda a pixel art é desenhada por código. |
| **Personagem** | WASD/setas, animação de caminhada em 4 direções, **E** para interagir, personalização (pele, cabelo, roupas) e acessórios desbloqueáveis. Controles por toque no celular. |
| **Cronograma** | 24 semanas × 5 dias = 120 dias de missões, com horários (1h10 curso, 30 min prática/portfólio, 20 min inglês), sala certa para cada atividade e uma **seta-guia** até ela. |
| **Reorganização** | Adiar uma missão a move para o próximo dia do plano; atrasos só empurram a data final prevista. |
| **Editor de código** | CodeMirror 6 com destaque de sintaxe; **24 desafios com testes automáticos que rodam de verdade** num Web Worker isolado, com tempo limite contra laços infinitos. Rascunhos e tentativas são salvos. |
| **Gamificação** | XP, níveis, 8 cargos (Iniciante → Arquiteto de software) que exigem **competências demonstradas**, 18 conquistas, sequência de dias, revisão com repetição espaçada. |
| **Árvore de habilidades** | 25 habilidades com pré-requisitos, critério de domínio e percentual calculado a partir de evidências (aulas, desafios aprovados, acertos). |
| **Mentora Ada (IA)** | NPC que conhece seu cronograma, progresso e erros; tira dúvidas sem entregar a resposta, gera exercícios personalizados com testes e propõe ajustes no plano que **você aprova**. |
| **Produtividade** | Pomodoro, modo foco, calendário acadêmico (provas/trabalhos), anotações, registro de horas, relatórios dos últimos 14 dias e histórico. |
| **Atmosfera** | Dia e noite pelo relógio, iluminação dinâmica (luzes recortando a escuridão), animações ambientes, efeitos sonoros sintetizados opcionais. |
| **Persistência** | Salva automaticamente. Backup/restauração em JSON. |

## Rodando localmente

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes do cronograma e da progressão
npm run build      # site estático em dist/ (Vercel, Netlify, GitHub Pages)
```

Localmente o progresso fica no `localStorage`. A mentora Ada precisa do runtime do Claude (versão publicada como artifact) ou de um back-end próprio — veja [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Publicar como site (Vercel + Supabase)

1. **Supabase**: crie um projeto, abra *SQL Editor* e rode `supabase/schema.sql`. Em *Authentication → URL Configuration*, coloque a URL do site em *Site URL*.
2. **Chave da IA**: crie uma chave em console.anthropic.com.
3. **Vercel**: importe o repositório do GitHub (framework *Vite*) e cadastre as variáveis de `.env.example`.
4. **Domínio**: em *Settings → Domains* na Vercel, adicione o domínio e configure o DNS que ela indicar.

A rota `api/mentor.ts` guarda a chave no servidor e só responde a alunos logados.

## Stack

- **TypeScript + React 18** — interface (HUD, painéis, editor)
- **Phaser 3** — motor 2D (tilemap, física arcade, câmera, animações, render texture para a iluminação)
- **CodeMirror 6** — editor de código
- **Vite** — build (com modo `single` que gera um único HTML)
- **Vitest** — testes

Escolhas e próximos passos estão em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Estrutura

```
src/
  data/        cronograma, desafios, questões, habilidades, salas, cargos e conquistas
  state/       tipos, regras do plano (missões, adiamentos, progresso), store e persistência
  game/        Phaser: cena do campus, mapa, pixel art procedural
  ui/          React: HUD, painéis, editor de código, árvore de habilidades, mentora
  lib/         barramento jogo↔UI, executor de testes isolado, cliente da mentora, sons
tests/         testes unitários
```

## Controles

`WASD`/setas andar · `E`/espaço interagir · `M` missões · `K` habilidades · `N` anotações · `P` pomodoro · `F` foco · `H` ajuda · `Esc` fecha janelas
