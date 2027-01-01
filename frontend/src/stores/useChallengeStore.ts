import { create } from 'zustand';
import type {
  ChallengeChatMessage,
  ChallengeLobbyPlayer,
  ChallengeMatchResult,
  ChallengeOpenRoom,
  ChallengeRoom,
  ClientChallengeQuestion,
} from '../types/entities';

export type PixelCharacterId = 'knight' | 'mage' | 'archer' | 'cyber' | 'alchemist' | 'cat';

const HERO_STORAGE_KEY = 'selfstudy_pixel_hero';

function loadSavedCharacter(): PixelCharacterId {
  try {
    const raw = localStorage.getItem(HERO_STORAGE_KEY);
    if (raw === 'knight' || raw === 'mage' || raw === 'archer' || raw === 'cyber' || raw === 'alchemist' || raw === 'cat') {
      return raw;
    }
  } catch {
    // ignore storage restriction
  }
  return 'knight';
}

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
  characterId?: string;
  isBot: boolean;
  score: number;
  correctCount: number;
  avgResponseMs: number;
  rank: number;
}

interface ChallengeState {
  selectedCharacter: PixelCharacterId;
  socketConnected: boolean;
  onlinePlayers: ChallengeLobbyPlayer[];
  openRooms: ChallengeOpenRoom[];
  lobbyMessages: ChallengeChatMessage[];
  roomMessages: Record<string, ChallengeChatMessage[]>;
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
  setSelectedCharacter: (id: PixelCharacterId) => void;
  setSocketConnected: (connected: boolean) => void;
  setLobbyState: (payload: { onlinePlayers: ChallengeLobbyPlayer[]; openRooms: ChallengeOpenRoom[] }) => void;
  setChatHistory: (channel: string, messages: ChallengeChatMessage[]) => void;
  pushChatMessage: (msg: ChallengeChatMessage) => void;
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
  selectedCharacter: loadSavedCharacter(),
  socketConnected: false,
  onlinePlayers: [],
  openRooms: [],
  lobbyMessages: [],
  roomMessages: {},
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
  setSelectedCharacter: (id) => {
    try {
      localStorage.setItem(HERO_STORAGE_KEY, id);
    } catch {
      // ignore
    }
    set({ selectedCharacter: id });
  },
  setSocketConnected: (socketConnected) => set({ socketConnected }),
  setLobbyState: ({ onlinePlayers, openRooms }) => set({ onlinePlayers, openRooms }),
  setChatHistory: (channel, messages) =>
    set((s) =>
      channel === 'lobby'
        ? { lobbyMessages: messages }
        : { roomMessages: { ...s.roomMessages, [channel.toUpperCase()]: messages } },
    ),
  pushChatMessage: (msg) =>
    set((s) => {
      if (msg.channel === 'lobby') {
        if (s.lobbyMessages.some((m) => m.id === msg.id)) return s;
        return { lobbyMessages: [...s.lobbyMessages.slice(-39), msg] };
      }
      const key = msg.channel.toUpperCase();
      const prev = s.roomMessages[key] ?? [];
      if (prev.some((m) => m.id === msg.id)) return s;
      return { roomMessages: { ...s.roomMessages, [key]: [...prev.slice(-39), msg] } };
    }),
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
