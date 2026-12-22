import { useState } from 'react';
import type { Screen } from '../App';
import ChoiceQuestionForm from '../components/ChoiceQuestionForm';
import ImageField from '../components/ImageField';
import PreviewOverlay from '../components/PreviewOverlay';
import SpecialJokerEditor from '../components/SpecialJokerEditor';
import { exportSet, FONT_OPTIONS, parseSet } from '../storage';
import type { Category, Question, QuestionSet } from '../types';
import { downloadJson, pickJson, slugify, uid } from '../utils';

interface Props {
  sets: QuestionSet[];
  setSets: (fn: (s: QuestionSet[]) => QuestionSet[]) => void;
  initialSetId?: string;
  go: (s: Screen) => void;
}

const newQuestion = (): Question => ({
  id: uid(),
  text: '',
  choices: ['', '', '', ''],
  correctIndex: 0,
  points: 1,
});

export default function QuestionEditor({ sets, setSets, initialSetId, go }: Props) {
  const [selectedId, setSelectedId] = useState<string | undefined>(initialSetId ?? sets[0]?.id);
  const [preview, setPreview] = useState<Question | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = sets.find((s) => s.id === selectedId);

  const update = (fn: (s: QuestionSet) => QuestionSet) =>
    setSets((all) => all.map((s) => (s.id === selectedId ? { ...fn(s), updatedAt: Date.now() } : s)));

  const updateQuestion = (id: string, q: Question) =>
    update((s) => ({ ...s, questions: s.questions.map((x) => (x.id === id ? q : x)) }));

  const moveQuestion = (index: number, delta: number) =>
    update((s) => {
      const qs = [...s.questions];
      const target = index + delta;
      if (target < 0 || target >= qs.length) return s;
      [qs[index], qs[target]] = [qs[target], qs[index]];
      return { ...s, questions: qs };
    });

  const updateCategory = (id: string, c: Category) =>
    update((s) => ({ ...s, categories: s.categories.map((x) => (x.id === id ? c : x)) }));

  const createSet = () => {
    const s: QuestionSet = {
      id: uid(),
      title: 'Nouvelle suite de questions',
      categories: [],
      questions: [newQuestion()],
      updatedAt: Date.now(),
    };
    setSets((all) => [...all, s]);
    setSelectedId(s.id);
  };

  const importSet = async () => {
    setError(null);
    try {
      const data = await pickJson();
      if (!data) return;
      const s = parseSet(data);
      setSets((all) => [...all, s]);
      setSelectedId(s.id);
    } catch (e) {
      setError(`Import impossible : ${(e as Error).message}`);
    }
  };

  const totalPoints = set?.questions.reduce((sum, q) => sum + q.points, 0) ?? 0;

  return (
    <div className="editor">
      <header className="editor-header">
        <button className="btn btn-ghost" onClick={() => go({ name: 'home' })}>
          ← Accueil
        </button>
        <h2>Éditeur de questions</h2>
        <div className="muted small">Tout est enregistré automatiquement dans ce navigateur.</div>
      </header>

      <div className="editor-body">
        <aside className="editor-side">
          <h3>Suites de questions</h3>
          <ul className="side-list">
            {sets.map((s) => (
              <li key={s.id}>
                <button
                  className={`side-item ${s.id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(s.id)}
                >
                  <span>{s.title || '(sans titre)'}</span>
                  <small className="muted">{s.questions.length} questions</small>
                </button>
              </li>
            ))}
          </ul>
          <button className="btn" onClick={createSet}>
            + Nouvelle suite
          </button>
          <button className="btn" onClick={importSet}>
            ⇪ Importer un JSON
          </button>
          {error && <p className="error">{error}</p>}
        </aside>

        <main className="editor-main">
          {!set && <p className="muted">Créez ou importez une suite de questions.</p>}
          {set && (
            <>
              <section className="panel">
                <div className="row wrap">
                  <input
                    className="input input-title"
                    value={set.title}
                    onChange={(e) => update((s) => ({ ...s, title: e.target.value }))}
                  />
                  <span className="muted">
                    {set.questions.length} questions · {totalPoints} points au total
                  </span>
                </div>
                <div className="row wrap">
                  <button className="btn btn-gold" onClick={() => go({ name: 'setup', setId: set.id })}>
                    ▶ Lancer une partie avec cette suite
                  </button>
                  <button
                    className="btn"
                    onClick={() => downloadJson(`${slugify(set.title)}.json`, exportSet(set))}
                  >
                    ⇩ Exporter en JSON
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      const copy = { ...structuredClone(set), id: uid(), title: `${set.title} (copie)` };
                      setSets((all) => [...all, copy]);
                      setSelectedId(copy.id);
                    }}
                  >
                    ⧉ Dupliquer
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => {
                      if (!confirm(`Supprimer « ${set.title} » ? (pensez à l'exporter avant)`)) return;
                      setSets((all) => all.filter((s) => s.id !== set.id));
                      setSelectedId(sets.find((s) => s.id !== set.id)?.id);
                    }}
                  >
                    Supprimer
                  </button>
                </div>
              </section>

              <section className="panel">
                <h3>Catégories</h3>
                <p className="muted small">
                  Une catégorie change la couleur, la police et le fond des questions qui l'utilisent.
                </p>
                {set.categories.map((c) => (
                  <div key={c.id} className="category-row">
                    <input
                      className="input"
                      value={c.name}
                      onChange={(e) => updateCategory(c.id, { ...c, name: e.target.value })}
                    />
                    <input
                      type="color"
                      value={c.color}
                      title="Couleur"
                      onChange={(e) => updateCategory(c.id, { ...c, color: e.target.value })}
                    />
                    <select
                      className="input"
                      value={FONT_OPTIONS.some((f) => f.value === c.font) ? c.font : '__custom'}
                      onChange={(e) =>
                        updateCategory(c.id, {
                          ...c,
                          font: e.target.value === '__custom' ? '' : e.target.value,
                        })
                      }
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                          {f.label}
                        </option>
                      ))}
                      <option value="__custom">Autre police…</option>
                    </select>
                    {!FONT_OPTIONS.some((f) => f.value === c.font) && (
                      <input
                        className="input input-small"
                        placeholder="Nom de police installée"
                        value={c.font}
                        onChange={(e) => updateCategory(c.id, { ...c, font: e.target.value })}
                      />
                    )}
                    <span className="font-sample" style={{ fontFamily: c.font, color: c.color }}>
                      Aa
                    </span>
                    <ImageField
                      label="Fond"
                      value={c.backgroundImage}
                      onChange={(backgroundImage) => updateCategory(c.id, { ...c, backgroundImage })}
                    />
                    <button
                      className="btn-icon"
                      title="Supprimer la catégorie"
                      onClick={() =>
                        update((s) => ({
                          ...s,
                          categories: s.categories.filter((x) => x.id !== c.id),
                          questions: s.questions.map((q) =>
                            q.categoryId === c.id ? { ...q, categoryId: undefined } : q,
                          ),
                        }))
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  className="btn btn-small"
                  onClick={() =>
                    update((s) => ({
                      ...s,
                      categories: [
                        ...s.categories,
                        { id: uid(), name: 'Nouvelle catégorie', color: '#f5b301', font: FONT_OPTIONS[0].value },
                      ],
                    }))
                  }
                >
                  + Catégorie
                </button>
              </section>

              <SpecialJokerEditor
                set={set}
                onChange={(specialJoker) => update((s) => ({ ...s, specialJoker }))}
              />

              <section className="panel">
                <h3>Questions</h3>
                {set.questions.map((q, i) => (
                  <div key={q.id} className="question-card">
                    <div className="question-card-head">
                      <strong>Question {i + 1}</strong>
                      <label className="small">
                        Points{' '}
                        <input
                          type="number"
                          className="input input-num"
                          min={0}
                          value={q.points}
                          onChange={(e) =>
                            updateQuestion(q.id, { ...q, points: Number(e.target.value) || 0 })
                          }
                        />
                      </label>
                      <label className="small">
                        Catégorie{' '}
                        <select
                          className="input"
                          value={q.categoryId ?? ''}
                          onChange={(e) =>
                            updateQuestion(q.id, { ...q, categoryId: e.target.value || undefined })
                          }
                        >
                          <option value="">(aucune)</option>
                          {set.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <span className="spacer" />
                      <button className="btn-icon" title="Aperçu" onClick={() => setPreview(q)}>
                        👁
                      </button>
                      <button className="btn-icon" title="Monter" disabled={i === 0} onClick={() => moveQuestion(i, -1)}>
                        ↑
                      </button>
                      <button
                        className="btn-icon"
                        title="Descendre"
                        disabled={i === set.questions.length - 1}
                        onClick={() => moveQuestion(i, 1)}
                      >
                        ↓
                      </button>
                      <button
                        className="btn-icon"
                        title="Dupliquer"
                        onClick={() =>
                          update((s) => {
                            const qs = [...s.questions];
                            qs.splice(i + 1, 0, { ...structuredClone(q), id: uid() });
                            return { ...s, questions: qs };
                          })
                        }
                      >
                        ⧉
                      </button>
                      <button
                        className="btn-icon"
                        title="Supprimer"
                        onClick={() => {
                          if (q.text && !confirm('Supprimer cette question ?')) return;
                          update((s) => ({ ...s, questions: s.questions.filter((x) => x.id !== q.id) }));
                        }}
                      >
                        🗑
                      </button>
                    </div>
                    <ChoiceQuestionForm value={q} onChange={(nq) => updateQuestion(q.id, nq)} />
                  </div>
                ))}
                <button
                  className="btn"
                  onClick={() => update((s) => ({ ...s, questions: [...s.questions, newQuestion()] }))}
                >
                  + Ajouter une question
                </button>
              </section>
            </>
          )}
        </main>
      </div>

      {preview && set && (
        <PreviewOverlay
          question={preview}
          category={set.categories.find((c) => c.id === preview.categoryId)}
          header={<div className="q-counter">Aperçu · {preview.points} pt{preview.points > 1 ? 's' : ''}</div>}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
