import { useState, type ReactNode } from 'react';
import type { Category, ChoiceQuestion } from '../types';
import QuestionStage from './QuestionStage';

interface Props {
  question: ChoiceQuestion;
  category?: Category;
  header?: ReactNode;
  variant?: 'normal' | 'joker' | 'special';
  onClose: () => void;
}

/** Aperçu plein écran d'une question telle qu'elle apparaîtra à la télé. */
export default function PreviewOverlay({ question, category, header, variant, onClose }: Props) {
  const [showAnswer, setShowAnswer] = useState(false);
  return (
    <div className="overlay stage-bg">
      <QuestionStage
        question={question}
        category={category}
        revealed={question.choices.length}
        showAnswer={showAnswer}
        header={header}
        variant={variant}
      />
      <div className="host-bar">
        <button className="btn" onClick={() => setShowAnswer((v) => !v)}>
          {showAnswer ? 'Masquer la réponse' : 'Montrer la réponse'}
        </button>
        <button className="btn btn-gold" onClick={onClose}>
          Fermer l'aperçu
        </button>
      </div>
    </div>
  );
}
