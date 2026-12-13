import { useState } from 'react';
import type { JokerQuestion, PlayerProfile } from '../types';
import { uid } from '../utils';
import ChoiceQuestionForm from './ChoiceQuestionForm';
import PreviewOverlay from './PreviewOverlay';

export const EMOJIS = ['🎅', '🤶', '🦌', '⛄', '🎄', '🎁', '🔔', '⭐', '🍪', '🥂', '🧦', '🕯️', '❄️', '🐧', '🦊', '🐻', '🦉', '🍷', '🎩', '👑'];
export const COLORS = ['#e63946', '#4cc9f0', '#80ed99', '#f5b301', '#b5179e', '#ff8fab', '#ffffff', '#ff7b00', '#9d4edd', '#2ec4b6'];

export function newProfile(index = 0): PlayerProfile {
  return {
    id: uid(),
    name: '',
    emoji: EMOJIS[index % EMOJIS.length],
    color: COLORS[index % COLORS.length],
    jokers: [],
  };
}

export const newJoker = (): JokerQuestion => ({
  id: uid(),
  text: '',
  choices: ['', '', ''],
  correctIndex: 0,
});

interface Props {
  value: PlayerProfile;
  onChange: (p: PlayerProfile) => void;
}

export default function PlayerProfileForm({ value, onChange }: Props) {
  const [preview, setPreview] = useState<JokerQuestion | null>(null);
  const setJoker = (id: string, j: JokerQuestion) =>
    onChange({ ...value, jokers: value.jokers.map((x) => (x.id === id ? j : x)) });

  return (
    <div className="player-form">
      <div className="row wrap">
        <input
          className="input input-title"
          placeholder="Nom du joueur"
          value={value.name}
          autoFocus={!value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </div>
      <div className="row wrap">
        <span className="small muted">Avatar :</span>
        {EMOJIS.map((e) => (
          <button
            key={e}
            className={`emoji-pick ${value.emoji === e ? 'active' : ''}`}
            onClick={() => onChange({ ...value, emoji: e })}
          >
            {e}
          </button>
        ))}
      </div>
      <div className="row wrap">
        <span className="small muted">Couleur :</span>
        {COLORS.map((c) => (
          <button
            key={c}
            className={`color-pick ${value.color === c ? 'active' : ''}`}
            style={{ background: c }}
            onClick={() => onChange({ ...value, color: c })}
            title={c}
          />
        ))}
      </div>

      <h3>Questions joker de {value.name || 'ce joueur'}</h3>
      <p className="muted small">
        Elles sont utilisées dans l'ordre (l'animateur peut en choisir une autre au moment du joker).
        Prévoyez-en au moins autant que de jokers.
      </p>
      {value.jokers.map((j, i) => (
        <div key={j.id} className="question-card">
          <div className="question-card-head">
            <strong>Joker {i + 1}</strong>
            <span className="spacer" />
            <button className="btn-icon" title="Aperçu" onClick={() => setPreview(j)}>
              👁
            </button>
            <button
              className="btn-icon"
              title="Supprimer"
              onClick={() => onChange({ ...value, jokers: value.jokers.filter((x) => x.id !== j.id) })}
            >
              🗑
            </button>
          </div>
          <ChoiceQuestionForm value={j} onChange={(nj) => setJoker(j.id, nj)} placeholder="Question personnelle" />
        </div>
      ))}
      <button className="btn" onClick={() => onChange({ ...value, jokers: [...value.jokers, newJoker()] })}>
        + Ajouter une question joker
      </button>

      {preview && (
        <PreviewOverlay
          question={preview}
          variant="joker"
          header={<div className="q-counter">Joker de {value.name}</div>}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
