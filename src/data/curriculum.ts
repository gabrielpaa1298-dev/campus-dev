import type { RoomId } from './rooms';

/**
 * Cronograma de 6 meses (doc "Cronograma para virar Programador Full Stack")
 * convertido em 24 semanas x 5 dias de estudo = 120 dias de plano.
 * Rotina diária do doc: 1h10 de curso, 30 min de prática/portfólio, 20 min de inglês.
 */

export interface Link { label: string; url: string }

export interface WeekDef {
  n: number;
  month: number;
  title: string;
  room: RoomId;
  skills: string[];
  objectives: string[];
  lessons: [string, string, string, string, string];
  links: Link[];
  /** entrega semanal no Laboratório de projetos */
  project: string;
  /** leitura em inglês da semana (Biblioteca) */
  english: string;
  /** desafios de código da semana (Sala de programação) */
  challenges: string[];
  /** estudo complementar no Laboratório de IA */
  ai: string;
}

export const MONTHS = [
  { n: 1, title: 'Fundamentos', goal: 'CS50, lógica, algoritmos, Git e GitHub todo dia' },
  { n: 2, title: 'JavaScript e TypeScript', goal: 'JS a fundo, TypeScript e Full Stack Open partes 0 a 2' },
  { n: 3, title: 'Front-end com React', goal: 'React, hooks, APIs e Full Stack Open partes 3 a 5' },
  { n: 4, title: 'Back-end e qualidade', goal: 'Node, REST, SQL/PostgreSQL, autenticação e testes' },
  { n: 5, title: 'Deploy e portfólio', goal: 'Docker, CI/CD e 3 projetos caprichados' },
  { n: 6, title: 'Busca de vaga', goal: 'LinkedIn, currículo, LeetCode e 5 a 10 candidaturas por semana' },
];

const CS50: Link = { label: 'CS50x (Harvard) — aulas e problem sets', url: 'https://cs50.harvard.edu/x/' };
const GITBOOK: Link = { label: 'Pro Git em português', url: 'https://git-scm.com/book/pt-br/v2' };
const FSO = (p: number): Link => ({ label: `Full Stack Open — parte ${p}`, url: `https://fullstackopen.com/en/part${p}` });
const MDN: Link = { label: 'MDN — Guia de JavaScript', url: 'https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Guide' };
const JSINFO: Link = { label: 'javascript.info', url: 'https://javascript.info/' };
const CEV: Link = { label: 'Curso em Vídeo (reforço em português)', url: 'https://www.cursoemvideo.com/' };
const ROCKET: Link = { label: 'Rocketseat (reforço em português)', url: 'https://www.rocketseat.com.br/' };

