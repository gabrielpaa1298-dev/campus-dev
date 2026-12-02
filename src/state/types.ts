import type { RoomId } from '../data/rooms';

export interface Appearance { skin: string; hair: string; hairStyle: 0 | 1 | 2; shirt: string; pants: string }

export interface DoneEntry { at: string; minutes: number; evidence?: string }
export interface ChallengeState { passed: boolean; attempts: number; code: string; passedAt?: string }
export interface QuizState { right: number; wrong: number; box: number; last: string }
export interface Project { id: string; title: string; url: string; at: string }
export interface AgendaItem { id: string; title: string; date: string; kind: 'prova' | 'trabalho' | 'aula' | 'outro'; done: boolean }
export interface Note { id: string; title: string; body: string; at: string }
export interface LogEntry { at: string; text: string; xp: number }
export interface CourseProgress { modules: Record<string, string>; cert?: string; certAt?: string; setup?: Record<number, string>; steps?: Record<string, number[]>; stepAt?: Record<string, string> }
export interface ChatMsg { role: 'user' | 'assistant'; content: string }

export interface GameState {
  version: 1;
  savedAt?: string;
  profile: {
    name: string;
    onboarded: boolean;
    startDate: string; // YYYY-MM-DD
    studyStart: string; // HH:MM
    appearance: Appearance;
    equipped: { hat?: string; glasses?: string; top?: string };
  };
  done: Record<string, DoneEntry>;
  /** missão adiada → dia do plano para onde foi movida */
  moved: Record<string, number>;
  /** dia do plano liberado antecipadamente (botão "adiantar") */
  unlockedDay: number;
  challenges: Record<string, ChallengeState>;
  courses: Record<string, CourseProgress>;
  quiz: Record<string, QuizState>;
  projects: Project[];
  agenda: AgendaItem[];
  notes: Note[];
  log: LogEntry[];
  studyMinutes: Record<string, number>; // por data
  xp: number;
  achievements: Record<string, string>;
  pomodoro: { completed: number; work: number; brk: number };
  settings: { sound: boolean; dayNight: 'auto' | 'day' | 'night' };
  mentor: ChatMsg[];
  pos?: { x: number; y: number };
}

export type MissionKind = 'curso' | 'pratica' | 'ingles' | 'revisao' | 'ia' | 'agenda';

export interface Mission {
  id: string;
  day: number;
  kind: MissionKind;
  title: string;
  detail: string;
  room: RoomId;
  minutes: number;
  mandatory: boolean;
  time?: string;
  /** como a missão é concluída */
  completion: 'checklist' | 'challenge' | 'quiz' | 'evidence';
  challengeId?: string;
  weekN: number;
  done: boolean;
  movedIn?: boolean;
}
