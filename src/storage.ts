import { del, get, set } from 'idb-keyval';
import type {
  Category,
  ChoiceQuestion,
  GameState,
  PlayerProfile,
  Question,
  QuestionSet,
  SpecialJokerConfig,
} from './types';
import { uid } from './utils';

// Les données sont gardées dans le navigateur (IndexedDB), ce qui supporte
// les images intégrées mieux que localStorage. La partie en cours est
// sauvegardée à chaque action pour pouvoir reprendre après un plantage.

const KEYS = { sets: 'qvgc:sets', players: 'qvgc:players', game: 'qvgc:game' };

export const loadSets = async () => ((await get(KEYS.sets)) as QuestionSet[] | undefined) ?? null;
export const saveSets = (s: QuestionSet[]) => set(KEYS.sets, s);
export const loadPlayers = async () =>
  ((await get(KEYS.players)) as PlayerProfile[] | undefined) ?? null;
export const savePlayers = (p: PlayerProfile[]) => set(KEYS.players, p);
export const loadGame = async () => ((await get(KEYS.game)) as GameState | undefined) ?? null;
export const saveGame = (g: GameState) => set(KEYS.game, g);
export const clearGame = () => del(KEYS.game);

// ---------------------------------------------------------------------------
// Format des fichiers JSON (export / import)
// ---------------------------------------------------------------------------

export const QUESTIONS_FILE_TYPE = 'qui-veut-gagner-des-chicos/questions';
export const PLAYERS_FILE_TYPE = 'qui-veut-gagner-des-chicos/joueurs';
export const FILE_VERSION = 1;

export function exportSet(s: QuestionSet) {
  const { id: _id, updatedAt: _u, ...rest } = s;
  return { type: QUESTIONS_FILE_TYPE, version: FILE_VERSION, ...rest };
}

export function exportPlayers(players: PlayerProfile[]) {
  return { type: PLAYERS_FILE_TYPE, version: FILE_VERSION, players };
}

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
type Obj = Record<string, unknown>;

function parseChoiceQuestion(raw: Obj): ChoiceQuestion {
  const choices = arr(raw.choices).map((c) => str(c));
  while (choices.length < 2) choices.push('');
  const correctIndex = Math.min(Math.max(0, num(raw.correctIndex, 0)), choices.length - 1);
  return {
    id: str(raw.id) || uid(),
    text: str(raw.text),
    choices,
    correctIndex,
    image: str(raw.image) || undefined,
  };
}

/** Lit un fichier de questions (tolérant : complète les champs manquants). */
export function parseSet(data: unknown): QuestionSet {
  if (!data || typeof data !== 'object') throw new Error('Fichier vide ou invalide.');
  const raw = data as Obj;
  if (raw.type && raw.type !== QUESTIONS_FILE_TYPE) {
    throw new Error("Ce fichier n'est pas une suite de questions.");
  }
  if (!Array.isArray(raw.questions)) throw new Error('Aucune liste « questions » dans le fichier.');
  const categories: Category[] = arr(raw.categories).map((c) => {
    const o = c as Obj;
    return {
      id: str(o.id) || uid(),
      name: str(o.name, 'Catégorie'),
      color: str(o.color, '#f5b301'),
      font: str(o.font, FONT_OPTIONS[0].value),
      backgroundImage: str(o.backgroundImage) || undefined,
    };
  });
  const questions: Question[] = arr(raw.questions).map((q) => {
    const o = q as Obj;
    const catId = str(o.categoryId);
    return {
      ...parseChoiceQuestion(o),
      points: num(o.points, 1),
      categoryId: categories.some((c) => c.id === catId) ? catId : undefined,
    };
  });
  const sj = raw.specialJoker as Obj | undefined;
  const specialJoker: SpecialJokerConfig | undefined =
    sj && typeof sj === 'object'
      ? {
          enabled: sj.enabled !== false,
          theme: str(sj.theme),
          questionsBeforeEnd: Math.max(1, num(sj.questionsBeforeEnd, 5)),
          count: Math.max(0, num(sj.count, 1)),
          questions: arr(sj.questions).map((j) => parseChoiceQuestion(j as Obj)),
        }
      : undefined;
  return {
    id: uid(),
    title: str(raw.title, 'Suite importée'),
    categories,
    questions,
    ...(specialJoker ? { specialJoker } : {}),
    updatedAt: Date.now(),
  };
}

/** Lit un fichier de joueurs (un seul profil ou une liste). */
export function parsePlayers(data: unknown): PlayerProfile[] {
  if (!data || typeof data !== 'object') throw new Error('Fichier vide ou invalide.');
  const raw = data as Obj;
  if (raw.type && raw.type !== PLAYERS_FILE_TYPE) {
    throw new Error("Ce fichier n'est pas une liste de joueurs.");
  }
  const list = Array.isArray(raw.players) ? raw.players : [raw];
  return list.map((p) => {
    const o = p as Obj;
    return {
      id: str(o.id) || uid(),
      name: str(o.name, 'Joueur'),
      emoji: str(o.emoji, '🎅'),
      color: str(o.color, '#e63946'),
      jokers: arr(o.jokers).map((j) => parseChoiceQuestion(j as Obj)),
    };
  });
}

/** Polices disponibles hors-ligne (polices système). */
export const FONT_OPTIONS = [
  { label: 'Plateau télé (sans empattement)', value: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif" },
  { label: 'Classique (avec empattement)', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Impact', value: "Impact, 'Arial Black', sans-serif" },
  { label: 'Manuscrite', value: "'Comic Sans MS', 'Segoe Print', 'Bradley Hand', cursive" },
  { label: 'Machine à écrire', value: "'Courier New', Courier, monospace" },
  { label: 'Élégante', value: "'Palatino Linotype', Palatino, 'Book Antiqua', serif" },
  { label: 'Arrondie', value: "'Trebuchet MS', Verdana, sans-serif" },
];
