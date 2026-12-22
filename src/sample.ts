import { FONT_OPTIONS } from './storage';
import type { PlayerProfile, QuestionSet } from './types';

// Données d'exemple chargées au premier lancement (modifiables / supprimables).

export const SAMPLE_SET: QuestionSet = {
  id: 'exemple-noel',
  title: 'Exemple — Quiz de Noël',
  updatedAt: 0,
  categories: [
    { id: 'cat-noel', name: 'Traditions de Noël', color: '#e63946', font: FONT_OPTIONS[1].value },
    { id: 'cat-cine', name: 'Cinéma', color: '#4cc9f0', font: FONT_OPTIONS[2].value },
    { id: 'cat-cuisine', name: 'Cuisine', color: '#f5b301', font: FONT_OPTIONS[3].value },
  ],
  questions: [
    {
      id: 'q1',
      categoryId: 'cat-noel',
      text: 'Dans quel pays la tradition du sapin de Noël décoré serait-elle née ?',
      choices: ['Allemagne / Alsace', 'Italie', 'Canada', 'Japon'],
      correctIndex: 0,
      points: 1,
    },
    {
      id: 'q2',
      categoryId: 'cat-cuisine',
      text: 'Combien de desserts compte la tradition provençale de Noël ?',
      choices: ['3', '7', '13', '24'],
      correctIndex: 2,
      points: 2,
    },
    {
      id: 'q3',
      categoryId: 'cat-cine',
      text: 'Dans « Maman, j’ai raté l’avion », dans quelle ville part la famille ?',
      choices: ['Londres', 'Paris', 'Rome'],
      correctIndex: 1,
      points: 2,
    },
    {
      id: 'q4',
      categoryId: 'cat-noel',
      text: 'Combien de rennes tirent traditionnellement le traîneau du Père Noël (sans compter Rudolph) ?',
      choices: ['6', '8', '10', '12', '4'],
      correctIndex: 1,
      points: 3,
    },
    {
      id: 'q5',
      text: 'Question bonus : quelle est la couleur du costume du Père Noël popularisé au XXe siècle ?',
      choices: ['Vert', 'Rouge'],
      correctIndex: 1,
      points: 5,
    },
  ],
  specialJoker: {
    enabled: true,
    theme: 'Les dessins animés',
    questionsBeforeEnd: 2,
    count: 1,
    questions: [
      { id: 'sj1', text: 'Comment s’appelle le bonhomme de neige de « La Reine des neiges » ?', choices: ['Olaf', 'Sven', 'Kristoff'], correctIndex: 0 },
      { id: 'sj2', text: 'Dans quel film Disney entend-on « Hakuna Matata » ?', choices: ['Aladdin', 'Le Roi lion', 'Tarzan', 'Mulan'], correctIndex: 1 },
      { id: 'sj3', text: 'Quelle est la couleur du nez de Rudolph ?', choices: ['Rouge', 'Bleu'], correctIndex: 0 },
      { id: 'sj4', text: 'Comment s’appelle le cow-boy de « Toy Story » ?', choices: ['Buzz', 'Woody', 'Jessie'], correctIndex: 1 },
    ],
  },
};

export const SAMPLE_PLAYERS: PlayerProfile[] = [
  {
    id: 'p-exemple-1',
    name: 'Joueur exemple 1',
    emoji: '🎅',
    color: '#e63946',
    jokers: [
      { id: 'j11', text: 'Quel est ton plat préféré du réveillon ? (selon les autres)', choices: ['Foie gras', 'Bûche', 'Huîtres'], correctIndex: 0 },
      { id: 'j12', text: 'Combien de cadeaux as-tu ouverts l’an dernier ?', choices: ['Moins de 3', '3 à 6', 'Plus de 6'], correctIndex: 1 },
      { id: 'j13', text: 'Ta chanson de Noël préférée ?', choices: ['Petit Papa Noël', 'All I Want for Christmas', 'Vive le vent', 'Jingle Bell Rock'], correctIndex: 1 },
    ],
  },
  {
    id: 'p-exemple-2',
    name: 'Joueur exemple 2',
    emoji: '🦌',
    color: '#4cc9f0',
    jokers: [
      { id: 'j21', text: 'Dans quelle ville es-tu né(e) ?', choices: ['Lyon', 'Marseille', 'Lille', 'Nantes'], correctIndex: 2 },
      { id: 'j22', text: 'Quel était ton premier métier rêvé ?', choices: ['Pompier', 'Astronaute'], correctIndex: 0 },
      { id: 'j23', text: 'Ton film de Noël préféré ?', choices: ['Le Père Noël est une ordure', 'Love Actually', 'Elfe'], correctIndex: 0 },
    ],
  },
  {
    id: 'p-exemple-3',
    name: 'Joueur exemple 3',
    emoji: '⛄',
    color: '#80ed99',
    jokers: [
      { id: 'j31', text: 'Quel animal as-tu eu enfant ?', choices: ['Chat', 'Chien', 'Lapin', 'Poisson rouge'], correctIndex: 3 },
      { id: 'j32', text: 'Ta saison préférée ?', choices: ['Hiver', 'Été'], correctIndex: 0 },
      { id: 'j33', text: 'Ton sport favori ?', choices: ['Ski', 'Foot', 'Tennis'], correctIndex: 0 },
    ],
  },
];
