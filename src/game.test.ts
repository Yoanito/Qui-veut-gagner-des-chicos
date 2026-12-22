import { describe, expect, it } from 'vitest';
import { availableTokens, createGame, gameReducer, specialAwardIndex, type GameAction } from './game';
import { SAMPLE_PLAYERS, SAMPLE_SET } from './sample';
import type { GameState } from './types';

const run = (g: GameState, ...actions: GameAction[]) => actions.reduce(gameReducer, g);
const next: GameAction = { type: 'next' };
const [a, b, c] = SAMPLE_PLAYERS.map((p) => p.id);

/** Amène la partie à la phase de correction de la question courante. */
function toGrading(g: GameState) {
  let s = g;
  while (s.progress.phase !== 'grading') s = gameReducer(s, next);
  return s;
}

describe('déroulé de partie', () => {
  it('révèle les propositions une à une puis la réponse', () => {
    let g = createGame(SAMPLE_SET, SAMPLE_PLAYERS);
    const n = SAMPLE_SET.questions[0].choices.length;
    for (let i = 0; i < n; i++) g = gameReducer(g, next);
    expect(g.progress.revealed).toBe(n);
    expect(g.progress.phase).toBe('question');
    g = gameReducer(g, next);
    expect(g.progress.phase).toBe('answer');
  });

  it('applique les règles de score avec plusieurs jokers enchaînés', () => {
    let g = toGrading(createGame(SAMPLE_SET, SAMPLE_PLAYERS)); // question à 1 point
    g = run(g, { type: 'toggleCorrect', playerId: a }, { type: 'toggleCorrect', playerId: b }, next);
    expect(g.progress.phase).toBe('jokerSelect');
    // A (juste) et C (faux) utilisent un joker ; B (juste) non.
    g = run(g, { type: 'toggleJokerPlayer', playerId: c }, { type: 'toggleJokerPlayer', playerId: a }, next);
    expect(g.progress.phase).toBe('jokerIntro');
    expect(g.progress.jokerPlayers).toEqual([a, c]); // ordre des joueurs
    // Joker de A : réussi
    g = run(g, next);
    expect(g.progress.phase).toBe('jokerQuestion');
    while (g.progress.phase !== 'jokerAnswer') g = gameReducer(g, next);
    g = run(g, { type: 'jokerResult', success: true });
    expect(g.progress.phase).toBe('jokerIntro');
    // Joker de C : réussi
    g = run(g, next, { type: 'revealAll' }, next, { type: 'jokerResult', success: true });
    expect(g.progress.phase).toBe('roundSummary');
    const score = (id: string) => g.progress.players.find((p) => p.id === id)!.score;
    expect(score(a)).toBe(3);
    expect(score(b)).toBe(1);
    expect(score(c)).toBe(1);
    const pa = g.progress.players.find((p) => p.id === a)!;
    expect(availableTokens(pa)).toHaveLength(2);
    expect(pa.usedJokerQuestionIds).toEqual(['j11']);
  });

  it('juste + joker raté = 0 point, et on ne peut plus jouer de joker sans jeton', () => {
    let g = createGame(SAMPLE_SET, SAMPLE_PLAYERS.slice(0, 1), 1);
    g = toGrading(g);
    g = run(g, { type: 'toggleCorrect', playerId: a }, next, { type: 'toggleJokerPlayer', playerId: a }, next);
    g = run(g, next, { type: 'revealAll' }, next, { type: 'jokerResult', success: false });
    expect(g.progress.players[0].score).toBe(0);
    g = run(g, next); // question suivante
    g = toGrading(g);
    g = run(g, { type: 'toggleCorrect', playerId: a }, next);
    // Plus aucun joker disponible : on passe directement aux résultats.
    expect(g.progress.phase).toBe('roundSummary');
    expect(g.progress.players[0].score).toBe(2);
  });

  it('annuler revient à l’état précédent', () => {
    let g = createGame(SAMPLE_SET, SAMPLE_PLAYERS);
    g = run(g, next, next);
    expect(g.progress.revealed).toBe(2);
    g = run(g, { type: 'undo' });
    expect(g.progress.revealed).toBe(1);
  });

  it('se termine par le classement final', () => {
    let g = createGame({ ...SAMPLE_SET, specialJoker: undefined }, SAMPLE_PLAYERS, 0);
    let guard = 0;
    while (g.progress.phase !== 'final' && guard++ < 500) g = gameReducer(g, next);
    expect(g.progress.phase).toBe('final');
    expect(g.progress.history).toHaveLength(SAMPLE_SET.questions.length);
  });
});

