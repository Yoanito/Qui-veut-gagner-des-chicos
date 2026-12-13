import type { ChoiceQuestion } from '../types';
import { letter } from '../utils';
import ImageField from './ImageField';

interface Props<T extends ChoiceQuestion> {
  value: T;
  onChange: (q: T) => void;
  placeholder?: string;
}

/** Edition d'un énoncé + propositions (nombre variable) + bonne réponse. */
export default function ChoiceQuestionForm<T extends ChoiceQuestion>({
  value,
  onChange,
  placeholder = 'Énoncé de la question',
}: Props<T>) {
  const setChoice = (i: number, text: string) =>
    onChange({ ...value, choices: value.choices.map((c, j) => (j === i ? text : c)) });

  const removeChoice = (i: number) => {
    if (value.choices.length <= 2) return;
    const choices = value.choices.filter((_, j) => j !== i);
    let correctIndex = value.correctIndex;
    if (i === correctIndex) correctIndex = 0;
    else if (i < correctIndex) correctIndex -= 1;
    onChange({ ...value, choices, correctIndex });
  };

  return (
    <div className="cq-form">
      <textarea
        className="input cq-text"
        rows={2}
        value={value.text}
        placeholder={placeholder}
        onChange={(e) => onChange({ ...value, text: e.target.value })}
      />
      <div className="cq-choices">
        {value.choices.map((c, i) => (
          <div key={i} className={`cq-choice ${i === value.correctIndex ? 'is-correct' : ''}`}>
            <label className="cq-radio" title="Bonne réponse">
              <input
                type="radio"
                checked={i === value.correctIndex}
                onChange={() => onChange({ ...value, correctIndex: i })}
              />
              <span>{letter(i)}</span>
            </label>
            <input
              className="input"
              value={c}
              placeholder={`Proposition ${letter(i)}`}
              onChange={(e) => setChoice(i, e.target.value)}
            />
            <button
              className="btn-icon"
              title="Supprimer la proposition"
              disabled={value.choices.length <= 2}
              onClick={() => removeChoice(i)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <div className="row">
        <button
          className="btn btn-small"
          onClick={() => onChange({ ...value, choices: [...value.choices, ''] })}
        >
          + Proposition
        </button>
        <span className="muted small">Cochez le rond de la bonne réponse.</span>
      </div>
      <ImageField
        label="Image de la question"
        value={value.image}
        onChange={(image) => onChange({ ...value, image })}
      />
    </div>
  );
}
