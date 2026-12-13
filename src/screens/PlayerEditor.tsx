import { useState } from 'react';
import type { Screen } from '../App';
import PlayerProfileForm, { newProfile } from '../components/PlayerProfileForm';
import { exportPlayers, parsePlayers } from '../storage';
import type { PlayerProfile } from '../types';
import { downloadJson, pickJson, slugify } from '../utils';

interface Props {
  players: PlayerProfile[];
  setPlayers: (fn: (p: PlayerProfile[]) => PlayerProfile[]) => void;
  go: (s: Screen) => void;
}

export default function PlayerEditor({ players, setPlayers, go }: Props) {
  const [selectedId, setSelectedId] = useState<string | undefined>(players[0]?.id);
  const [error, setError] = useState<string | null>(null);
  const selected = players.find((p) => p.id === selectedId);

  const importFile = async () => {
    setError(null);
    try {
      const data = await pickJson();
      if (!data) return;
      const imported = parsePlayers(data);
      // Un profil déjà présent (même id) est remplacé, les autres sont ajoutés.
      setPlayers((all) => [
        ...all.map((p) => imported.find((i) => i.id === p.id) ?? p),
        ...imported.filter((i) => !all.some((p) => p.id === i.id)),
      ]);
      setSelectedId(imported[0]?.id);
    } catch (e) {
      setError(`Import impossible : ${(e as Error).message}`);
    }
  };

  return (
    <div className="editor">
      <header className="editor-header">
        <button className="btn btn-ghost" onClick={() => go({ name: 'home' })}>
          ← Accueil
        </button>
        <h2>Joueurs &amp; jokers</h2>
        <div className="muted small">Tout est enregistré automatiquement dans ce navigateur.</div>
      </header>
      <div className="editor-body">
        <aside className="editor-side">
          <h3>Profils</h3>
          <ul className="side-list">
            {players.map((p) => (
              <li key={p.id}>
                <button
                  className={`side-item ${p.id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(p.id)}
                >
                  <span>
                    <span className="avatar-dot" style={{ background: p.color }}>
                      {p.emoji}
                    </span>{' '}
                    {p.name || '(sans nom)'}
                  </span>
                  <small className="muted">{p.jokers.length} jokers</small>
                </button>
              </li>
            ))}
          </ul>
          <button
            className="btn"
            onClick={() => {
              const p = newProfile(players.length);
              setPlayers((all) => [...all, p]);
              setSelectedId(p.id);
            }}
          >
            + Nouveau joueur
          </button>
          <button className="btn" onClick={importFile}>
            ⇪ Importer un JSON
          </button>
          <button
            className="btn"
            disabled={players.length === 0}
            onClick={() => downloadJson('joueurs.json', exportPlayers(players))}
          >
            ⇩ Exporter tous les joueurs
          </button>
          {error && <p className="error">{error}</p>}
        </aside>
        <main className="editor-main">
          {!selected && <p className="muted">Créez ou importez un joueur.</p>}
          {selected && (
            <section className="panel">
              <div className="row wrap">
                <span className="spacer" />
                <button
                  className="btn btn-small"
                  onClick={() =>
                    downloadJson(`joueur-${slugify(selected.name)}.json`, exportPlayers([selected]))
                  }
                >
                  ⇩ Exporter ce joueur
                </button>
                <button
                  className="btn btn-small btn-danger"
                  onClick={() => {
                    if (!confirm(`Supprimer le profil « ${selected.name} » ?`)) return;
                    setPlayers((all) => all.filter((p) => p.id !== selected.id));
                    setSelectedId(players.find((p) => p.id !== selected.id)?.id);
                  }}
                >
                  Supprimer
                </button>
              </div>
              <PlayerProfileForm
                key={selected.id}
                value={selected}
                onChange={(np) => setPlayers((all) => all.map((p) => (p.id === np.id ? np : p)))}
              />
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
