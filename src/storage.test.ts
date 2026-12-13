import { describe, expect, it, vi } from 'vitest';

vi.mock('idb-keyval', () => ({ get: vi.fn(), set: vi.fn(), del: vi.fn() }));

const { exportPlayers, exportSet, parsePlayers, parseSet } = await import('./storage');
const { SAMPLE_PLAYERS, SAMPLE_SET } = await import('./sample');

describe('export / import JSON', () => {
  it('une suite exportée se réimporte à l’identique', () => {
    const back = parseSet(JSON.parse(JSON.stringify(exportSet(SAMPLE_SET))));
    expect(back.title).toBe(SAMPLE_SET.title);
    expect(back.categories).toEqual(SAMPLE_SET.categories);
    expect(back.questions).toEqual(SAMPLE_SET.questions);
  });
  it('les joueurs exportés se réimportent à l’identique', () => {
    expect(parsePlayers(JSON.parse(JSON.stringify(exportPlayers(SAMPLE_PLAYERS))))).toEqual(SAMPLE_PLAYERS);
  });
  it('refuse un fichier de joueurs importé comme questions', () => {
    expect(() => parseSet(exportPlayers(SAMPLE_PLAYERS))).toThrow();
  });
  it('complète une question incomplète', () => {
    const s = parseSet({ questions: [{ text: 'Q', choices: ['a'] }] });
    expect(s.questions[0].choices).toHaveLength(2);
    expect(s.questions[0].points).toBe(1);
  });
});
