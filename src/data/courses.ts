/**
 * Trilha de cursos do DevQuests — pesquisada em dezembro de 2026.
 * Regra da trilha: cada curso tem entregas (exercícios, projetos, provas), não só vídeos.
 * Os módulos têm uma semana sugerida do cronograma; ao concluir o curso, registre o link do certificado.
 */
export type CourseTrack = 'principal' | 'ia' | 'extra' | 'pago';

export interface Task { t: string; url?: string; how?: string }

export interface CourseModule {
  id: string;
  title: string;
  url?: string;
  /** passo a passo exato deste módulo (quando existe, substitui o modelo do curso) */
  tasks?: Task[];
  /** semana do cronograma em que o módulo entra (1–24) */
  week: number;
  deliverable: string;
}

export type Level = 1 | 2 | 3;

export interface Course {
  id: string;
  level: Level;
  name: string;
  provider: string;
  track: CourseTrack;
  cost: string;
  certificate: string;
  url: string;
  skills: string[];
  why: string;
  language: string;
  modules: CourseModule[];
  note?: string;
  /** preparação feita uma vez antes de começar */
  setup?: { title: string; url?: string }[];
  /** passo a passo correto de cada módulo */
  steps?: string[];
}

const M = (id: string, title: string, week: number, deliverable: string): CourseModule => ({ id, title, week, deliverable });
const MU = (id: string, url: string, title: string, week: number, deliverable: string): CourseModule => ({ id, url, title, week, deliverable });

