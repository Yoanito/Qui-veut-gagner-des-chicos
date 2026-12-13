import { scoreFor } from './scoring';
import type {
  GamePlayer,
  GameProgress,
  GameState,
  JokerToken,
  PlayerProfile,
  Question,
  QuestionSet,
  RoundResult,
} from './types';
import { uid } from './utils';

export const DEFAULT_JOKERS = 3;
const MAX_UNDO = 100;

export function availableTokens(p: GamePlayer): JokerToken[] {
  return p.tokens.filter((t) => !t.usedOnQuestionId);
}

/** Prochaine question joker non utilisée du joueur, ou null s'il n'en a plus. */
export function nextJokerQuestionId(p: GamePlayer): string | null {
  const q = p.personalJokers.find((j) => !p.usedJokerQuestionIds.includes(j.id));
  return q ? q.id : null;
}

export function createGame(
  set: QuestionSet,
  profiles: PlayerProfile[],
  jokersPerPlayer = DEFAULT_JOKERS,
): GameState {
  const players: GamePlayer[] = profiles.map((pr) => ({
    id: pr.id,
    name: pr.name,
    emoji: pr.emoji,
    color: pr.color,
    score: 0,
    tokens: Array.from({ length: jokersPerPlayer }, () => ({
      id: uid(),
      type: 'standard',
      source: 'depart',
    })),
    personalJokers: structuredClone(pr.jokers),
    usedJokerQuestionIds: [],
  }));
  return {
    id: uid(),
    startedAt: Date.now(),
    set: structuredClone(set),
    progress: freshRound({
      players,
      qIndex: 0,
      phase: 'question',
      revealed: 0,
      correct: {},
      jokerPlayers: [],
      jokerCursor: 0,
      jokerQuestionFor: {},
      jokerSuccess: {},
      history: [],
    }),
    undo: [],
  };
}

function freshRound(p: GameProgress): GameProgress {
  return {
    ...p,
    phase: 'question',
    revealed: 0,
    correct: {},
    jokerPlayers: [],
    jokerCursor: 0,
    jokerQuestionFor: {},
    jokerSuccess: {},
  };
}

export function currentQuestion(g: GameState): Question | undefined {
  return g.set.questions[g.progress.qIndex];
}

export function currentJokerPlayer(g: GameState): GamePlayer | undefined {
  const id = g.progress.jokerPlayers[g.progress.jokerCursor];
  return g.progress.players.find((p) => p.id === id);
}

export function currentJokerQuestion(g: GameState) {
  const player = currentJokerPlayer(g);
  if (!player) return undefined;
  const qid = g.progress.jokerQuestionFor[player.id];
  return player.personalJokers.find((j) => j.id === qid);
}

/** Calcule les points de la question pour chaque joueur. */
export function computeRound(question: Question, p: GameProgress): RoundResult {
  return {
    questionId: question.id,
    results: p.players.map((pl) => {
      const correct = !!p.correct[pl.id];
      const usedJoker = p.jokerPlayers.includes(pl.id);
      const jokerSuccess = usedJoker ? !!p.jokerSuccess[pl.id] : undefined;
      return {
        playerId: pl.id,
        correct,
        usedJoker,
        jokerQuestionId: usedJoker ? (p.jokerQuestionFor[pl.id] ?? undefined) : undefined,
        jokerSuccess,
        points: scoreFor(question.points, correct, usedJoker, !!jokerSuccess),
      };
    }),
  };
}

function finishRound(question: Question, p: GameProgress): GameProgress {
  const round = computeRound(question, p);
  return {
    ...p,
    phase: 'roundSummary',
    players: p.players.map((pl) => {
      const r = round.results.find((x) => x.playerId === pl.id)!;
      return { ...pl, score: pl.score + r.points };
    }),
    history: [...p.history, round],
  };
}

export type GameAction =
  | { type: 'next' }
  | { type: 'revealAll' }
  | { type: 'toggleCorrect'; playerId: string }
  | { type: 'setAllCorrect'; value: boolean }
  | { type: 'toggleJokerPlayer'; playerId: string }
  | { type: 'chooseJokerQuestion'; playerId: string; jokerQuestionId: string | null }
  | { type: 'jokerResult'; success: boolean }
  | { type: 'adjustScore'; playerId: string; delta: number }
  | { type: 'endGame' }
  | { type: 'undo' };

/** Peut-on avancer avec l'action « Suivant » dans la phase actuelle ? */
export function canAdvance(g: GameState): boolean {
  return g.progress.phase !== 'jokerAnswer' && g.progress.phase !== 'final';
}

