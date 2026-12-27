import type { Screen } from '../App';
import logo from '../assets/logo.jpg';
import type { GameState } from '../types';

interface Props {
  game: GameState | null;
  go: (s: Screen) => void;
  onDiscardGame: () => void;
}

export default function Home({ game, go, onDiscardGame }: Props) {
  const running = game && game.progress.phase !== 'final';
  return (
    <div className={`home stage-bg ${game ? 'has-game' : ''}`}>
      <div className="snow" aria-hidden />
      <div className="home-logo">
        <img className="home-logo-img" src={logo} alt="Qui veut gagner des chicos ?" />
      </div>

      <div className="home-menu">
        {game && (
          <div className="resume-card">
            <div>
              <strong>{running ? 'Partie en cours' : 'Dernière partie terminée'}</strong>
              <div className="muted">
                « {game.set.title} » ·{' '}
                {running
                  ? `question ${game.progress.qIndex + 1} / ${game.set.questions.length}`
                  : 'classement final'}{' '}
                · {game.progress.players.length} joueurs
              </div>
            </div>
            <div className="row">
              <button className="btn btn-gold" onClick={() => go({ name: 'game' })}>
                {running ? '▶ Reprendre' : '🏆 Voir le classement'}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  if (confirm('Abandonner définitivement cette partie ?')) onDiscardGame();
                }}
              >
                Abandonner
              </button>
            </div>
          </div>
        )}
        <button className="menu-btn" onClick={() => go({ name: 'setup' })}>
          <span className="menu-letter">A:</span> Nouvelle partie
        </button>
        <button className="menu-btn" onClick={() => go({ name: 'questions' })}>
          <span className="menu-letter">B:</span> Éditeur de questions
        </button>
        <button className="menu-btn" onClick={() => go({ name: 'players' })}>
          <span className="menu-letter">C:</span> Joueurs &amp; jokers
        </button>
      </div>
      <p className="home-hint muted">
        Astuce : passez en plein écran avec <kbd>F</kbd> pendant la partie (ou <kbd>F11</kbd>).
      </p>
    </div>
  );
}
