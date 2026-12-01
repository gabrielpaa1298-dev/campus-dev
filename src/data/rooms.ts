export type RoomId =
  | 'quarto' | 'cursos' | 'faculdade'
  | 'biblioteca' | 'programacao' | 'projetos'
  | 'revisao' | 'ia' | 'conquistas';

export interface RoomDef {
  id: RoomId;
  name: string;
  purpose: string;
  /** posição na grade 3x3 do campus */
  col: number;
  row: number;
  floorA: string;
  floorB: string;
  wall: string;
  accent: string;
  /** cor da luz ambiente à noite */
  light: number;
}

export const ROOMS: RoomDef[] = [
  { id: 'quarto', name: 'Quarto pessoal', purpose: 'Rotina, planejamento do dia e guarda-roupa', col: 0, row: 0, floorA: '#8a5a3c', floorB: '#7d5134', wall: '#3b2a3f', accent: '#f2b880', light: 0xffc98a },
  { id: 'cursos', name: 'Sala de cursos', purpose: 'Cursos externos do cronograma (Full Stack Open, Rocketseat…)', col: 1, row: 0, floorA: '#3d4a6b', floorB: '#364262', wall: '#1f2540', accent: '#7aa2ff', light: 0x9db8ff },
  { id: 'faculdade', name: 'Sala da faculdade', purpose: 'Aulas do CS50, agenda de provas e trabalhos', col: 2, row: 0, floorA: '#6b5b4a', floorB: '#625342', wall: '#2c3a2e', accent: '#c9e4a6', light: 0xf3f0d0 },
  { id: 'biblioteca', name: 'Biblioteca', purpose: 'Inglês técnico, documentação e anotações', col: 0, row: 1, floorA: '#5a3d32', floorB: '#51362c', wall: '#2a1d1a', accent: '#e6b45a', light: 0xffd27a },
  { id: 'programacao', name: 'Sala de programação', purpose: 'Desafios de código com testes de verdade', col: 1, row: 1, floorA: '#1f2a33', floorB: '#1b252d', wall: '#0e1418', accent: '#3ee6a8', light: 0x5effc0 },
  { id: 'projetos', name: 'Laboratório de projetos', purpose: 'Projetos do portfólio e entregas semanais', col: 2, row: 1, floorA: '#4a4f57', floorB: '#43474e', wall: '#22252a', accent: '#ff9f43', light: 0xffb36b },
  { id: 'revisao', name: 'Sala de revisão', purpose: 'Flashcards e testes de conhecimento', col: 0, row: 2, floorA: '#4b3f63', floorB: '#43385a', wall: '#241d33', accent: '#c59bff', light: 0xd2b0ff },
  { id: 'ia', name: 'Laboratório de IA', purpose: 'Mentor Ada, APIs de IA e agentes', col: 1, row: 2, floorA: '#12303a', floorB: '#0f2a33', wall: '#08161b', accent: '#4fd8ff', light: 0x4fd8ff },
  { id: 'conquistas', name: 'Sala de conquistas', purpose: 'Troféus, níveis, árvore de habilidades e relatórios', col: 2, row: 2, floorA: '#5b4a1f', floorB: '#52421b', wall: '#2b220c', accent: '#ffd54a', light: 0xffe08a },
];

export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!;
