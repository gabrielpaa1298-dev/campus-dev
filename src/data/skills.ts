export interface SkillDef {
  id: string;
  name: string;
  branch: 'Fundamentos' | 'Ferramentas' | 'Front-end' | 'Back-end' | 'IA' | 'Carreira';
  prereqs: string[];
  /** posição na árvore (coluna = profundidade, linha = trilha) */
  x: number;
  y: number;
  mastery: string;
}

export const SKILLS: SkillDef[] = [
  { id: 'logica', name: 'Lógica', branch: 'Fundamentos', prereqs: [], x: 0, y: 0, mastery: 'Resolver condicionais, laços e funções sem consultar exemplos.' },
  { id: 'algoritmos', name: 'Algoritmos', branch: 'Fundamentos', prereqs: ['logica'], x: 1, y: 0, mastery: 'Implementar busca binária e uma ordenação, explicando o Big O.' },
  { id: 'estruturas', name: 'Estruturas de dados', branch: 'Fundamentos', prereqs: ['algoritmos'], x: 2, y: 0, mastery: 'Usar pilha, fila, Set e Map no problema certo.' },
  { id: 'leetcode', name: 'Problemas de entrevista', branch: 'Fundamentos', prereqs: ['estruturas'], x: 6, y: 0, mastery: 'Resolver problemas fáceis do LeetCode em até 25 minutos.' },
  { id: 'git', name: 'Git', branch: 'Ferramentas', prereqs: [], x: 0, y: 1, mastery: 'Commit, branch, merge e resolver conflito pelo terminal.' },
  { id: 'github', name: 'GitHub', branch: 'Ferramentas', prereqs: ['git'], x: 1, y: 1, mastery: 'Abrir pull request, revisar código e escrever um README completo.' },
  { id: 'docker', name: 'Docker', branch: 'Ferramentas', prereqs: ['node'], x: 4, y: 1, mastery: 'Subir app + Postgres com docker compose.' },
  { id: 'cicd', name: 'CI/CD e deploy', branch: 'Ferramentas', prereqs: ['docker', 'testes', 'github'], x: 5, y: 1, mastery: 'Pipeline que roda testes e publica a cada push.' },
  { id: 'js', name: 'JavaScript', branch: 'Front-end', prereqs: ['logica'], x: 1, y: 2, mastery: 'Dominar arrays, objetos, closures e módulos.' },
  { id: 'ts', name: 'TypeScript', branch: 'Front-end', prereqs: ['js'], x: 2, y: 2, mastery: 'Tipar funções, objetos e generics sem usar any.' },
  { id: 'react', name: 'React', branch: 'Front-end', prereqs: ['js'], x: 3, y: 2, mastery: 'Componentes, props, estado e formulários controlados.' },
  { id: 'hooks', name: 'Hooks e estado', branch: 'Front-end', prereqs: ['react'], x: 4, y: 2, mastery: 'useEffect, useReducer, contexto e hooks próprios.' },
  { id: 'portfolio', name: 'Portfólio', branch: 'Front-end', prereqs: ['hooks', 'rest'], x: 6, y: 2, mastery: '3 projetos no ar, com README, prints e testes.' },
  { id: 'async', name: 'JS assíncrono', branch: 'Back-end', prereqs: ['js'], x: 2, y: 3, mastery: 'Promises, async/await e tratamento de erros.' },
  { id: 'apis', name: 'HTTP e APIs', branch: 'Back-end', prereqs: ['async'], x: 3, y: 3, mastery: 'Consumir APIs com fetch, entendendo métodos e status.' },
  { id: 'node', name: 'Node.js', branch: 'Back-end', prereqs: ['async'], x: 3, y: 4, mastery: 'Servidor Express com rotas e middlewares.' },
  { id: 'rest', name: 'APIs REST', branch: 'Back-end', prereqs: ['node', 'apis'], x: 4, y: 3, mastery: 'CRUD completo com validação e status corretos.' },
  { id: 'sql', name: 'SQL e PostgreSQL', branch: 'Back-end', prereqs: ['logica'], x: 4, y: 4, mastery: 'JOINs, GROUP BY e modelagem normalizada.' },
  { id: 'testes', name: 'Testes', branch: 'Back-end', prereqs: ['js'], x: 4, y: 5, mastery: 'Testes unitários e de integração com Vitest.' },
  { id: 'auth', name: 'Autenticação', branch: 'Back-end', prereqs: ['rest'], x: 5, y: 3, mastery: 'Login com hash de senha e rotas protegidas.' },
  { id: 'seguranca', name: 'Segurança web', branch: 'Back-end', prereqs: ['auth'], x: 6, y: 3, mastery: 'Evitar XSS, SQL injection e vazamento de segredos.' },
  { id: 'ia_api', name: 'APIs de IA', branch: 'IA', prereqs: ['apis'], x: 4, y: 6, mastery: 'Chamar um modelo de IA a partir do back-end com segurança.' },
  { id: 'agentes', name: 'Agentes e automações', branch: 'IA', prereqs: ['ia_api'], x: 5, y: 6, mastery: 'Agente simples que usa ferramentas (tools).' },
  { id: 'ingles', name: 'Inglês técnico', branch: 'Carreira', prereqs: [], x: 0, y: 6, mastery: 'Ler documentação técnica sem tradutor.' },
  { id: 'carreira', name: 'Currículo e LinkedIn', branch: 'Carreira', prereqs: ['portfolio'], x: 7, y: 2, mastery: 'Currículo de 1 página e LinkedIn com projetos em destaque.' },
];

export const skillById = (id: string) => SKILLS.find((s) => s.id === id);