export const COURSES: Course[] = [
  // ------------------------------------------------------------------ trilha principal
  {
    id: 'cs50x', level: 1, name: 'CS50x — Introdução à Ciência da Computação', provider: 'Harvard (CS50)', track: 'principal',
    cost: 'Grátis', certificate: 'Certificado CS50 grátis (nota ≥ 70% em cada problem set + projeto final). Certificado verificado edX é pago e opcional.',
    url: 'https://cs50.harvard.edu/x/', skills: ['logica', 'algoritmos', 'estruturas', 'sql'], language: 'Inglês (legendas em português)',
    why: 'Base de computação mais respeitada do mundo e o nome que recrutador reconhece.',
    note: 'Cada edição tem prazo anual: confira no FAQ do CS50 como o seu progresso passa para a edição seguinte.',
    modules: [
      MU('s0', 'https://cs50.harvard.edu/x/weeks/0/', 'Semana 0 — Scratch + Problem Set 0', 1, 'Enviar o Problem Set 0'),
      MU('s1', 'https://cs50.harvard.edu/x/weeks/1/', 'Semana 1 — C + Problem Set 1', 2, 'Enviar Mario e Cash'),
      MU('s2', 'https://cs50.harvard.edu/x/weeks/2/', 'Semana 2 — Arrays + Problem Set 2', 3, 'Enviar o Problem Set 2'),
      MU('s3', 'https://cs50.harvard.edu/x/weeks/3/', 'Semana 3 — Algoritmos + Problem Set 3', 3, 'Enviar o Problem Set 3'),
      MU('s4', 'https://cs50.harvard.edu/x/weeks/4/', 'Semana 4 — Memória + Problem Set 4', 4, 'Enviar o Problem Set 4'),
      MU('s5', 'https://cs50.harvard.edu/x/weeks/5/', 'Semana 5 — Estruturas de dados + Problem Set 5', 4, 'Enviar o Problem Set 5'),
      MU('s6', 'https://cs50.harvard.edu/x/weeks/6/', 'Semana 6 — Python + Problem Set 6', 7, 'Enviar o Problem Set 6'),
      MU('s7', 'https://cs50.harvard.edu/x/weeks/7/', 'Semana 7 — SQL + Problem Set 7', 15, 'Enviar o Problem Set 7'),
      MU('s8', 'https://cs50.harvard.edu/x/weeks/8/', 'Semana 8 — HTML, CSS e JavaScript + Problem Set 8', 6, 'Enviar o Problem Set 8'),
      MU('s9', 'https://cs50.harvard.edu/x/weeks/9/', 'Semana 9 — Flask + Problem Set 9', 14, 'Enviar o Problem Set 9'),
      MU('final', 'https://cs50.harvard.edu/x/project/', 'Projeto final do CS50', 19, 'Enviar o projeto final (vira projeto de portfólio)'),
    ],
  },
  {
    id: 'fcc-web', level: 1, name: 'Responsive Web Design (HTML e CSS)', provider: 'freeCodeCamp', track: 'principal',
    cost: 'Grátis', certificate: 'Certificação verificada grátis, com link de verificação.',
    url: 'https://www.freecodecamp.org/learn', skills: ['js', 'react'], language: 'Inglês (há versão em português)',
    why: 'Cobre HTML e CSS, que o cronograma original não tinha — todo full stack precisa.',
    modules: [
      M('html', 'HTML: estrutura, formulários e acessibilidade', 5, 'Concluir os workshops e labs de HTML'),
      M('css', 'CSS: box model, cores e tipografia', 5, 'Concluir os labs de CSS'),
      M('layout', 'Flexbox, Grid e design responsivo', 6, 'Concluir os labs de layout'),
      M('projetos', 'Projetos de certificação', 6, 'Entregar os projetos e fazer a prova'),
    ],
  },
  {
    id: 'fcc-js', level: 1, name: 'JavaScript (Algorithms and Data Structures)', provider: 'freeCodeCamp', track: 'principal',
    cost: 'Grátis', certificate: 'Certificação verificada grátis: 5 projetos + prova de 50 questões.',
    url: 'https://www.freecodecamp.org/learn', skills: ['js', 'async', 'algoritmos'], language: 'Inglês',
    why: 'Força você a programar de verdade: cada projeto tem testes automáticos.',
    modules: [
      M('base', 'Fundamentos de JavaScript', 5, 'Concluir os labs de fundamentos'),
      M('arrays', 'Arrays, objetos e funções de ordem superior', 6, 'Concluir os labs'),
      M('async', 'JavaScript assíncrono e APIs', 7, 'Concluir os labs de async'),
      M('projetos', '5 projetos de certificação', 8, 'Entregar os 5 projetos'),
      M('prova', 'Prova de certificação', 8, 'Passar na prova'),
    ],
  },
  {
    id: 'fso', level: 2, name: 'Full Stack Open', provider: 'Universidade de Helsinki', track: 'principal',
    cost: 'Grátis', certificate: 'Certificado grátis da Universidade de Helsinki; créditos ECTS opcionais.',
    url: 'https://fullstackopen.com/en/', skills: ['react', 'hooks', 'node', 'rest', 'testes', 'auth', 'ts', 'sql', 'docker', 'cicd'], language: 'Inglês',
    why: 'O curso full stack gratuito mais moderno: React, Node, testes, TypeScript, CI/CD, containers e PostgreSQL.',
    modules: [
      M('p0', 'Parte 0 — Fundamentos da web', 8, 'Exercícios da parte 0 no GitHub'),
      M('p1', 'Parte 1 — Introdução ao React', 8, 'Exercícios da parte 1'),
      M('p2', 'Parte 2 — Comunicação com o servidor', 9, 'Exercícios da parte 2'),
      M('p3', 'Parte 3 — Node.js e Express', 11, 'Exercícios da parte 3 + back-end publicado'),
      M('p4', 'Parte 4 — Testes e autenticação no back-end', 12, 'Exercícios da parte 4'),
      M('p5', 'Parte 5 — Testes no front-end e login', 12, 'Exercícios da parte 5'),
      M('p9', 'Parte 9 — TypeScript', 13, 'Exercícios da parte 9'),
      M('p13', 'Parte 13 — Bancos relacionais (PostgreSQL)', 15, 'Exercícios da parte 13'),
      M('p12', 'Parte 12 — Containers (Docker)', 17, 'Exercícios da parte 12'),
      M('p11', 'Parte 11 — CI/CD', 18, 'Exercícios da parte 11'),
      M('cert', 'Enviar exercícios e pedir o certificado', 18, 'Baixar o certificado'),
    ],
  },
  {
    id: 'fcc-db', level: 2, name: 'Relational Databases (SQL, Bash, Git)', provider: 'freeCodeCamp', track: 'principal',
    cost: 'Grátis', certificate: 'Certificação verificada grátis: projetos + prova.',
    url: 'https://www.freecodecamp.org/learn', skills: ['sql', 'git'], language: 'Inglês',
    why: 'SQL e PostgreSQL na prática, com projetos de banco de dados de verdade.',
    modules: [
      M('bash', 'Bash e terminal', 13, 'Concluir os módulos de Bash'),
      M('sql', 'SQL e PostgreSQL', 15, 'Concluir os módulos de SQL'),
      M('git', 'Git avançado', 16, 'Concluir o módulo de Git'),
      M('projetos', 'Projetos de certificação + prova', 16, 'Entregar os projetos e passar na prova'),
    ],
  },

  // ------------------------------------------------------------------ IA (Anthropic Academy)
  {
    id: 'anth-101', level: 1, name: 'Claude 101', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificado oficial da Anthropic ao concluir.',
    url: 'https://anthropic.skilljar.com/', skills: ['ia_api'], language: 'Inglês',
    why: 'Porta de entrada: como usar o Claude bem no dia a dia de estudo.',
    modules: [M('curso', 'Curso completo + avaliação', 1, 'Baixar o certificado')],
  },
  {
    id: 'anth-fluency', level: 1, name: 'AI Fluency: Framework & Foundations', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificado oficial da Anthropic ao concluir.',
    url: 'https://anthropic.skilljar.com/', skills: ['ia_api'], language: 'Inglês',
    why: 'Ensina a usar IA como parceira de aprendizado sem terceirizar o raciocínio.',
    modules: [M('curso', 'Curso completo + avaliação', 2, 'Baixar o certificado')],
  },
  {
    id: 'anth-api', level: 2, name: 'Building with the Claude API', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificado oficial da Anthropic ao concluir.',
    url: 'https://anthropic.skilljar.com/claude-with-the-anthropic-api', skills: ['ia_api', 'apis', 'agentes'], language: 'Inglês',
    why: 'O mais valioso para um dev: API, prompts, avaliação, tool use, RAG, MCP e agentes.',
    note: 'Os exemplos do curso são em Python; o conceito é o mesmo no Node.',
    modules: [
      M('base', 'Acessar a API, conversas e system prompts', 13, 'Exercícios de chat e system prompt'),
      M('evals', 'Avaliação de prompts e engenharia de prompt', 14, 'Exercício de avaliação'),
      M('tools', 'Tool use', 14, 'Projeto com ferramentas'),
      M('rag', 'RAG e recursos do Claude', 16, 'Pipeline de RAG'),
      M('agentes', 'MCP, agentes e workflows + quiz final', 17, 'Baixar o certificado'),
    ],
  },
  {
    id: 'anth-mcp', level: 2, name: 'Introduction to Model Context Protocol', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificado oficial da Anthropic ao concluir.',
    url: 'https://anthropic.skilljar.com/', skills: ['agentes', 'node'], language: 'Inglês',
    why: 'MCP é como apps se conectam a IA — diferencial forte no currículo.',
    modules: [M('curso', 'Curso completo: servidor e cliente MCP', 18, 'Baixar o certificado')],
  },
  {
    id: 'anth-code', level: 2, name: 'Claude Code in Action', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificado oficial da Anthropic ao concluir.',
    url: 'https://anthropic.skilljar.com/', skills: ['agentes', 'github'], language: 'Inglês',
    why: 'Programar com um agente de IA no terminal, como as empresas já fazem.',
    modules: [M('curso', 'Curso completo', 19, 'Baixar o certificado')],
  },
  {
    id: 'anth-skills', level: 2, name: 'Introduction to Agent Skills + Subagents', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificados oficiais da Anthropic (um por curso).',
    url: 'https://anthropic.skilljar.com/', skills: ['agentes'], language: 'Inglês',
    why: 'Como montar agentes que dividem tarefas — fecha a trilha de IA.',
    modules: [M('skills', 'Introduction to Agent Skills', 21, 'Baixar o certificado'), M('subagents', 'Introduction to Subagents', 22, 'Baixar o certificado')],
  },
  {
    id: 'anth-mcp-adv', level: 3, name: 'MCP: Advanced Topics', provider: 'Anthropic Academy', track: 'ia',
    cost: 'Grátis', certificate: 'Certificado oficial da Anthropic ao concluir.',
    url: 'https://anthropic.skilljar.com/', skills: ['agentes'], language: 'Inglês',
    why: 'Fase avançada: servidores MCP de produção, para se especializar em IA.',
    modules: [M('curso', 'Curso completo', 26, 'Baixar o certificado')],
  },

  // ------------------------------------------------------------------ extras grátis
  {
    id: 'dio', level: 1, name: 'Bootcamps gratuitos da DIO', provider: 'DIO', track: 'extra',
    cost: 'Grátis (bolsas patrocinadas)', certificate: 'Certificado de conclusão da DIO; alguns bootcamps têm processo seletivo da empresa parceira.',
    url: 'https://www.dio.me/bootcamp', skills: ['carreira', 'react', 'node'], language: 'Português',
    why: 'Em português, com certificado e chance de vaga. Os bootcamps abertos mudam ao longo do ano.',
    modules: [M('inscricao', 'Escolher um bootcamp full stack ou de IA aberto e se inscrever', 10, 'Inscrição feita'), M('conclusao', 'Concluir o bootcamp', 20, 'Baixar o certificado')],
  },
  {
    id: 'odin', level: 2, name: 'The Odin Project — Full Stack JavaScript', provider: 'The Odin Project', track: 'extra',
    cost: 'Grátis', certificate: 'Não emite certificado — use como banco de projetos para o portfólio.',
    url: 'https://www.theodinproject.com/paths', skills: ['portfolio', 'js'], language: 'Inglês',
    why: 'Projetos excelentes para praticar quando faltar ideia de portfólio.',
    modules: [M('projeto', 'Fazer 1 projeto da trilha e publicar', 20, 'Link do projeto no GitHub')],
  },

  // ------------------------------------------------------------------ fase avançada (depois dos 6 meses)
  {
    id: 'fso-adv', level: 3, name: 'Full Stack Open — partes avançadas', provider: 'Universidade de Helsinki', track: 'principal',
    cost: 'Grátis', certificate: 'Certificado grátis por parte; créditos ECTS opcionais.',
    url: 'https://fullstackopen.com/en/part0/general_info', skills: ['react', 'hooks', 'apis'], language: 'Inglês',
    why: 'React avançado, GraphQL e React Native (apps de celular) — o salto de júnior para pleno.',
    modules: [
      M('p7', 'Parte 7 — React Router, hooks próprios e estilos', 25, 'Exercícios da parte 7'),
      M('p8', 'Parte 8 — GraphQL', 27, 'Exercícios da parte 8'),
      M('p10', 'Parte 10 — React Native', 29, 'Exercícios da parte 10'),
    ],
  },
  {
    id: 'nextjs', level: 3, name: 'Next.js Foundations (app de dashboard)', provider: 'Vercel / Next.js', track: 'extra',
    cost: 'Grátis', certificate: 'Não emite certificado — o certificado é o app publicado no seu portfólio.',
    url: 'https://nextjs.org/learn', skills: ['react', 'auth', 'sql'], language: 'Inglês',
    why: 'O framework que você já usa nos seus projetos, aprendido do jeito oficial: rotas, Server Components, banco e login.',
    modules: [M('react', 'React Foundations', 31, 'Concluir o curso'), M('dashboard', 'App de dashboard completo', 32, 'Dashboard publicado na Vercel')],
  },
  {
    id: 'cs50w', level: 3, name: 'CS50 Web Programming with Python and JavaScript', provider: 'Harvard (CS50)', track: 'principal',
    cost: 'Grátis (certificado verificado edX é pago)', certificate: 'Certificado CS50 grátis ao concluir os projetos; verificado edX pago e opcional.',
    url: 'https://cs50.harvard.edu/web/', skills: ['rest', 'sql', 'testes', 'seguranca'], language: 'Inglês',
    why: 'Escalabilidade, segurança, testes e CI/CD com projetos grandes — nível de entrevista pleno.',
    modules: [
      M('p1', 'Projetos 0 a 2 (Search, Wiki, Commerce)', 33, 'Entregar os 3 projetos'),
      M('p2', 'Projetos 3 e 4 (Mail, Network)', 36, 'Entregar os 2 projetos'),
      M('final', 'Projeto final (Capstone)', 38, 'Entregar o capstone'),
    ],
  },
  {
    id: 'sysdesign', level: 3, name: 'System Design Primer', provider: 'GitHub (open source)', track: 'extra',
    cost: 'Grátis', certificate: 'Não emite certificado — prepara para entrevistas de nível pleno e sênior.',
    url: 'https://github.com/donnemartin/system-design-primer', skills: ['rest', 'docker', 'cicd'], language: 'Inglês (tem tradução em português)',
    why: 'Como sistemas grandes funcionam: cache, filas, balanceamento, bancos distribuídos. Base para chegar a arquiteto.',
    modules: [M('conceitos', 'Conceitos: escalabilidade, cache, filas, CAP', 39, 'Resumo nas anotações'), M('exercicios', 'Exercícios de design (encurtador de URL, feed)', 41, 'Diagramas resolvidos')],
  },
  {
    id: 'cs50ai', level: 3, name: 'CS50 Introduction to AI with Python', provider: 'Harvard (CS50)', track: 'ia',
    cost: 'Grátis (certificado verificado edX é pago)', certificate: 'Certificado CS50 grátis ao concluir os projetos.',
    url: 'https://cs50.harvard.edu/ai/', skills: ['ia_api', 'algoritmos'], language: 'Inglês',
    why: 'Entender como a IA funciona por dentro (busca, probabilidade, redes neurais), não só usar a API.',
    modules: [M('p1', 'Semanas 0 a 3 + projetos', 42, 'Entregar os projetos'), M('p2', 'Semanas 4 a 6 + projetos', 45, 'Entregar os projetos e baixar o certificado')],
  },
  {
    id: 'aws-ccp', level: 3, name: 'AWS Certified Cloud Practitioner', provider: 'Amazon Web Services', track: 'pago',
    cost: 'Prova paga (US$ 100 na página oficial)', certificate: 'Certificação oficial da AWS, com prova de 90 minutos.',
    url: 'https://aws.amazon.com/certification/certified-cloud-practitioner/', skills: ['docker', 'cicd'], language: 'Português disponível',
    why: 'Primeira certificação de nuvem; estudo grátis pelo AWS Skill Builder antes de pagar a prova.',
    modules: [M('estudo', 'Cloud Practitioner Essentials (grátis no AWS Skill Builder)', 46, 'Concluir a preparação'), M('prova', 'Prova CLF-C02', 48, 'Certificação aprovada')],
  },

  // ------------------------------------------------------------------ pagos (opcionais)
  {
    id: 'gh-foundations', level: 2, name: 'GitHub Foundations (GH-900)', provider: 'GitHub / Microsoft', track: 'pago',
    cost: 'Prova paga (US$ 49 na página oficial)', certificate: 'Certificação oficial do GitHub, com prova supervisionada; disponível em português.',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/github-foundations', skills: ['git', 'github'], language: 'Português disponível',
    why: 'Certificação de verdade (com prova), barata e reconhecida. Estudo grátis pelo Microsoft Learn.',
    modules: [M('estudo', 'Trilha de estudo grátis no Microsoft Learn', 21, 'Concluir a trilha'), M('prova', 'Prova GH-900', 22, 'Certificação aprovada')],
  },
  {
    id: 'meta-front', level: 2, name: 'Meta Front-End Developer (Professional Certificate)', provider: 'Meta / Coursera', track: 'pago',
    cost: 'Pago (assinatura Coursera)', certificate: 'Certificado profissional da Meta no Coursera.',
    url: 'https://www.coursera.org/professional-certificates/meta-front-end-developer', skills: ['react', 'js'], language: 'Inglês (legendas)',
    why: 'Só se você quiser o nome de uma big tech no currículo. Cerca de 7 meses a 6 h/semana — não substitui a trilha principal.',
    modules: [M('curso', 'Concluir as 9 disciplinas + projeto final', 24, 'Baixar o certificado')],
  },
  {
    id: 'ibm-fullstack', level: 3, name: 'IBM Full Stack Software Developer', provider: 'IBM / Coursera', track: 'pago',
    cost: 'Pago (assinatura Coursera)', certificate: 'Certificado profissional da IBM no Coursera.',
    url: 'https://www.coursera.org/search?query=IBM%20Full%20Stack%20Software%20Developer', skills: ['docker', 'node', 'react'], language: 'Inglês (legendas)',
    why: 'Alternativa paga que inclui Docker e Kubernetes. Cerca de 6 meses a 10 h/semana.',
    modules: [M('curso', 'Concluir as 15 disciplinas', 24, 'Baixar o certificado')],
  },
];