function advance(g: GameState): GameProgress {
  const p = g.progress;
  const q = currentQuestion(g);
  if (!q) return { ...p, phase: 'final' };

  switch (p.phase) {
    case 'question':
      if (p.revealed < q.choices.length) return { ...p, revealed: p.revealed + 1 };
      return { ...p, phase: 'answer' };
    case 'answer':
      return { ...p, phase: 'grading' };
    case 'grading':
      if (p.players.some((pl) => availableTokens(pl).length > 0)) {
        return { ...p, phase: 'jokerSelect', jokerPlayers: [] };
      }
      return finishRound(q, p);
    case 'jokerSelect': {
      if (p.jokerPlayers.length === 0) return finishRound(q, p);
      const jokerQuestionFor: Record<string, string | null> = {};
      const players = p.players.map((pl) => {
        if (!p.jokerPlayers.includes(pl.id)) return pl;
        jokerQuestionFor[pl.id] = nextJokerQuestionId(pl);
        const token = availableTokens(pl)[0];
        return {
          ...pl,
          tokens: pl.tokens.map((t) => (t.id === token.id ? { ...t, usedOnQuestionId: q.id } : t)),
        };
      });
      // Ordre de passage : celui de la liste des joueurs.
      const order = p.players.filter((pl) => p.jokerPlayers.includes(pl.id)).map((pl) => pl.id);
      return {
        ...p,
        players,
        jokerPlayers: order,
        jokerCursor: 0,
        jokerQuestionFor,
        jokerSuccess: {},
        phase: 'jokerIntro',
      };
    }
    case 'jokerIntro': {
      const pid = p.jokerPlayers[p.jokerCursor];
      const hasQuestion = !!p.jokerQuestionFor[pid];
      return { ...p, revealed: 0, phase: hasQuestion ? 'jokerQuestion' : 'jokerAnswer' };
    }
    case 'jokerQuestion': {
      const jq = currentJokerQuestion(g);
      if (jq && p.revealed < jq.choices.length) return { ...p, revealed: p.revealed + 1 };
      return { ...p, phase: 'jokerAnswer' };
    }
    case 'roundSummary': {
      if (p.qIndex + 1 >= g.set.questions.length) return { ...p, phase: 'final' };
      return freshRound({ ...p, qIndex: p.qIndex + 1 });
    }
    default:
      return p;
  }
}

function step(g: GameState, a: GameAction): GameProgress {
  const p = g.progress;
  switch (a.type) {
    case 'next':
      return advance(g);
    case 'revealAll': {
      const jq = p.phase === 'jokerQuestion' ? currentJokerQuestion(g) : currentQuestion(g);
      return jq ? { ...p, revealed: jq.choices.length } : p;
    }
    case 'toggleCorrect':
      if (p.phase !== 'grading') return p;
      return { ...p, correct: { ...p.correct, [a.playerId]: !p.correct[a.playerId] } };
    case 'setAllCorrect':
      if (p.phase !== 'grading') return p;
      return {
        ...p,
        correct: Object.fromEntries(p.players.map((pl) => [pl.id, a.value])),
      };
    case 'toggleJokerPlayer': {
      if (p.phase !== 'jokerSelect') return p;
      const pl = p.players.find((x) => x.id === a.playerId);
      if (!pl) return p;
      if (p.jokerPlayers.includes(a.playerId)) {
        return { ...p, jokerPlayers: p.jokerPlayers.filter((id) => id !== a.playerId) };
      }
      if (availableTokens(pl).length === 0) return p;
      return { ...p, jokerPlayers: [...p.jokerPlayers, a.playerId] };
    }
    case 'chooseJokerQuestion':
      if (p.phase !== 'jokerIntro') return p;
      return { ...p, jokerQuestionFor: { ...p.jokerQuestionFor, [a.playerId]: a.jokerQuestionId } };
    case 'jokerResult': {
      if (p.phase !== 'jokerAnswer') return p;
      const pid = p.jokerPlayers[p.jokerCursor];
      const jqId = p.jokerQuestionFor[pid];
      const players = p.players.map((pl) =>
        pl.id === pid && jqId
          ? { ...pl, usedJokerQuestionIds: [...pl.usedJokerQuestionIds, jqId] }
          : pl,
      );
      const next: GameProgress = {
        ...p,
        players,
        jokerSuccess: { ...p.jokerSuccess, [pid]: a.success },
      };
      if (p.jokerCursor + 1 < p.jokerPlayers.length) {
        return { ...next, jokerCursor: p.jokerCursor + 1, revealed: 0, phase: 'jokerIntro' };
      }
      const q = currentQuestion(g);
      return q ? finishRound(q, next) : { ...next, phase: 'final' };
    }
    case 'adjustScore':
      return {
        ...p,
        players: p.players.map((pl) =>
          pl.id === a.playerId ? { ...pl, score: pl.score + a.delta } : pl,
        ),
      };
    case 'endGame':
      return { ...p, phase: 'final' };
    default:
      return p;
  }
}

export function gameReducer(g: GameState, a: GameAction): GameState {
  if (a.type === 'undo') {
    if (g.undo.length === 0) return g;
    return { ...g, progress: g.undo[g.undo.length - 1], undo: g.undo.slice(0, -1) };
  }
  const progress = step(g, a);
  if (progress === g.progress) return g;
  return { ...g, progress, undo: [...g.undo, g.progress].slice(-MAX_UNDO) };
}

export function ranking(players: GamePlayer[]): { player: GamePlayer; rank: number }[] {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return sorted.map((player) => ({
    player,
    rank: sorted.findIndex((x) => x.score === player.score) + 1,
  }));
}
