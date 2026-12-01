/**
 * Hierarquia profissional simbólica. Cada cargo depende de COMPETÊNCIAS demonstradas
 * (habilidades dominadas, desafios com testes aprovados e projetos entregues), não de tempo conectado.
 */
export interface RankReq {
  skills: { id: string; min: number }[];
  challenges: number;
  projects: number;
  certs?: number;
}
export interface RankDef { n: number; title: string; req: RankReq; unlock?: string }

export const RANKS: RankDef[] = [
  { n: 1, title: 'Iniciante', req: { skills: [], challenges: 0, projects: 0 } },
  { n: 2, title: 'Aprendiz de programação', req: { skills: [{ id: 'logica', min: 60 }, { id: 'git', min: 50 }], challenges: 3, projects: 0 }, unlock: 'Óculos' },
  { n: 3, title: 'Programador em formação', req: { skills: [{ id: 'algoritmos', min: 60 }, { id: 'js', min: 60 }, { id: 'async', min: 50 }], challenges: 8, projects: 1, certs: 1 }, unlock: 'Moletom dev' },
  { n: 4, title: 'Desenvolvedor júnior', req: { skills: [{ id: 'react', min: 70 }, { id: 'node', min: 70 }, { id: 'sql', min: 70 }, { id: 'testes', min: 60 }, { id: 'portfolio', min: 70 }], challenges: 15, projects: 3, certs: 3 }, unlock: 'Headset' },
  { n: 5, title: 'Desenvolvedor intermediário', req: { skills: [{ id: 'ts', min: 90 }, { id: 'hooks', min: 90 }, { id: 'rest', min: 90 }, { id: 'auth', min: 90 }, { id: 'cicd', min: 80 }], challenges: 21, projects: 5, certs: 6 }, unlock: 'Jaqueta' },
  { n: 6, title: 'Desenvolvedor avançado', req: { skills: [{ id: 'seguranca', min: 90 }, { id: 'docker', min: 90 }, { id: 'agentes', min: 70 }], challenges: 24, projects: 8 }, unlock: 'Coroa de pixel' },
  { n: 7, title: 'Especialista', req: { skills: [{ id: 'leetcode', min: 100 }, { id: 'agentes', min: 100 }], challenges: 24, projects: 12 } },
  { n: 8, title: 'Arquiteto de software', req: { skills: [{ id: 'cicd', min: 100 }, { id: 'seguranca', min: 100 }], challenges: 24, projects: 20 } },
];

export interface AchievementDef { id: string; title: string; desc: string }

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primeiro-passo', title: 'Primeiro passo', desc: 'Concluir a primeira missão' },
  { id: 'primeiro-verde', title: 'Tudo verde', desc: 'Passar em todos os testes de um desafio' },
  { id: 'dia-completo', title: 'Dia completo', desc: 'Concluir todas as missões obrigatórias de um dia' },
  { id: 'streak-3', title: 'Constância', desc: '3 dias seguidos estudando' },
  { id: 'streak-7', title: 'Semana de ferro', desc: '7 dias seguidos estudando' },
  { id: 'streak-30', title: 'Hábito formado', desc: '30 dias seguidos estudando' },
  { id: 'semana-1', title: 'Calouro', desc: 'Concluir a semana 1 do plano' },
  { id: 'mes-1', title: 'Fundamentos sólidos', desc: 'Concluir o mês 1' },
  { id: 'mes-3', title: 'Metade do caminho', desc: 'Concluir o mês 3' },
  { id: 'mes-6', title: 'Formado no Campus', desc: 'Concluir os 6 meses do plano' },
  { id: 'desafios-10', title: 'Caçador de bugs', desc: 'Passar em 10 desafios de código' },
  { id: 'desafios-todos', title: 'Lenda da sala de programação', desc: 'Passar em todos os desafios' },
  { id: 'quiz-perfeito', title: 'Gabarito', desc: 'Acertar todas as questões de uma revisão' },
  { id: 'pomodoro-10', title: 'Foco de monge', desc: 'Concluir 10 pomodoros' },
  { id: 'projeto-1', title: 'Primeiro deploy', desc: 'Registrar o primeiro projeto entregue' },
  { id: 'projeto-3', title: 'Portfólio pronto', desc: 'Registrar 3 projetos entregues' },
  { id: 'mentor', title: 'Boa pergunta', desc: 'Conversar com a mentora Ada' },
  { id: 'notas-5', title: 'Caderno cheio', desc: 'Escrever 5 anotações' },
  { id: 'certificado-1', title: 'Diplomado', desc: 'Registrar o primeiro certificado de curso' },
  { id: 'certificados-5', title: 'Parede de diplomas', desc: 'Registrar 5 certificados' },
  { id: 'anthropic-3', title: 'Fluente em IA', desc: 'Registrar 3 certificados da Anthropic Academy' },
];

/** XP por tipo de evidência — o grosso do XP vem de coisas verificáveis. */
export const XP = {
  licao: 10,
  ingles: 5,
  projetoEtapa: 15,
  projetoEntregue: 120,
  desafio: [0, 40, 60, 90] as number[],
  questao: 8,
  pomodoro: 2,
  moduloCurso: 20,
  certificado: 150,
};

/** Nível do personagem: curva suave, independente do cargo. */
export const levelFromXp = (xp: number) => {
  let lvl = 1, need = 100, acc = 0;
  while (xp >= acc + need) { acc += need; lvl++; need = Math.round(need * 1.18); }
  return { level: lvl, into: xp - acc, need };
};

export interface Cosmetic { id: string; slot: 'hat' | 'glasses' | 'top'; name: string; color: string; unlock: string }
export const COSMETICS: Cosmetic[] = [
  { id: 'glasses', slot: 'glasses', name: 'Óculos', color: '#1b1b1b', unlock: 'rank:2' },
  { id: 'hoodie', slot: 'top', name: 'Moletom dev', color: '#3ee6a8', unlock: 'rank:3' },
  { id: 'headset', slot: 'hat', name: 'Headset', color: '#e9e9f2', unlock: 'rank:4' },
  { id: 'jacket', slot: 'top', name: 'Jaqueta', color: '#2b2f6b', unlock: 'rank:5' },
  { id: 'crown', slot: 'hat', name: 'Coroa de pixel', color: '#ffd54a', unlock: 'rank:6' },
  { id: 'cap', slot: 'hat', name: 'Boné', color: '#ff5d73', unlock: 'ach:streak-7' },
  { id: 'beanie', slot: 'hat', name: 'Gorro', color: '#7aa2ff', unlock: 'ach:desafios-10' },
  { id: 'gradcap', slot: 'hat', name: 'Capelo', color: '#1d1d2b', unlock: 'ach:mes-6' },
];