export const TRACKS: { id: CourseTrack; title: string; desc: string }[] = [
  { id: 'principal', title: 'Trilha principal', desc: 'Grátis, com certificado e com entregas práticas — é o que forma você.' },
  { id: 'ia', title: 'IA com a Anthropic', desc: 'Cursos oficiais e gratuitos da Anthropic Academy, cada um com certificado.' },
  { id: 'extra', title: 'Extras grátis', desc: 'Para reforçar em português e ganhar projetos.' },
  { id: 'pago', title: 'Pagos (opcionais)', desc: 'Só se quiser uma certificação com prova ou o nome de uma empresa.' },
];

// ------------------------------------------------------------------ como fazer do jeito certo
const CS50_SETUP = (course: string, url: string) => [
  { title: 'Criar conta grátis no edX (obrigatório para qualquer certificado do CS50)', url: 'https://courses.edx.org/register' },
  { title: `Abrir a página do ${course} e entrar com a conta do GitHub quando pedir`, url },
  { title: 'Abrir o ambiente de programação do curso (cs50.dev) com o seu GitHub', url: 'https://cs50.dev/' },
  { title: 'Conhecer o painel de notas, onde você confere cada entrega', url: 'https://cs50.me/' },
];
const CS50_STEPS = [
  'Abrir a página da semana (link do módulo) — não procure a aula solta no YouTube',
  'Assistir à aula (Lecture) com legenda em português',
  'Ler as notas da aula (Notes) e anotar dúvidas no DevQuests',
  'Fazer o Problem Set no cs50.dev, sem copiar soluções prontas',
  'Testar com check50 e enviar com submit50 (os comandos estão em cada exercício)',
  'Conferir no painel de notas que passou de 70%',
];
const FCC_SETUP = [
  { title: 'Criar conta grátis no freeCodeCamp e fazer login', url: 'https://www.freecodecamp.org/learn' },
  { title: 'Deixar o perfil público (necessário para emitir o certificado)', url: 'https://www.freecodecamp.org/settings' },
];
const FCC_STEPS = [
  'Fazer as aulas no editor do próprio site, na ordem',
  'Passar em todos os testes automáticos de cada lab',
  'Refazer sozinho um lab sem olhar a aula',
  'Subir o código dos projetos no seu GitHub',
];
const FSO_SETUP = [
  { title: 'Ler a página "General info" (como funcionam entregas e certificado)', url: 'https://fullstackopen.com/en/part0/general_info' },
  { title: 'Criar um repositório no GitHub só para os exercícios do curso', url: 'https://github.com/new' },
];
const FSO_STEPS = [
  'Ler o material da parte (é texto: leia com o editor aberto)',
  'Fazer todos os exercícios da parte no seu repositório',
  'Fazer um commit por exercício',
  'Enviar os exercícios no sistema de envio indicado em "General info"',
];
const ANTH_SETUP = [{ title: 'Criar conta grátis na Anthropic Academy', url: 'https://anthropic.skilljar.com/' }];
const ANTH_STEPS = [
  'Assistir às aulas e fazer cada exercício junto (com a sua chave da API, quando o curso pedir)',
  'Responder os quizzes de cada seção',
  'Fazer a avaliação final',
  'Baixar o certificado e registrar o link aqui',
];
const GENERIC_STEPS = ['Seguir o conteúdo oficial na ordem', 'Fazer a entrega indicada no módulo', 'Publicar o resultado no GitHub ou registrar nas anotações'];
const EXAM_STEPS = ['Estudar pela trilha oficial gratuita', 'Fazer os simulados oficiais até acertar mais de 80%', 'Agendar e fazer a prova'];

