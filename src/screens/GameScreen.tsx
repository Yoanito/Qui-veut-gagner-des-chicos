import { useEffect, useState, type CSSProperties } from 'react';
import QuestionStage from '../components/QuestionStage';
import {
  availableTokens,
  canAdvance,
  currentJokerPlayer,
  currentJokerQuestion,
  currentJokerType,
  currentQuestion,
  jokerQuestionPool,
  ranking,
  type GameAction,
} from '../game';
import { JOKER_MULTIPLIER } from '../scoring';
import type { GamePlayer, GameState } from '../types';
import { letter } from '../utils';

interface Props {
  game: GameState;
  dispatch: (a: GameAction) => void;
  onQuit: () => void;
  onClose: () => void;
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
}

const plural = (n: number, word: string) => `${n} ${word}${Math.abs(n) > 1 ? 's' : ''}`;

export default function GameScreen({ game, dispatch, onQuit, onClose }: Props) {
  const { progress: p, set } = game;
  const q = currentQuestion(game);
  const category = set.categories.find((c) => c.id === q?.categoryId);
  const jokerPlayer = currentJokerPlayer(game);
  const jokerQuestion = currentJokerQuestion(game);
  const jokerIsSpecial = currentJokerType(game) === 'special';
  const special = set.specialJoker;
  const jokerWord = jokerIsSpecial ? 'JOKER SPÉCIAL' : 'JOKER';
  const [hideScores, setHideScores] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);

  // Raccourcis clavier de l'animateur.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        dispatch({ type: 'undo' });
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (canAdvance(game)) dispatch({ type: 'next' });
      } else if (e.key === 'Backspace' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        dispatch({ type: 'undo' });
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 's') {
        setHideScores((v) => !v);
      } else if (p.phase === 'jokerAnswer' && (e.key.toLowerCase() === 'o' || e.key === '+')) {
        dispatch({ type: 'jokerResult', success: true });
      } else if (p.phase === 'jokerAnswer' && (e.key.toLowerCase() === 'n' || e.key === '-')) {
        dispatch({ type: 'jokerResult', success: false });
      } else if (/^[1-9]$/.test(e.key)) {
        const pl = p.players[Number(e.key) - 1];
        if (!pl) return;
        if (p.phase === 'grading') dispatch({ type: 'toggleCorrect', playerId: pl.id });
        if (p.phase === 'jokerSelect') dispatch({ type: 'toggleJokerPlayer', playerId: pl.id });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, p, dispatch]);

  const header = q && (
    <div className="q-counter">
      Question {p.qIndex + 1} / {set.questions.length}
      <span className="points-badge">{plural(q.points, 'point')}</span>
    </div>
  );

  // ----- Contenu central selon la phase -----
  let center: React.ReactNode = null;
  let mainLabel = '';

  if (p.phase === 'final') {
    center = <FinalRanking players={p.players} />;
  } else if (!q) {
    center = <p>Aucune question.</p>;
  } else if (p.phase === 'specialAward') {
    const remaining = set.questions.length - p.qIndex;
    const count = special?.count ?? 1;
    center = (
      <div className="joker-splash special" style={{ '--pc': '#2ec4b6' } as CSSProperties}>
        <div className="special-sub">Tout le monde reçoit</div>
        <div className="joker-word">{count > 1 ? `${count} JOKERS SPÉCIAUX` : 'JOKER SPÉCIAL'}</div>
        {special?.theme && <div className="special-theme">Thème : {special.theme}</div>}
        <div className="joker-base">
          À jouer sur {remaining > 1 ? `les ${remaining} dernières questions` : 'la dernière question'} · mêmes
          règles qu’un joker
        </div>
        <div className="special-players">
          {p.players.map((pl) => (
            <span key={pl.id} className="score-chip" style={{ '--pc': pl.color } as CSSProperties}>
              {pl.emoji} {pl.name} <JokerIcons player={pl} />
            </span>
          ))}
        </div>
      </div>
    );
    mainLabel = `Question ${p.qIndex + 1}`;
  } else if (p.phase === 'question' || p.phase === 'answer') {
    center = (
      <QuestionStage
        question={q}
        category={category}
        revealed={p.revealed}
        showAnswer={p.phase === 'answer'}
        header={header}
      />
    );
    mainLabel =
      p.phase === 'answer'
        ? 'Corriger les ardoises'
        : p.revealed < q.choices.length
          ? `Afficher ${letter(p.revealed)}`
          : 'Révéler la réponse';
  } else if (p.phase === 'grading' || p.phase === 'jokerSelect') {
    const grading = p.phase === 'grading';
    center = (
      <div className="split">
        <QuestionStage question={q} category={category} revealed={q.choices.length} showAnswer header={header} compact />
        <div className="player-panel">
          <h2 className="panel-title">
            {grading ? (
              <>
                Qui a répondu <span className="gold">{letter(q.correctIndex)}</span> ?
              </>
            ) : (
              'Qui utilise un joker ?'
            )}
          </h2>
          <div className="player-cards">
            {p.players.map((pl, i) => {
              const left = availableTokens(pl).length;
              const isCorrect = !!p.correct[pl.id];
              const usingJoker = p.jokerPlayers.includes(pl.id);
              const usingSpecial = usingJoker && p.jokerTypeFor?.[pl.id] === 'special';
              const disabled = !grading && left === 0;
              const active = grading ? isCorrect : usingJoker;
              return (
                <button
                  key={pl.id}
                  disabled={disabled}
                  className={`pcard ${active ? 'active' : ''} ${usingSpecial ? 'special' : ''} ${grading ? (isCorrect ? 'ok' : 'ko') : ''}`}
                  style={{ '--pc': pl.color } as CSSProperties}
                  onClick={() =>
                    dispatch({ type: grading ? 'toggleCorrect' : 'toggleJokerPlayer', playerId: pl.id })
                  }
                >
                  <span className="pcard-key">{i + 1}</span>
                  <span className="pcard-emoji">{pl.emoji}</span>
                  <span className="pcard-name">{pl.name}</span>
                  {grading ? (
                    <span className="pcard-status">{isCorrect ? '✓ Juste' : '✗ Faux'}</span>
                  ) : (
                    <>
                      <span className={`pcard-status small ${isCorrect ? 'txt-ok' : 'txt-ko'}`}>
                        {isCorrect ? 'Juste' : 'Faux'}
                      </span>
                      <JokerIcons player={pl} highlight={usingJoker ? (usingSpecial ? 'special' : 'standard') : undefined} />
                      {usingJoker && (
                        <span className={`pcard-tag ${usingSpecial ? 'special' : ''}`}>
                          {usingSpecial ? '✦ JOKER SPÉCIAL' : 'JOKER'}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
          {grading ? (
            <div className="row center">
              <button className="btn btn-small" onClick={() => dispatch({ type: 'setAllCorrect', value: true })}>
                Tous juste
              </button>
              <button className="btn btn-small" onClick={() => dispatch({ type: 'setAllCorrect', value: false })}>
                Tous faux
              </button>
            </div>
          ) : (
            <p className="muted center small">
              {p.players.some((pl) => availableTokens(pl, 'special').length > 0) &&
                'Cliquer à nouveau sur un joueur pour son joker spécial · '}
              Juste + joker réussi = ×{JOKER_MULTIPLIER} · Juste + joker raté = 0 · Faux + joker réussi = les points
            </p>
          )}
        </div>
      </div>
    );
    mainLabel = grading
      ? 'Valider les réponses'
      : p.jokerPlayers.length
        ? `Lancer ${plural(p.jokerPlayers.length, 'joker')}`
        : 'Aucun joker → résultats';
  } else if (p.phase === 'jokerIntro' && jokerPlayer) {
    center = (
      <div className={`joker-splash ${jokerIsSpecial ? 'special' : ''}`} style={{ '--pc': jokerPlayer.color } as CSSProperties}>
        <div className="joker-word">{jokerWord}</div>
        {jokerIsSpecial && special?.theme && <div className="special-theme">Thème : {special.theme}</div>}
        <div className="joker-player">
          <span className="joker-emoji">{jokerPlayer.emoji}</span>
          {jokerPlayer.name}
        </div>
        <div className="joker-base">
          A répondu {p.correct[jokerPlayer.id] ? 'JUSTE' : 'FAUX'} à la question · en jeu :{' '}
          {p.correct[jokerPlayer.id]
            ? `${q.points * JOKER_MULTIPLIER} points ou rien`
            : plural(q.points, 'point')}
        </div>
        {p.jokerPlayers.length > 1 && (
          <div className="muted">
            Joker {p.jokerCursor + 1} / {p.jokerPlayers.length}
          </div>
        )}
      </div>
    );
    mainLabel = p.jokerQuestionFor[jokerPlayer.id] ? 'Afficher la question joker' : 'Joker à l’oral';
  } else if ((p.phase === 'jokerQuestion' || p.phase === 'jokerAnswer') && jokerPlayer) {
    const jheader = (
      <div
        className={`q-counter joker-header ${jokerIsSpecial ? 'special' : ''}`}
        style={{ '--pc': jokerPlayer.color } as CSSProperties}
      >
        {jokerIsSpecial ? `✦ Joker spécial${special?.theme ? ` · ${special.theme}` : ''}` : '🃏 Joker'} de{' '}
        {jokerPlayer.emoji} {jokerPlayer.name}
      </div>
    );
    center = jokerQuestion ? (
      <QuestionStage
        question={jokerQuestion}
        revealed={p.revealed}
        showAnswer={p.phase === 'jokerAnswer'}
        header={jheader}
        variant={jokerIsSpecial ? 'special' : 'joker'}
      />
    ) : (
      <div className={`joker-splash ${jokerIsSpecial ? 'special' : ''}`} style={{ '--pc': jokerPlayer.color } as CSSProperties}>
        <div className="joker-word">{jokerWord}</div>
        <div className="joker-player">
          <span className="joker-emoji">{jokerPlayer.emoji}</span>
          {jokerPlayer.name}
        </div>
        <div className="joker-base">Question posée à l’oral</div>
      </div>
    );
    if (p.phase === 'jokerQuestion' && jokerQuestion) {
      mainLabel =
        p.revealed < jokerQuestion.choices.length ? `Afficher ${letter(p.revealed)}` : 'Révéler la réponse';
    }
  } else if (p.phase === 'roundSummary') {
    const round = p.history[p.history.length - 1];
    const summaryCols = p.players.length > 6 ? 2 : 1;
    center = (
      <div className="summary">
        <h2 className="panel-title">
          Résultats de la question {p.qIndex + 1}{' '}
          <span className="points-badge">{plural(q.points, 'point')}</span>
        </h2>
        <div
          className="summary-list"
          style={{ '--cols': summaryCols, '--rows': Math.ceil(p.players.length / summaryCols) } as CSSProperties}
        >
          {round?.results.map((r) => {
            const pl = p.players.find((x) => x.id === r.playerId)!;
            let detail = r.correct ? 'Juste' : 'Faux';
            if (r.usedJoker)
              detail += ` + joker${r.jokerType === 'special' ? ' spécial' : ''} ${r.jokerSuccess ? 'réussi' : 'raté'}`;
            if (r.usedJoker && r.correct && r.jokerSuccess) detail += ` (×${JOKER_MULTIPLIER})`;
            return (
              <div
                key={r.playerId}
                className={`summary-row ${r.points > 0 ? 'win' : ''}`}
                style={{ '--pc': pl.color } as CSSProperties}
              >
                <span className="pcard-emoji">{pl.emoji}</span>
                <span className="summary-who">
                  <span className="summary-name">{pl.name}</span>
                  <span className="summary-detail">{detail}</span>
                </span>
                <span className="summary-points">{r.points > 0 ? `+${r.points}` : '0'}</span>
                <span className="summary-total">{hideScores ? '•••' : pl.score}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
    mainLabel = p.qIndex + 1 < set.questions.length ? 'Question suivante' : '🏆 Classement final';
  }

  return (
    <div className={`game stage-bg ${p.players.length > 8 ? 'dense' : ''}`}>
      <div className="game-center">{center}</div>

      {/* Bandeau des scores masqué là où l'écran affiche déjà chaque joueur. */}
      {!['final', 'grading', 'jokerSelect', 'roundSummary', 'specialAward'].includes(p.phase) && !hideScores && (
        <ScoreStrip players={p.players} phase={p.phase} />
      )}

      <div className="host-bar">
        <button
          className="btn btn-ghost"
          title="Annuler la dernière action (Retour arrière / Ctrl+Z)"
          disabled={game.undo.length === 0}
          onClick={() => dispatch({ type: 'undo' })}
        >
          ↶ Annuler
        </button>

        {p.phase === 'jokerIntro' && jokerPlayer && (
          <select
            className="input input-small host-select"
            title="Question joker utilisée"
            value={p.jokerQuestionFor[jokerPlayer.id] ?? ''}
            onChange={(e) =>
              dispatch({
                type: 'chooseJokerQuestion',
                playerId: jokerPlayer.id,
                jokerQuestionId: e.target.value || null,
              })
            }
          >
            {jokerQuestionPool(game, jokerPlayer.id).map((j) => (
              <option key={j.id} value={j.id}>
                {j.text.slice(0, 60) || '(sans énoncé)'}
              </option>
            ))}
            <option value="">— Joker à l’oral —</option>
          </select>
        )}

        {(p.phase === 'question' || p.phase === 'jokerQuestion') && (
          <button className="btn" onClick={() => dispatch({ type: 'revealAll' })}>
            Tout afficher
          </button>
        )}

        {p.phase === 'jokerAnswer' ? (
          <>
            <button className="btn btn-ok btn-main" onClick={() => dispatch({ type: 'jokerResult', success: true })}>
              ✓ Joker réussi <kbd>O</kbd>
            </button>
            <button className="btn btn-ko btn-main" onClick={() => dispatch({ type: 'jokerResult', success: false })}>
              ✗ Joker raté <kbd>N</kbd>
            </button>
          </>
        ) : p.phase === 'final' ? (
          <>
            <button className="btn" onClick={onQuit}>
              Accueil
            </button>
            <button
              className="btn btn-gold btn-main"
              onClick={() => {
                if (confirm('Fermer définitivement cette partie ?')) onClose();
              }}
            >
              Terminer et fermer la partie
            </button>
          </>
        ) : (
          mainLabel && (
            <button className="btn btn-gold btn-main" onClick={() => dispatch({ type: 'next' })}>
              {mainLabel} <kbd>Espace</kbd>
            </button>
          )
        )}

        <div className="menu-wrap">
          <button className="btn btn-ghost" onClick={() => setMenuOpen((v) => !v)}>
            ☰
          </button>
          {menuOpen && (
            <div className="menu" onClick={() => setMenuOpen(false)}>
              <button onClick={toggleFullscreen}>Plein écran (F)</button>
              <button onClick={() => setHideScores((v) => !v)}>
                {hideScores ? 'Afficher' : 'Masquer'} les scores (S)
              </button>
              <button onClick={() => setAdjusting(true)}>Corriger les scores…</button>
              {p.phase !== 'final' && (
                <button
                  onClick={() => {
                    if (confirm('Arrêter la partie maintenant et afficher le classement ?'))
                      dispatch({ type: 'endGame' });
                  }}
                >
                  Terminer la partie maintenant
                </button>
              )}
              <button onClick={onQuit}>Retour à l’accueil (partie sauvegardée)</button>
            </div>
          )}
        </div>
      </div>

      {adjusting && (
        <div className="modal-backdrop" onClick={() => setAdjusting(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Corriger les scores</h3>
            {p.players.map((pl) => (
              <div key={pl.id} className="row adjust-row">
                <span className="pcard-emoji">{pl.emoji}</span>
                <span className="spacer">{pl.name}</span>
                <button className="btn btn-small" onClick={() => dispatch({ type: 'adjustScore', playerId: pl.id, delta: -1 })}>
                  −1
                </button>
                <strong className="adjust-score">{pl.score}</strong>
                <button className="btn btn-small" onClick={() => dispatch({ type: 'adjustScore', playerId: pl.id, delta: 1 })}>
                  +1
                </button>
              </div>
            ))}
            <div className="row modal-actions">
              <button className="btn btn-gold" onClick={() => setAdjusting(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function JokerIcons({ player, highlight }: { player: GamePlayer; highlight?: 'standard' | 'special' }) {
  const left = availableTokens(player).length;
  const pending = highlight ? availableTokens(player, highlight)[0]?.id : undefined;
  return (
    <span className="joker-icons" title={`${left} joker(s) restant(s)`}>
      {player.tokens.map((t) => (
        <span
          key={t.id}
          className={`joker-icon ${t.type} ${t.usedOnQuestionId ? 'used' : ''} ${t.id === pending ? 'pending' : ''}`}
        >
          {t.type === 'special' ? '✦' : '🃏'}
        </span>
      ))}
    </span>
  );
}

function ScoreStrip({ players, phase }: { players: GamePlayer[]; phase: string }) {
  return (
    <div className={`score-strip ${phase}`}>
      {players.map((pl) => (
        <div key={pl.id} className="score-chip" style={{ '--pc': pl.color } as CSSProperties}>
          <span className="pcard-emoji">{pl.emoji}</span>
          <span className="score-name">{pl.name}</span>
          <span className="score-value">{pl.score}</span>
          <JokerIcons player={pl} />
        </div>
      ))}
    </div>
  );
}

function FinalRanking({ players }: { players: GamePlayer[] }) {
  const ranks = ranking(players);
  const podium = [ranks[1], ranks[0], ranks[2]].filter(Boolean);
  const tie = ranks.length > 1 && ranks[0].player.score === ranks[1].player.score;
  return (
    <div className="final">
      <h1 className="final-title">Classement final</h1>
      {tie && <div className="tie">Égalité en tête ! Question subsidiaire à l’oral 🎤</div>}
      <div className="podium">
        {podium.map(({ player, rank }) => (
          <div
            key={player.id}
            className={`podium-step rank-${rank}`}
            style={{ '--pc': player.color } as CSSProperties}
          >
            <div className="podium-emoji">{player.emoji}</div>
            <div className="podium-name">{player.name}</div>
            <div className="podium-score">{plural(player.score, 'point')}</div>
            <div className="podium-block">{rank}</div>
          </div>
        ))}
      </div>
      {ranks.length > 3 && (
        <ol
          className={`final-rest ${ranks.length > 8 ? 'two-cols' : ''}`}
          style={{ '--rows': Math.ceil((ranks.length - 3) / 2) } as CSSProperties}
        >
          {ranks.slice(3).map(({ player, rank }) => (
            <li key={player.id}>
              <span className="final-rank">{rank}.</span> {player.emoji} {player.name}
              <span className="spacer" />
              {plural(player.score, 'point')}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
