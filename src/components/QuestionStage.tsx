import type { CSSProperties, ReactNode } from 'react';
import type { Category, ChoiceQuestion } from '../types';
import { letter } from '../utils';

interface Props {
  question: ChoiceQuestion;
  category?: Category;
  /** Nombre de propositions visibles. */
  revealed: number;
  showAnswer: boolean;
  /** Bandeau au-dessus de la question (numéro, points, joueur du joker…). */
  header?: ReactNode;
  variant?: 'normal' | 'joker' | 'special';
  compact?: boolean;
}

/** Affichage « plateau télé » d'une question et de ses propositions. */
export default function QuestionStage({
  question,
  category,
  revealed,
  showAnswer,
  header,
  variant = 'normal',
  compact,
}: Props) {
  const accent =
    variant === 'joker' ? '#b5179e' : variant === 'special' ? '#2ec4b6' : (category?.color ?? '#f5b301');
  const style = {
    '--accent': accent,
    '--q-font': category?.font,
  } as CSSProperties;
  const many = question.choices.length > 4;

  return (
    <div className={`qstage ${variant} ${compact ? 'compact' : ''}`} style={style}>
      {category?.backgroundImage && (
        <div className="qstage-bg" style={{ backgroundImage: `url("${category.backgroundImage}")` }} />
      )}
      <div className="qstage-top">
        {category && <div className="category-banner">{category.name}</div>}
        {header}
      </div>

      {question.image && (
        <div className="qstage-image">
          <img src={question.image} alt="" />
        </div>
      )}

      <div className="qbox-wrap">
        <div className="qbox">{question.text || <em className="muted">(énoncé vide)</em>}</div>
      </div>

      <div className={`choices ${many ? 'many' : ''}`}>
        {question.choices.map((c, i) => {
          const visible = i < revealed || showAnswer;
          const correct = showAnswer && i === question.correctIndex;
          const dim = showAnswer && i !== question.correctIndex;
          return (
            <div
              key={i}
              className={`choice ${visible ? 'visible' : ''} ${correct ? 'correct' : ''} ${dim ? 'dim' : ''}`}
            >
              <span className="choice-letter">{letter(i)}:</span>
              <span className="choice-text">{visible ? c : ''}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