const GUIDES: Record<string, Pick<Course, 'setup' | 'steps'>> = {
  cs50x: { setup: CS50_SETUP('CS50x', 'https://cs50.harvard.edu/x/'), steps: CS50_STEPS },
  cs50w: { setup: CS50_SETUP('CS50 Web', 'https://cs50.harvard.edu/web/'), steps: CS50_STEPS.map((x) => x.replace('Problem Set', 'projeto').replace('check50 e enviar com submit50', 'os requisitos do projeto e enviar com submit50')) },
  cs50ai: { setup: CS50_SETUP('CS50 AI', 'https://cs50.harvard.edu/ai/'), steps: CS50_STEPS.map((x) => x.replace('Problem Set', 'projeto')) },
  'fcc-web': { setup: FCC_SETUP, steps: FCC_STEPS },
  'fcc-js': { setup: FCC_SETUP, steps: FCC_STEPS },
  'fcc-db': { setup: FCC_SETUP, steps: FCC_STEPS },
  fso: { setup: FSO_SETUP, steps: FSO_STEPS },
  'fso-adv': { setup: FSO_SETUP, steps: FSO_STEPS },
  'gh-foundations': { setup: [{ title: 'Abrir a página oficial da certificação e a trilha de estudo grátis', url: 'https://learn.microsoft.com/en-us/credentials/certifications/github-foundations' }], steps: EXAM_STEPS },
  'aws-ccp': { setup: [{ title: 'Criar conta no AWS Skill Builder (estudo grátis)', url: 'https://aws.amazon.com/certification/certified-cloud-practitioner/' }], steps: EXAM_STEPS },
  dio: { setup: [{ title: 'Criar conta grátis na DIO', url: 'https://www.dio.me/bootcamp' }], steps: ['Escolher um bootcamp aberto de full stack ou IA', 'Fazer os cursos e desafios de código na ordem', 'Entregar os projetos do bootcamp no GitHub'] },
  nextjs: { setup: [{ title: 'Ter Node.js instalado e uma conta na Vercel', url: 'https://nextjs.org/learn' }], steps: ['Ler cada capítulo com o projeto aberto', 'Fazer o código junto, capítulo por capítulo', 'Publicar o resultado na Vercel'] },
  sysdesign: { setup: [{ title: 'Abrir o repositório (há tradução em português)', url: 'https://github.com/donnemartin/system-design-primer' }], steps: ['Ler a seção', 'Resumir com suas palavras nas anotações', 'Desenhar a solução antes de olhar a resposta'] },
};
for (const c of COURSES) {
  const g = GUIDES[c.id] ?? (c.provider === 'Anthropic Academy' ? { setup: ANTH_SETUP, steps: ANTH_STEPS } : { steps: GENERIC_STEPS });
  c.setup ??= g.setup;
  c.steps ??= g.steps;
}

