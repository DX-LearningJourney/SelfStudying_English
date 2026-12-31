import { create } from 'zustand';
import type {
  ChallengeMatchResult,
  ChallengeRoom,
  ClientChallengeQuestion,
} from '../types/entities';

export interface RevealPayload {
  questionId: string;
  answer: string;
  explanation: string;
  playerResults: Array<{
    userId: string;
    displayName: string;
    isCorrect: boolean;
    submittedText: string;
    pointsAwarded: number;
    responseMs: number;
  }>;
}

export interface ScoreboardRow {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  isBot: boolean;
  score: number;
  correctCount: number;
  avgResponseMs: number;
  rank: number;
}

interface ChallengeState {
  inQueue: boolean;
  room: ChallengeRoom | null;
  activeMatchId: string | null;
  isSoloMatch: boolean;
  countdown: number | null;
  currentQuestion: ClientChallengeQuestion | null;
  answeredCurrent: boolean;
  reveal: RevealPayload | null;
  scoreboard: ScoreboardRow[];
  finalResult: ChallengeMatchResult | null;
  setQueue: (inQueue: boolean) => void;
  setRoom: (room: ChallengeRoom | null) => void;
  setMatchFound: (payload: { matchId: string; roomCode: string; isSolo: boolean }) => void;
  setCountdown: (seconds: number | null) => void;
  setQuestion: (q: ClientChallengeQuestion) => void;
  markAnswered: () => void;
  setReveal: (r: RevealPayload | null) => void;
  setScoreboard: (rows: ScoreboardRow[]) => void;
  setFinalResult: (r: ChallengeMatchResult | null) => void;
  resetChallenge: () => void;
}

export const useChallengeStore = create<ChallengeState>((set) => ({
  inQueue: false,
  room: null,
  activeMatchId: null,
  isSoloMatch: false,
  countdown: null,
  currentQuestion: null,
  answeredCurrent: false,
  reveal: null,
  scoreboard: [],
  finalResult: null,
  setQueue: (inQueue) => set({ inQueue }),
  setRoom: (room) => set({ room }),
  setMatchFound: ({ matchId, isSolo }) =>
    set({
      inQueue: false,
      activeMatchId: matchId,
      isSoloMatch: isSolo,
      finalResult: null,
      reveal: null,
      currentQuestion: null,
    }),
  setCountdown: (countdown) => set({ countdown }),
  setQuestion: (currentQuestion) =>
    set({ currentQuestion, countdown: null, answeredCurrent: false, reveal: null }),
  markAnswered: () => set({ answeredCurrent: true }),
  setReveal: (reveal) => set({ reveal }),
  setScoreboard: (scoreboard) => set({ scoreboard }),
  setFinalResult: (finalResult) =>
    set({ finalResult, currentQuestion: null, reveal: null, countdown: null }),
  resetChallenge: () =>
    set({
      inQueue: false,
      room: null,
      activeMatchId: null,
      isSoloMatch: false,
      countdown: null,
      currentQuestion: null,
      answeredCurrent: false,
      reveal: null,
      scoreboard: [],
      finalResult: null,
    }),
}));
