/**
 * Règle de score d'une question pour un joueur.
 *
 * - Sans joker : les points de la question s'il a juste, sinon 0.
 * - Faux + joker réussi : les points de la question.
 * - Faux + joker raté : 0 (comme sans joker).
 * - Juste + joker réussi : 3 fois les points de la question.
 * - Juste + joker raté : 0 (comme s'il avait eu faux).
 */
export function scoreFor(
  points: number,
  correct: boolean,
  usedJoker: boolean,
  jokerSuccess: boolean,
): number {
  if (!usedJoker) return correct ? points : 0;
  if (!jokerSuccess) return 0;
  return correct ? points * 3 : points;
}

export const JOKER_MULTIPLIER = 3;
