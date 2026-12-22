import { useState } from 'react';
import type { Screen } from '../App';
import PlayerProfileForm, { newProfile } from '../components/PlayerProfileForm';
import { DEFAULT_JOKERS } from '../game';
import type { PlayerProfile, QuestionSet } from '../types';

interface Props {
  sets: QuestionSet[];
  players: PlayerProfile[];
  setPlayers: (fn: (p: PlayerProfile[]) => PlayerProfile[]) => void;
  initialSetId?: string;
  hasRunningGame: boolean;
  go: (s: Screen) => void;
  onStart: (set: QuestionSet, players: PlayerProfile[], jokersPerPlayer: number) => void;
}

export default function Setup({
  sets,
  players,
  setPlayers,
  initialSetId,
  hasRunningGame,
  go,
  onStart,
}: Props) {
  const [setId, setSetId] = useState(initialSetId ?? sets[0]?.id ?? '');
  const [selected, setSelected] = useState<string[]>([]);
  const [jokers, setJokers] = useState(DEFAULT_JOKERS);
  const [editing, setEditing] = useState<PlayerProfile | null>(null);

  const set = sets.find((s) => s.id === setId);
  const chosen = selected
    .map((id) => players.find((p) => p.id === id))
    .filter((p): p is PlayerProfile => !!p);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const warnings: string[] = [];
  if (set) {
    const empty = set.questions.filter((q) => !q.text.trim() || q.choices.some((c) => !c.trim()));
    if (empty.length) warnings.push(`${empty.length} question(s) ont un énoncé ou une proposition vide.`);
  }
  for (const p of chosen) {
    if (p.jokers.length < jokers) {
      warnings.push(
        `${p.name || 'Un joueur'} n'a que ${p.jokers.length} question(s) joker pour ${jokers} jokers (les manquants se feront à l'oral).`,
      );
    }
  }

  const sj = set?.specialJoker;
  if (sj?.enabled && chosen.length > 0) {
    const needed = chosen.length * sj.count;
    if (sj.questions.length < needed) {
      warnings.push(
        `Joker spécial : ${sj.questions.length} question(s) en réserve pour ${needed} jokers spéciaux possibles (les manquants se feront à l'oral).`,
      );
    }
  }

  const canStart = !!set && set.questions.length > 0 && chosen.length > 0;

  return (
    <div className="editor">
      <header className="editor-header">
        <button className="btn btn-ghost" onClick={() => go({ name: 'home' })}>
          ← Accueil
        </button>
        <h2>Nouvelle partie</h2>
      </header>
      <div className="setup">
        <section className="panel">
          <h3>1. Suite de questions</h3>
          {sets.length === 0 ? (
            <p className="muted">
              Aucune suite. <button className="link" onClick={() => go({ name: 'questions' })}>Créer ou importer des questions</button>
            </p>
          ) : (
            <div className="row wrap">
              <select className="input" value={setId} onChange={(e) => setSetId(e.target.value)}>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.questions.length} questions)
                  </option>
                ))}
              </select>
              <button className="btn btn-small" onClick={() => go({ name: 'questions', setId })}>
                Modifier / importer…
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <h3>2. Joueurs présents</h3>
          <p className="muted small">Cliquez dans l'ordre de passage souhaité pour les jokers.</p>
          <div className="player-grid">
            {players.map((p) => {
              const order = selected.indexOf(p.id);
              return (
                <button
                  key={p.id}
                  className={`player-chip ${order >= 0 ? 'active' : ''}`}
                  style={{ '--pc': p.color } as React.CSSProperties}
                  onClick={() => toggle(p.id)}
                >
                  {order >= 0 && <span className="chip-order">{order + 1}</span>}
                  <span className="chip-emoji">{p.emoji}</span>
                  <span>{p.name || '(sans nom)'}</span>
                  <small className="muted">{p.jokers.length} jokers prêts</small>
                </button>
              );
            })}
            <button className="player-chip add" onClick={() => setEditing(newProfile(players.length))}>
              <span className="chip-emoji">＋</span>
              <span>Nouveau joueur</span>
              <small className="muted">créé sur place</small>
            </button>
          </div>
          <div className="row">
            <button className="btn btn-small" onClick={() => setSelected(players.map((p) => p.id))}>
              Tout sélectionner
            </button>
            <button className="btn btn-small" onClick={() => setSelected([])}>
              Aucun
            </button>
          </div>
        </section>

        <section className="panel">
          <h3>3. Règles</h3>
          <label className="row">
            Jokers par joueur au départ :
            <input
              type="number"
              className="input input-num"
              min={0}
              max={20}
              value={jokers}
              onChange={(e) => setJokers(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
        </section>

        {warnings.length > 0 && (
          <ul className="warnings">
            {warnings.map((w) => (
              <li key={w}>⚠️ {w}</li>
            ))}
          </ul>
        )}

        <button
          className="btn btn-gold btn-big"
          disabled={!canStart}
          onClick={() => {
            if (!set) return;
            if (hasRunningGame && !confirm('Une partie est en cours. La remplacer par une nouvelle ?')) return;
            onStart(set, chosen, jokers);
          }}
        >
          ▶ Lancer la partie ({chosen.length} joueur{chosen.length > 1 ? 's' : ''})
        </button>
      </div>

      {editing && (
        <div className="modal-backdrop">
          <div className="modal">
            <PlayerProfileForm value={editing} onChange={setEditing} />
            <div className="row modal-actions">
              <button className="btn btn-ghost" onClick={() => setEditing(null)}>
                Annuler
              </button>
              <button
                className="btn btn-gold"
                disabled={!editing.name.trim()}
                onClick={() => {
                  setPlayers((all) => [...all, editing]);
                  setSelected((s) => [...s, editing.id]);
                  setEditing(null);
                }}
              >
                Enregistrer et ajouter à la partie
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
