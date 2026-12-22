import { useState } from 'react';
import type { JokerQuestion, QuestionSet, SpecialJokerConfig } from '../types';
import ChoiceQuestionForm from './ChoiceQuestionForm';
import { newJoker } from './PlayerProfileForm';
import PreviewOverlay from './PreviewOverlay';

export const defaultSpecialJoker = (): SpecialJokerConfig => ({
  enabled: true,
  theme: '',
  questionsBeforeEnd: 5,
  count: 1,
  questions: [newJoker()],
});

interface Props {
  set: QuestionSet;
  onChange: (sj: SpecialJokerConfig | undefined) => void;
}

/** Réglages du joker spécial d'une suite : thème, moment, réserve de questions. */
export default function SpecialJokerEditor({ set, onChange }: Props) {
  const [preview, setPreview] = useState<JokerQuestion | null>(null);
  const sj = set.specialJoker;
  const total = set.questions.length;

  if (!sj?.enabled) {
    return (
      <section className="panel">
        <h3>Joker spécial</h3>
        <p className="muted small">
          À quelques questions de la fin, tous les joueurs reçoivent un joker spécial avec des questions sur un
          thème choisi. Mêmes règles de points qu’un joker classique.
        </p>
        <button
          className="btn"
          onClick={() => onChange(sj ? { ...sj, enabled: true } : defaultSpecialJoker())}
        >
          ✦ Activer le joker spécial
        </button>
      </section>
    );
  }

  const set_ = (patch: Partial<SpecialJokerConfig>) => onChange({ ...sj, ...patch });
  const firstQuestion = Math.max(1, total - sj.questionsBeforeEnd + 1);

  return (
    <section className="panel special-panel">
      <div className="row wrap">
        <h3>✦ Joker spécial</h3>
        <span className="spacer" />
        <button className="btn btn-small btn-ghost" onClick={() => set_({ enabled: false })}>
          Désactiver
        </button>
      </div>
      <div className="row wrap">
        <label className="row">
          Thème
          <input
            className="input"
            placeholder="ex. Harry Potter"
            value={sj.theme}
            onChange={(e) => set_({ theme: e.target.value })}
          />
        </label>
        <label className="row">
          Donné à
          <input
            type="number"
            className="input input-num"
            min={1}
            value={sj.questionsBeforeEnd}
            onChange={(e) => set_({ questionsBeforeEnd: Math.max(1, Number(e.target.value) || 1) })}
          />
          questions de la fin
        </label>
        <label className="row">
          Jokers par joueur
          <input
            type="number"
            className="input input-num"
            min={1}
            value={sj.count}
            onChange={(e) => set_({ count: Math.max(1, Number(e.target.value) || 1) })}
          />
        </label>
      </div>
      <p className="muted small">
        Annoncé juste avant la question {firstQuestion} sur {total}. Chaque joker spécial joué tire la question
        suivante de la réserve ci-dessous : prévoyez au moins une question par joueur.
      </p>

      {sj.questions.map((j, i) => (
        <div key={j.id} className="question-card">
          <div className="question-card-head">
            <strong>Question spéciale {i + 1}</strong>
            <span className="spacer" />
            <button className="btn-icon" title="Aperçu" onClick={() => setPreview(j)}>
              👁
            </button>
            <button
              className="btn-icon"
              title="Supprimer"
              onClick={() => set_({ questions: sj.questions.filter((x) => x.id !== j.id) })}
            >
              🗑
            </button>
          </div>
          <ChoiceQuestionForm
            value={j}
            placeholder="Question sur le thème"
            onChange={(nj) => set_({ questions: sj.questions.map((x) => (x.id === j.id ? nj : x)) })}
          />
        </div>
      ))}
      <button className="btn" onClick={() => set_({ questions: [...sj.questions, newJoker()] })}>
        + Ajouter une question spéciale
      </button>

      {preview && (
        <PreviewOverlay
          question={preview}
          variant="special"
          header={<div className="q-counter">Joker spécial · {sj.theme || 'thème'}</div>}
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}
