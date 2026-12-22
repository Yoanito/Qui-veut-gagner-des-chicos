import { scoreFor } from './scoring';
import type {
  GamePlayer,
  GameProgress,
  GameState,
  JokerQuestion,
  JokerToken,
  JokerType,
  PlayerProfile,
  Question,
  QuestionSet,
  RoundResult,
} from './types';
import { uid } from './utils';

export const DEFAULT_JOKERS = 3;
const MAX_UNDO = 100;

export function availableTokens(p: GamePlayer, type?: JokerType): JokerToken[] {
  return p.tokens.filter((t) => !t.usedOnQuestionId && (!type || t.type === type));
}

export const JOKER_TYPES: JokerType[] = ['standard', 'special'];

/**
 * Index de la question avant laquelle les jokers spéciaux sont distribués
 * (ex. 10 questions, 5 de la fin → avant la question d'index 5, la 6e),
 * ou -1 si le joker spécial n'est pas activé.
 */
export function specialAwardIndex(set: QuestionSet): number {
  const sj = set.specialJoker;
  if (!sj?.enabled || sj.count <= 0 || set.questions.length === 0) return -1;
  return Math.max(0, set.questions.length - Math.max(1, sj.questionsBeforeEnd));
}

/** Donne les jokers spéciaux à tous les joueurs et affiche l'annonce. */
function awardSpecial(p: GameProgress, set: QuestionSet): GameProgress {
  const count = set.specialJoker?.count ?? 0;
  return {
    ...p,
    phase: 'specialAward',
    specialAwarded: true,
    players: p.players.map((pl) => ({
      ...pl,
      tokens: [
        ...pl.tokens,
        ...Array.from({ length: count }, () => ({
          id: uid(),
          type: 'special' as const,
          source: `special-avant-question-${p.qIndex + 1}`,
        })),
      ],
    })),
  };
}

/** Prochaine question non utilisée de la réserve du joker spécial. */
function nextSpecialQuestionId(set: QuestionSet, excluded: string[]): string | null {
  const q = set.specialJoker?.questions.find((j) => !excluded.includes(j.id));
  return q ? q.id : null;
}

/** Questions joker parmi lesquelles l'animateur peut choisir pour ce joueur. */
export function jokerQuestionPool(g: GameState, playerId: string): JokerQuestion[] {
  const p = g.progress;
  const pl = p.players.find((x) => x.id === playerId);
  if (!pl) return [];
  if (p.jokerTypeFor?.[playerId] === 'special') {
    const used = p.usedSpecialQuestionIds ?? [];
    const takenByOthers = Object.entries(p.jokerQuestionFor)
      .filter(([pid, qid]) => pid !== playerId && qid && p.jokerTypeFor?.[pid] === 'special')
      .map(([, qid]) => qid as string);
    return (g.set.specialJoker?.questions ?? []).filter(
      (q) => !used.includes(q.id) && !takenByOthers.includes(q.id),
    );
  }
  return pl.personalJokers.filter((j) => !pl.usedJokerQuestionIds.includes(j.id));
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
  let progress = freshRound({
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
    specialAwarded: false,
    usedSpecialQuestionIds: [],
  });
  if (specialAwardIndex(set) === 0) progress = awardSpecial(progress, set);
  return { id: uid(), startedAt: Date.now(), set: structuredClone(set), progress, undo: [] };
}