// ------------------------------------------------------------------ CS50x passo a passo exato (problem sets 2026/2027)
const C_HOW = 'Leia o enunciado inteiro. Resolva no cs50.dev. No fim da página do exercício estão os comandos para testar (check50) e enviar (submit50).';
const PY_HOW = C_HOW.replace('Resolva no cs50.dev', 'Resolva em Python no cs50.dev');
type P = [string, string, string?]; // [nome, caminho, alternativa mais difícil]
const CS50_PSETS: Record<number, P[]> = {
  0: [['Starting from Scratch', 'scratch']],
  1: [['Hello, World', 'world'], ["Hello, It's Me", 'me'], ['Mario (versão fácil)', 'mario/less', 'mario/more'], ['Cash', 'cash', 'credit']],
  2: [['Scrabble', 'scrabble'], ['Readability', 'readability'], ['Caesar', 'caesar', 'substitution']],
  3: [['Runoff', 'runoff', 'tideman']],
  4: [['Volume', 'volume'], ['Filter (versão fácil)', 'filter/less', 'filter/more'], ['Recover', 'recover']],
  5: [['Inheritance', 'inheritance'], ['Speller', 'speller']],
  6: [['Hello (Python)', 'hello'], ['Readability (Python)', 'readability'], ['DNA', 'dna'], ['Mario (Python, versão fácil)', 'mario/less', 'mario/more'], ['Cash (Python)', 'cash', 'credit']],
  7: [['Songs', 'songs'], ['Movies', 'movies'], ['Fiftyville', 'fiftyville']],
  8: [['Trivia', 'trivia'], ['Homepage', 'homepage']],
  9: [['Birthdays', 'birthdays'], ['Finance', 'finance']],
};
const cs50 = COURSES.find((c) => c.id === 'cs50x')!;
for (let w = 0; w <= 9; w++) {
  const mod = cs50.modules.find((m) => m.id === `s${w}`)!;
  mod.tasks = [
    { t: `Assistir à aula da Semana ${w}`, url: `https://cs50.harvard.edu/x/weeks/${w}/`, how: 'Na página da semana, abra o vídeo da aula e escolha a versão dublada em português. Se preferir, use o site em português: cs50.ly/pt.' },
    { t: `Ler as notas da aula ${w}`, url: `https://cs50.harvard.edu/x/notes/${w}/`, how: 'Leia com calma e anote no DevQuests (botão Notas) o que não entendeu. Leve as dúvidas para a Ada.' },
    ...CS50_PSETS[w].map(([name, path, alt]) => ({
      t: `Resolver o exercício: ${name}`,
      url: `https://cs50.harvard.edu/x/psets/${w}/${path}/`,
      how: (w === 0 ? 'Faça o projeto no scratch.mit.edu seguindo os requisitos da página. Salve o arquivo (.sb3) no computador e envie pelo submit.cs50.io.' : w >= 6 && w !== 7 && w !== 8 ? PY_HOW : C_HOW) + (alt ? ` Quer um desafio maior? Faça a versão difícil no lugar: cs50.harvard.edu/x/psets/${w}/${alt}/` : ''),
    })),
    { t: `Conferir a nota do Problem Set ${w}`, url: 'https://cs50.me/cs50x', how: 'Entre com o GitHub e veja se cada exercício passou de 70%. Se algum ficou abaixo, corrija e envie de novo.' },
  ];
}
cs50.modules.find((m) => m.id === 'final')!.tasks = [
  { t: 'Ler as regras do projeto final', url: 'https://cs50.harvard.edu/x/project/', how: 'Leia o que é exigido (vídeo curto de apresentação e README).' },
  { t: 'Construir o projeto final', url: 'https://cs50.dev/', how: 'Escolha algo que você usaria — ele também vira projeto de portfólio.' },
  { t: 'Gravar o vídeo de até 3 minutos e enviar', url: 'https://cs50.harvard.edu/x/project/', how: 'Siga as instruções de envio da página do projeto final.' },
  { t: 'Pegar o certificado grátis', url: 'https://cs50.me/cs50x', how: 'Com todos os problem sets e o projeto acima de 70%, o link do certificado aparece no painel. Registre o link no DevQuests.' },
];
cs50.setup = [
  { title: 'Criar conta grátis no edX', url: 'https://courses.edx.org/register' },
  { title: 'Entrar no curso pelo submit.cs50.io: faça login com o GitHub, autorize, marque a caixa de acesso da equipe e clique em Join course', url: 'https://submit.cs50.io/invites/9770b67479384c4d8c37790779e466d9' },
  { title: 'Abrir o cs50.dev com o GitHub e, no terminal, rodar update50', url: 'https://cs50.dev/' },
];

export const LEVELS: { id: Level; title: string; desc: string }[] = [
  { id: 1, title: 'Iniciante', desc: 'Meses 1 e 2: lógica, computação, HTML, CSS e JavaScript.' },
  { id: 2, title: 'Intermediário', desc: 'Meses 3 a 6: React, Node, SQL, testes, deploy, IA aplicada — nível de primeira vaga.' },
  { id: 3, title: 'Avançado', desc: 'Fase 2 (semanas 25 a 48, depois dos 6 meses): React avançado, Next.js, sistemas, nuvem e IA por dentro.' },
];

export const TRACK_LABEL: Record<CourseTrack, string> = { principal: 'Principal', ia: 'IA', extra: 'Extra grátis', pago: 'Pago opcional' };

export const courseById = (id: string) => COURSES.find((c) => c.id === id);
export const modulesForWeek = (week: number) =>
  COURSES.filter((c) => c.track !== 'pago').flatMap((c) => c.modules.filter((m) => m.week === week).map((m) => ({ course: c, module: m })));