export const WEEKS: WeekDef[] = [
  // ---------------- Mês 1 — Fundamentos ----------------
  { n: 1, month: 1, title: 'CS50 semana 0 — o que é computação', room: 'faculdade', skills: ['logica', 'git'],
    objectives: ['Entender binário, ASCII e como o computador representa dados', 'Escrever algoritmos em pseudocódigo', 'Fazer o primeiro commit e publicar no GitHub'],
    lessons: ['Aula 0: computação e representação de dados', 'Algoritmos e pseudocódigo', 'Scratch: eventos, condições e laços', 'Problem Set 0 (Scratch)', 'Git: instalar, configurar e primeiro commit'],
    links: [CS50, GITBOOK], project: 'Criar o repositório "estudos-cs50" no GitHub com um README', english: 'CS50 Lecture 0 notes', challenges: ['parOuImpar', 'fizzBuzz'], ai: 'Use IA como tutor: peça explicações e dicas, nunca a resposta pronta' },
  { n: 2, month: 1, title: 'CS50 semana 1 — C e lógica', room: 'faculdade', skills: ['logica'],
    objectives: ['Usar variáveis, tipos e operadores', 'Dominar if/else e laços', 'Quebrar problemas em funções'],
    lessons: ['Aula 1: variáveis e tipos', 'Condicionais', 'Laços (for, while)', 'Funções e escopo', 'Problem Set 1 (Mario e Cash)'],
    links: [CS50, CEV], project: 'Subir as soluções do Problem Set 1 com um commit por exercício', english: 'CS50 Lecture 1 notes', challenges: ['maiorDoArray'], ai: 'Peça à IA para explicar um erro de compilação linha por linha' },
  { n: 3, month: 1, title: 'CS50 semanas 2 e 3 — arrays e algoritmos', room: 'faculdade', skills: ['algoritmos'],
    objectives: ['Manipular arrays e strings', 'Implementar busca linear e binária', 'Comparar ordenações pelo Big O'],
    lessons: ['Arrays e strings', 'Busca linear e binária', 'Bubble sort e selection sort', 'Merge sort e recursão', 'Notação Big O'],
    links: [CS50, { label: 'VisuAlgo — ordenações animadas', url: 'https://visualgo.net/en/sorting' }], project: 'README explicando, com suas palavras, cada algoritmo que você implementou', english: 'Big O notation (freeCodeCamp)', challenges: ['buscaBinaria', 'bubbleSort'], ai: 'Peça à IA 3 exercícios de busca binária com dificuldade crescente' },
  { n: 4, month: 1, title: 'Estruturas de dados e GitHub', room: 'faculdade', skills: ['estruturas', 'github'],
    objectives: ['Saber quando usar pilha, fila, lista e hash', 'Trabalhar com branches e pull requests', 'Escrever um README profissional'],
    lessons: ['Memória e ponteiros (visão geral)', 'Listas, pilhas e filas', 'Tabelas hash', 'GitHub: branches e pull requests', 'Revisão do mês 1'],
    links: [CS50, { label: 'GitHub Skills (cursos interativos)', url: 'https://skills.github.com/' }], project: 'Abrir e fazer merge de um pull request no seu próprio repositório', english: 'GitHub Docs: About pull requests', challenges: ['contarCaracteres', 'Pilha', 'temDuplicados'], ai: 'Peça à IA para revisar o seu README e sugerir melhorias' },

  // ---------------- Mês 2 — JavaScript e TypeScript ----------------
  { n: 5, month: 2, title: 'JavaScript — fundamentos', room: 'programacao', skills: ['js'],
    objectives: ['Usar let/const, tipos e operadores', 'Dominar map, filter e reduce', 'Organizar código em módulos'],
    lessons: ['Tipos, variáveis e operadores', 'Funções, arrow functions e escopo', 'Arrays: map, filter, reduce', 'Objetos e desestruturação', 'Módulos (import/export)'],
    links: [MDN, JSINFO], project: 'Mini app de lista de compras em JS puro (repositório novo)', english: 'MDN: Array.prototype.reduce()', challenges: ['somaDosPares', 'agruparPor'], ai: 'Peça à IA para comparar for com map/filter/reduce em um exemplo seu' },
  { n: 6, month: 2, title: 'JavaScript — a fundo', room: 'programacao', skills: ['js'],
    objectives: ['Entender closures e this', 'Manipular o DOM e eventos', 'Tratar erros com try/catch'],
    lessons: ['Closures', 'this, classes e protótipos', 'DOM e eventos', 'Erros e try/catch', 'Finalizar o mini app'],
    links: [JSINFO, MDN], project: 'Publicar o mini app no GitHub Pages', english: 'javascript.info: Closure', challenges: ['contador'], ai: 'Peça à IA para criar um quiz sobre closures' },
  { n: 7, month: 2, title: 'JavaScript assíncrono', room: 'programacao', skills: ['async', 'apis'],
    objectives: ['Explicar o event loop', 'Usar promises e async/await', 'Consumir uma API com fetch'],
    lessons: ['Event loop', 'Callbacks e promises', 'async/await', 'fetch e JSON', 'Tratamento de erros assíncronos'],
    links: [JSINFO, { label: 'MDN — Usando Fetch', url: 'https://developer.mozilla.org/pt-BR/docs/Web/API/Fetch_API/Using_Fetch' }], project: 'Mini app que consome uma API pública (clima, CEP ou filmes)', english: 'MDN: Using promises', challenges: ['esperar', 'buscarTodos'], ai: 'Chame uma API pública com fetch e peça à IA para revisar o tratamento de erro' },
  { n: 8, month: 2, title: 'TypeScript e Full Stack Open 0–2', room: 'cursos', skills: ['ts', 'react'],
    objectives: ['Tipar funções e objetos', 'Usar interfaces e generics', 'Concluir as partes 0 a 2 do Full Stack Open'],
    lessons: ['TypeScript: tipos básicos e interfaces', 'TypeScript: generics e utilitários', 'Full Stack Open — parte 0', 'Full Stack Open — parte 1', 'Full Stack Open — parte 2'],
    links: [{ label: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/handbook/intro.html' }, FSO(0), FSO(1), FSO(2)], project: 'Converter o mini app de API para TypeScript', english: 'TypeScript Handbook: Everyday Types', challenges: ['debounce'], ai: 'Peça à IA para explicar um erro de tipo do TypeScript' },

  // ---------------- Mês 3 — React ----------------
  { n: 9, month: 3, title: 'React — componentes e estado', room: 'cursos', skills: ['react'],
    objectives: ['Criar componentes com props', 'Gerenciar estado com useState', 'Fazer formulários controlados'],
    lessons: ['Componentes e props', 'useState e eventos', 'Renderização de listas e keys', 'Formulários controlados', 'Estilização de componentes'],
    links: [{ label: 'react.dev — Learn', url: 'https://react.dev/learn' }, ROCKET], project: 'Refatorar um projeto seu para componentes React', english: 'react.dev: Thinking in React', challenges: ['reducerTarefas'], ai: 'Peça à IA para revisar a divisão de componentes do seu projeto' },
  { n: 10, month: 3, title: 'Hooks e consumo de APIs', room: 'cursos', skills: ['hooks', 'apis'],
    objectives: ['Usar useEffect sem loops infinitos', 'Criar hooks próprios', 'Tratar loading e erro'],
    lessons: ['useEffect', 'Hooks customizados', 'Context API', 'useReducer', 'Loading, erro e vazio'],
    links: [{ label: 'react.dev — Escape hatches', url: 'https://react.dev/learn/escape-hatches' }], project: 'Adicionar estados de loading/erro e um hook próprio ao projeto', english: 'react.dev: You Might Not Need an Effect', challenges: ['statusHttp'], ai: 'Integre uma chamada de IA (via back-end) num componente de teste' },
  { n: 11, month: 3, title: 'Full Stack Open 3 — servidor', room: 'cursos', skills: ['node', 'rest'],
    objectives: ['Criar um servidor Express', 'Expor uma API REST', 'Publicar o back-end'],
    lessons: ['Node e Express', 'Rotas REST', 'Middlewares', 'Banco de dados na nuvem', 'Lint e boas práticas'],
    links: [FSO(3)], project: 'API REST do seu projeto com Express', english: 'Express docs: Routing', challenges: ['paginar'], ai: 'Peça à IA para revisar o design das suas rotas' },
  { n: 12, month: 3, title: 'Full Stack Open 4–5 — testes e login', room: 'cursos', skills: ['testes', 'auth', 'react'],
    objectives: ['Escrever testes de back-end', 'Autenticar com token', 'Testar componentes React'],
    lessons: ['Testes de back-end', 'Autenticação por token', 'Login no front-end', 'Testes de componentes React', 'Refatorar projeto próprio com boas práticas'],
    links: [FSO(4), FSO(5)], project: 'Refatoração do projeto próprio com testes (meta do mês 3)', english: 'Vitest: Getting Started', challenges: ['decodificarJwt'], ai: 'Peça à IA casos de teste que você esqueceu' },

  // ---------------- Mês 4 — Back-end e qualidade ----------------
  { n: 13, month: 4, title: 'Node.js a fundo', room: 'programacao', skills: ['node'],
    objectives: ['Entender módulos e npm', 'Usar fs e path', 'Estruturar uma API com middlewares'],
    lessons: ['Módulos e npm', 'fs, path e variáveis de ambiente', 'Servidor HTTP nativo', 'Express: rotas e middlewares', 'Organização em camadas'],
    links: [{ label: 'Node.js — Learn', url: 'https://nodejs.org/en/learn' }], project: 'Estruturar a API do projeto em camadas (rotas, serviços, dados)', english: 'Node.js Learn: Introduction', challenges: ['validarEmail'], ai: 'Script Node que chama uma API de IA lendo a chave do .env' },
  { n: 14, month: 4, title: 'APIs REST profissionais', room: 'programacao', skills: ['rest'],
    objectives: ['Desenhar rotas e status corretos', 'Validar entrada com Zod', 'Documentar a API'],
    lessons: ['Design de rotas', 'Status HTTP', 'Validação com Zod', 'CRUD completo', 'Documentação da API'],
    links: [{ label: 'MDN — Códigos de status HTTP', url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Status' }, { label: 'Zod', url: 'https://zod.dev/' }], project: 'CRUD completo e documentado no projeto', english: 'MDN: HTTP response status codes', challenges: [], ai: 'Peça à IA para gerar a documentação a partir das suas rotas e revise' },
  { n: 15, month: 4, title: 'SQL e PostgreSQL', room: 'programacao', skills: ['sql'],
    objectives: ['Consultar com SELECT, WHERE e JOIN', 'Agrupar com GROUP BY', 'Modelar tabelas normalizadas'],
    lessons: ['SELECT e WHERE', 'JOINs', 'GROUP BY e agregações', 'Modelagem e normalização', 'Integrar Node + Postgres (pg ou Prisma)'],
    links: [{ label: 'SQLBolt (exercícios interativos)', url: 'https://sqlbolt.com/' }, { label: 'Tutorial do PostgreSQL', url: 'https://www.postgresql.org/docs/current/tutorial.html' }], project: 'Trocar o banco do projeto para PostgreSQL', english: 'PostgreSQL Tutorial: Joins', challenges: ['agruparContar'], ai: 'Peça à IA para revisar a modelagem das suas tabelas' },
  { n: 16, month: 4, title: 'Autenticação e testes', room: 'programacao', skills: ['auth', 'testes', 'seguranca'],
    objectives: ['Guardar senhas com hash', 'Proteger rotas', 'Escrever testes unitários e de integração'],
    lessons: ['Hash de senha (bcrypt)', 'JWT vs sessões', 'Rotas protegidas', 'Testes unitários com Vitest', 'Testes de integração da API'],
    links: [{ label: 'Vitest', url: 'https://vitest.dev/guide/' }, { label: 'OWASP — Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html' }], project: 'Login + testes no projeto (o que mais diferencia um júnior)', english: 'OWASP Authentication Cheat Sheet', challenges: ['escaparHtml'], ai: 'Peça à IA para procurar falhas de segurança no seu login' },

  // ---------------- Mês 5 — Deploy e portfólio ----------------
  { n: 17, month: 5, title: 'Docker', room: 'projetos', skills: ['docker', 'seguranca'],
    objectives: ['Entender containers', 'Escrever um Dockerfile', 'Subir app + banco com compose'],
    lessons: ['Containers vs máquinas virtuais', 'Dockerfile', 'docker compose com Postgres', 'Variáveis de ambiente e segredos', 'OWASP Top 10 (visão geral)'],
    links: [{ label: 'Docker — Get started', url: 'https://docs.docker.com/get-started/' }, { label: 'OWASP Top 10', url: 'https://owasp.org/www-project-top-ten/' }], project: 'docker-compose.yml do projeto funcionando', english: 'Docker docs: Get started', challenges: [], ai: 'Peça à IA para revisar seu Dockerfile' },
  { n: 18, month: 5, title: 'CI/CD e deploy', room: 'projetos', skills: ['cicd'],
    objectives: ['Rodar testes no GitHub Actions', 'Publicar front e back', 'Configurar domínio e HTTPS'],
    lessons: ['GitHub Actions', 'Testes no CI', 'Deploy do front-end (Vercel)', 'Deploy do back-end', 'Domínio e HTTPS'],
    links: [{ label: 'GitHub Actions', url: 'https://docs.github.com/en/actions' }], project: 'Pipeline que testa e publica o projeto a cada push', english: 'GitHub Actions: Quickstart', challenges: [], ai: 'Automação: GitHub Action que comenta um resumo no pull request' },
  { n: 19, month: 5, title: 'Projeto de portfólio 1', room: 'projetos', skills: ['portfolio'],
    objectives: ['Planejar antes de codar', 'Entregar full stack com login', 'README com prints e link'],
    lessons: ['Planejamento e escopo', 'Back-end', 'Front-end', 'Testes', 'Deploy e README'],
    links: [{ label: 'Como escrever um bom README', url: 'https://www.makeareadme.com/' }], project: 'Projeto 1 no ar, com README, prints e link', english: 'Make a README', challenges: [], ai: 'Adicione um recurso de IA útil ao projeto (opcional)' },
  { n: 20, month: 5, title: 'Projetos de portfólio 2 e 3', room: 'projetos', skills: ['portfolio'],
    objectives: ['Polir dois projetos (ex.: ConverFlow, painel de tráfego, OfferSpy, app de receitas)', 'Testes em pelo menos um', 'Tudo no ar'],
    lessons: ['Escolher e limpar o projeto 2', 'Testes e README do projeto 2', 'Escolher e limpar o projeto 3', 'Testes e README do projeto 3', 'Fixar os 3 projetos no GitHub'],
    links: [{ label: 'Personalizar o perfil do GitHub', url: 'https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/managing-your-profile-readme' }], project: '3 projetos fixados no GitHub, todos com link funcionando', english: 'GitHub Docs: profile README', challenges: [], ai: 'Peça à IA para avaliar os READMEs como se fosse um recrutador' },

  // ---------------- Mês 6 — Busca de vaga ----------------
  { n: 21, month: 6, title: 'LinkedIn e currículo', room: 'quarto', skills: ['carreira'],
    objectives: ['LinkedIn com título, sobre e projetos em destaque', 'Currículo de 1 página', 'Stack em destaque no topo'],
    lessons: ['Título e "sobre" do LinkedIn', 'Projetos em destaque', 'Currículo de 1 página', 'Descrever projetos: problema, stack, resultado', 'Revisão final'],
    links: [{ label: 'LinkedIn', url: 'https://www.linkedin.com/' }], project: 'Currículo e LinkedIn revisados', english: 'Write your LinkedIn headline in English', challenges: ['palindromo'], ai: 'Peça à IA para simular a leitura de um recrutador' },
  { n: 22, month: 6, title: 'Algoritmos para entrevista', room: 'programacao', skills: ['leetcode', 'estruturas'],
    objectives: ['1 problema fácil por dia', 'Padrões: hash map, dois ponteiros, strings', 'Explicar a solução em voz alta'],
    lessons: ['Hash maps', 'Dois ponteiros', 'Strings', 'Recursão', 'Simulado de entrevista'],
    links: [{ label: 'LeetCode — problemas fáceis', url: 'https://leetcode.com/problemset/?difficulty=EASY' }], project: 'Repositório com suas soluções comentadas', english: 'LeetCode problem statements', challenges: ['twoSum', 'anagramas'], ai: 'Peça à IA para fazer o papel de entrevistador' },
  { n: 23, month: 6, title: 'Entrevista técnica', room: 'quarto', skills: ['carreira', 'ingles'],
    objectives: ['Explicar cada projeto em 2 minutos', 'Responder perguntas comportamentais (STAR)', 'Aplicar para 5 a 10 vagas'],
    lessons: ['Pitch de 2 minutos por projeto', 'Perguntas comportamentais (STAR)', 'System design básico', 'Entrevista em inglês', 'Aplicar para 5 vagas'],
    links: [{ label: 'Tech Interview Handbook', url: 'https://www.techinterviewhandbook.org/' }], project: 'Planilha de candidaturas com status', english: 'Tech Interview Handbook: behavioral', challenges: [], ai: 'Simulado de entrevista em inglês com o mentor' },
  { n: 24, month: 6, title: 'Candidaturas e próximos passos', room: 'quarto', skills: ['carreira'],
    objectives: ['Aplicar para 5 a 10 vagas', 'Fazer follow-up', 'Planejar os próximos 6 meses'],
    lessons: ['Candidaturas da semana', 'Follow-up e networking', 'Revisar feedbacks', 'Checklist antes de aplicar', 'Plano dos próximos 6 meses'],
    links: [{ label: 'LinkedIn Vagas', url: 'https://www.linkedin.com/jobs/' }], project: 'Checklist final do doc concluída', english: 'Read 3 job descriptions in English', challenges: [], ai: 'Peça ao mentor um plano de estudos para o nível intermediário' },
];

export const DAYS_PER_WEEK = 5;
export const TOTAL_DAYS = WEEKS.length * DAYS_PER_WEEK;

export const ROUTINE = [
  { kind: 'curso' as const, minutes: 70, label: 'Curso do mês' },
  { kind: 'pratica' as const, minutes: 30, label: 'Prática / portfólio' },
  { kind: 'ingles' as const, minutes: 20, label: 'Inglês técnico' },
];
