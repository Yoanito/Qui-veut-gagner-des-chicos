// ---------------------------------------------------------------------------
// Contenu : questions, catégories, joueurs et leurs jokers
// ---------------------------------------------------------------------------

/** Une question à choix multiples (sert aussi pour les jokers). */
export interface ChoiceQuestion {
  id: string;
  text: string;
  /** Propositions affichées A, B, C… (nombre variable, 2 minimum). */
  choices: string[];
  /** Index de la bonne réponse dans `choices`. */
  correctIndex: number;
  /** Image optionnelle (chemin du dossier public/ ou image intégrée en data URL). */
  image?: string;
}

/** Question de la partie : a une valeur en points et une catégorie éventuelle. */
export interface Question extends ChoiceQuestion {
  points: number;
  categoryId?: string;
}

/** Une question joker personnelle (pas de catégorie, pas de points propres). */
export type JokerQuestion = ChoiceQuestion;

export interface Category {
  id: string;
  name: string;
  /** Couleur d'accent (bandeau, contours). */
  color: string;
  /** Police CSS (font-family) utilisée pour la question. */
  font: string;
  /** Image de fond optionnelle pour les questions de cette catégorie. */
  backgroundImage?: string;
}

export interface QuestionSet {
  id: string;
  title: string;
  categories: Category[];
  questions: Question[];
  updatedAt: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  emoji: string;
  color: string;
  /** Questions joker préparées pour ce joueur, utilisées dans l'ordre. */
  jokers: JokerQuestion[];
}

// ---------------------------------------------------------------------------
// Partie en cours
// ---------------------------------------------------------------------------

/**
 * Un joker possédé par un joueur. Le champ `type` permet d'ajouter plus tard
 * d'autres sortes de jokers (ex. jokers regagnés en cours de partie).
 */
export interface JokerToken {
  id: string;
  type: string;
  /** Provenance du joker : 'depart' ou un identifiant de question/événement. */
  source: string;
  /** Question de la partie sur laquelle il a été utilisé. */
  usedOnQuestionId?: string;
}

export interface GamePlayer {
  id: string;
  name: string;
  emoji: string;
  color: string;
  score: number;
  tokens: JokerToken[];
  personalJokers: JokerQuestion[];
  usedJokerQuestionIds: string[];
}

export type Phase =
  | 'question' // question affichée, propositions révélées une à une
  | 'answer' // bonne réponse révélée
  | 'grading' // l'animateur coche les joueurs qui ont juste
  | 'jokerSelect' // l'animateur choisit qui utilise un joker
  | 'jokerIntro' // annonce du joker du joueur
  | 'jokerQuestion' // question joker affichée
  | 'jokerAnswer' // réponse du joker révélée, l'animateur valide
  | 'roundSummary' // points gagnés sur la question
  | 'final'; // classement final

export interface PlayerRoundResult {
  playerId: string;
  correct: boolean;
  usedJoker: boolean;
  jokerQuestionId?: string;
  jokerSuccess?: boolean;
  points: number;
}

export interface RoundResult {
  questionId: string;
  results: PlayerRoundResult[];
}

/** Partie « vivante » : tout ce qui change pendant le jeu (annulable). */
export interface GameProgress {
  players: GamePlayer[];
  qIndex: number;
  phase: Phase;
  revealed: number;
  correct: Record<string, boolean>;
  jokerPlayers: string[];
  jokerCursor: number;
  jokerQuestionFor: Record<string, string | null>;
  jokerSuccess: Record<string, boolean>;
  history: RoundResult[];
}

export interface GameState {
  id: string;
  startedAt: number;
  set: QuestionSet;
  progress: GameProgress;
  /** Etats précédents, pour le bouton « Annuler ». */
  undo: GameProgress[];
}