function freshRound(p: GameProgress): GameProgress {
  return {
    ...p,
    phase: 'question',
    revealed: 0,
    correct: {},
    jokerPlayers: [],
    jokerTypeFor: {},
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

export function currentJokerType(g: GameState): JokerType {
  const player = currentJokerPlayer(g);
  return (player && g.progress.jokerTypeFor?.[player.id]) || 'standard';
}

export function currentJokerQuestion(g: GameState): JokerQuestion | undefined {
  const player = currentJokerPlayer(g);
  if (!player) return undefined;
  const qid = g.progress.jokerQuestionFor[player.id];
  const pool =
    currentJokerType(g) === 'special' ? (g.set.specialJoker?.questions ?? []) : player.personalJokers;
  return pool.find((j) => j.id === qid);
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
        jokerType: usedJoker ? (p.jokerTypeFor?.[pl.id] ?? 'standard') : undefined,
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
  | { type: 'toggleJokerPlayer'; playerId: string; jokerType?: JokerType }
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
    case 'specialAward':
      return { ...p, phase: 'question' };
    case 'jokerSelect': {
      if (p.jokerPlayers.length === 0) return finishRound(q, p);
      const jokerQuestionFor: Record<string, string | null> = {};
      const typeFor = p.jokerTypeFor ?? {};
      const specialTaken = [...(p.usedSpecialQuestionIds ?? [])];
      const players = p.players.map((pl) => {
        if (!p.jokerPlayers.includes(pl.id)) return pl;
        const type = typeFor[pl.id] ?? 'standard';
        if (type === 'special') {
          const id = nextSpecialQuestionId(g.set, specialTaken);
          if (id) specialTaken.push(id);
          jokerQuestionFor[pl.id] = id;
        } else {
          jokerQuestionFor[pl.id] = nextJokerQuestionId(pl);
        }
        const token = availableTokens(pl, type)[0] ?? availableTokens(pl)[0];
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
      const nextIndex = p.qIndex + 1;
      if (nextIndex >= g.set.questions.length) return { ...p, phase: 'final' };
      const next = freshRound({ ...p, qIndex: nextIndex });
      const awardAt = specialAwardIndex(g.set);
      if (awardAt >= 0 && !p.specialAwarded && nextIndex >= awardAt) return awardSpecial(next, g.set);
      return next;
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
      // Chaque clic passe au type de joker suivant que le joueur possède :
      // aucun → joker → joker spécial → aucun.
      if (p.phase !== 'jokerSelect') return p;
      const pl = p.players.find((x) => x.id === a.playerId);
      if (!pl) return p;
      const owned = JOKER_TYPES.filter((t) => availableTokens(pl, t).length > 0);
      const typeFor = p.jokerTypeFor ?? {};
      const selected = p.jokerPlayers.includes(a.playerId);
      const current = selected ? (typeFor[a.playerId] ?? 'standard') : null;
      const nextType = a.jokerType
        ? a.jokerType === current
          ? null
          : a.jokerType
        : current === null
          ? owned[0]
          : owned[owned.indexOf(current) + 1];
      if (!nextType || !owned.includes(nextType)) {
        if (!selected) return p;
        const { [a.playerId]: _removed, ...rest } = typeFor;
        return { ...p, jokerPlayers: p.jokerPlayers.filter((id) => id !== a.playerId), jokerTypeFor: rest };
      }
      return {
        ...p,
        jokerPlayers: selected ? p.jokerPlayers : [...p.jokerPlayers, a.playerId],
        jokerTypeFor: { ...typeFor, [a.playerId]: nextType },
      };
    }
    case 'chooseJokerQuestion':
      if (p.phase !== 'jokerIntro') return p;
      return { ...p, jokerQuestionFor: { ...p.jokerQuestionFor, [a.playerId]: a.jokerQuestionId } };
    case 'jokerResult': {
      if (p.phase !== 'jokerAnswer') return p;
      const pid = p.jokerPlayers[p.jokerCursor];
      const jqId = p.jokerQuestionFor[pid];
      const special = p.jokerTypeFor?.[pid] === 'special';
      const players = p.players.map((pl) =>
        pl.id === pid && jqId && !special
          ? { ...pl, usedJokerQuestionIds: [...pl.usedJokerQuestionIds, jqId] }
          : pl,
      );
      const next: GameProgress = {
        ...p,
        players,
        usedSpecialQuestionIds:
          special && jqId
            ? [...(p.usedSpecialQuestionIds ?? []), jqId]
            : (p.usedSpecialQuestionIds ?? []),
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