describe('joker spécial', () => {
  /** Avance jusqu'à la phase voulue (sans cocher personne). */
  function until(g: GameState, phase: string) {
    let s = g;
    let guard = 0;
    while (s.progress.phase !== phase && guard++ < 500) s = gameReducer(s, next);
    return s;
  }

  it('est distribué à tous avant la question située à N de la fin', () => {
    // 5 questions, 2 de la fin → avant la 4e question (index 3).
    expect(specialAwardIndex(SAMPLE_SET)).toBe(3);
    let g = createGame(SAMPLE_SET, SAMPLE_PLAYERS, 0);
    g = until(g, 'specialAward');
    expect(g.progress.qIndex).toBe(3);
    for (const p of g.progress.players) {
      expect(availableTokens(p, 'special')).toHaveLength(1);
      expect(availableTokens(p, 'standard')).toHaveLength(0);
    }
    g = gameReducer(g, next);
    expect(g.progress.phase).toBe('question');
    expect(g.progress.revealed).toBe(0);
  });

  it('un clic choisit le joker, un 2e le joker spécial, un 3e annule', () => {
    let g = until(createGame(SAMPLE_SET, SAMPLE_PLAYERS), 'specialAward');
    g = until(gameReducer(g, next), 'jokerSelect');
    const toggle: GameAction = { type: 'toggleJokerPlayer', playerId: a };
    g = run(g, toggle);
    expect(g.progress.jokerTypeFor?.[a]).toBe('standard');
    g = run(g, toggle);
    expect(g.progress.jokerTypeFor?.[a]).toBe('special');
    g = run(g, toggle);
    expect(g.progress.jokerPlayers).not.toContain(a);
  });

  it('tire des questions différentes de la réserve et compte les points comme un joker', () => {
    let g = until(createGame(SAMPLE_SET, SAMPLE_PLAYERS, 0), 'specialAward');
    g = until(gameReducer(g, next), 'grading');
    const pts = SAMPLE_SET.questions[3].points;
    g = run(g, { type: 'toggleCorrect', playerId: a }, next);
    g = run(
      g,
      { type: 'toggleJokerPlayer', playerId: a },
      { type: 'toggleJokerPlayer', playerId: b },
      next,
    );
    expect(g.progress.jokerQuestionFor).toEqual({ [a]: 'sj1', [b]: 'sj2' });
    g = run(g, next, { type: 'revealAll' }, next, { type: 'jokerResult', success: true });
    g = run(g, next, { type: 'revealAll' }, next, { type: 'jokerResult', success: true });
    expect(g.progress.phase).toBe('roundSummary');
    const score = (id: string) => g.progress.players.find((p) => p.id === id)!.score;
    expect(score(a)).toBe(pts * 3);
    expect(score(b)).toBe(pts);
    expect(g.progress.usedSpecialQuestionIds).toEqual(['sj1', 'sj2']);
    // Question suivante : C peut encore jouer le sien et reçoit la 3e question.
    g = until(gameReducer(g, next), 'jokerSelect');
    expect(availableTokens(g.progress.players.find((p) => p.id === a)!)).toHaveLength(0);
    g = run(g, { type: 'toggleJokerPlayer', playerId: c }, next);
    expect(g.progress.jokerQuestionFor[c]).toBe('sj3');
  });

  it('distribué dès le début si N dépasse le nombre de questions', () => {
    const set = { ...SAMPLE_SET, specialJoker: { ...SAMPLE_SET.specialJoker!, questionsBeforeEnd: 50 } };
    const g = createGame(set, SAMPLE_PLAYERS);
    expect(g.progress.phase).toBe('specialAward');
    expect(g.progress.qIndex).toBe(0);
  });
});
