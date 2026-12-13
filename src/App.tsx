import { useCallback, useEffect, useState } from 'react';
import { createGame, gameReducer, type GameAction } from './game';
import { SAMPLE_PLAYERS, SAMPLE_SET } from './sample';
import GameScreen from './screens/GameScreen';
import Home from './screens/Home';
import PlayerEditor from './screens/PlayerEditor';
import QuestionEditor from './screens/QuestionEditor';
import Setup from './screens/Setup';
import {
  clearGame,
  loadGame,
  loadPlayers,
  loadSets,
  saveGame,
  savePlayers,
  saveSets,
} from './storage';
import type { GameState, PlayerProfile, QuestionSet } from './types';

export type Screen =
  | { name: 'home' }
  | { name: 'setup'; setId?: string }
  | { name: 'questions'; setId?: string }
  | { name: 'players' }
  | { name: 'game' };

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [game, setGame] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [s, p, g] = await Promise.all([loadSets(), loadPlayers(), loadGame()]);
      setSets(s ?? [SAMPLE_SET]);
      setPlayers(p ?? SAMPLE_PLAYERS);
      setGame(g);
      setLoaded(true);
    })().catch((e) => {
      console.error(e);
      setSets([SAMPLE_SET]);
      setPlayers(SAMPLE_PLAYERS);
      setLoaded(true);
    });
  }, []);

  const onSaveError = (e: unknown) => {
    console.error(e);
    setSaveError("La sauvegarde automatique a échoué (espace disque du navigateur plein ?).");
  };

  useEffect(() => {
    if (loaded) saveSets(sets).catch(onSaveError);
  }, [sets, loaded]);
  useEffect(() => {
    if (loaded) savePlayers(players).catch(onSaveError);
  }, [players, loaded]);
  useEffect(() => {
    if (!loaded) return;
    (game ? saveGame(game) : clearGame()).catch(onSaveError);
  }, [game, loaded]);

  const dispatch = useCallback((a: GameAction) => {
    setGame((g) => (g ? gameReducer(g, a) : g));
  }, []);

  if (!loaded) return <div className="loading">Chargement…</div>;

  return (
    <>
      {saveError && (
        <div className="save-error" onClick={() => setSaveError(null)}>
          ⚠️ {saveError} <small>(cliquer pour masquer)</small>
        </div>
      )}
      {screen.name === 'home' && <Home game={game} go={setScreen} onDiscardGame={() => setGame(null)} />}
      {screen.name === 'questions' && (
        <QuestionEditor sets={sets} setSets={setSets} initialSetId={screen.setId} go={setScreen} />
      )}
      {screen.name === 'players' && (
        <PlayerEditor players={players} setPlayers={setPlayers} go={setScreen} />
      )}
      {screen.name === 'setup' && (
        <Setup
          sets={sets}
          players={players}
          setPlayers={setPlayers}
          initialSetId={screen.setId}
          hasRunningGame={!!game && game.progress.phase !== 'final'}
          go={setScreen}
          onStart={(set, selected, jokers) => {
            setGame(createGame(set, selected, jokers));
            setScreen({ name: 'game' });
          }}
        />
      )}
      {screen.name === 'game' && game && (
        <GameScreen
          game={game}
          dispatch={dispatch}
          onQuit={() => setScreen({ name: 'home' })}
          onClose={() => {
            setGame(null);
            setScreen({ name: 'home' });
          }}
        />
      )}
    </>
  );
}
