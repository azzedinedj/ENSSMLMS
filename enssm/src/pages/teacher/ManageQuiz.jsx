import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Plus, Trash2, X, Save, AlertCircle } from 'lucide-react';

const EMPTY_QUESTION = () => ({ question: '', options: ['', '', '', ''], correct_answer: '' });

export default function ManageQuiz() {
  const { courseId, quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editQ, setEditQ] = useState(null);
  const [form, setForm] = useState(EMPTY_QUESTION());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { fetchData(); }, [quizId]);

  async function fetchData() {
    setLoading(true);
    const [{ data: q }, { data: qs }] = await Promise.all([
      supabase.from('quizzes').select('*').eq('id', quizId).single(),
      supabase.from('questions').select('*').eq('quiz_id', quizId).order('created_at'),
    ]);
    setQuiz(q);
    setQuestions(qs || []);
    setLoading(false);
  }

  function openAdd() { setForm(EMPTY_QUESTION()); setEditQ(null); setError(''); setShowModal(true); }
  function openEdit(q) {
    const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]');
    setForm({ question: q.question, options: opts, correct_answer: q.correct_answer });
    setEditQ(q);
    setError('');
    setShowModal(true);
  }

  function updateOption(i, val) {
    const opts = [...form.options];
    opts[i] = val;
    setForm(p => ({ ...p, options: opts }));
  }

  function validate() {
    if (!form.question.trim()) return 'La question est requise.';
    const filled = form.options.filter(o => o.trim());
    if (filled.length < 2) return 'Au moins 2 options sont requises.';
    if (!form.correct_answer) return 'Sélectionnez la bonne réponse.';
    if (!form.options.includes(form.correct_answer)) return 'La bonne réponse doit être une des options.';
    return '';
  }

  async function handleSave() {
    const err = validate();
    if (err) { setError(err); return; }
    setSaving(true);
    const payload = { quiz_id: quizId, question: form.question, options: form.options.filter(o => o.trim()), correct_answer: form.correct_answer };
    if (editQ) {
      await supabase.from('questions').update(payload).eq('id', editQ.id);
    } else {
      await supabase.from('questions').insert(payload);
    }
    setShowModal(false);
    fetchData();
    setSaving(false);
  }

  async function deleteQ(id) {
    if (!confirm('Supprimer cette question?')) return;
    await supabase.from('questions').delete().eq('id', id);
    fetchData();
  }

  if (loading) return <div className="loading-center"><div className="spinner" /><span>Chargement...</span></div>;
  if (!quiz) return <div className="container" style={{ padding: '40px 0' }}><div className="alert alert-error">Quiz introuvable.</div></div>;

  return (
    <div style={{ padding: '32px 0' }}>
      <div className="container" style={{ maxWidth: '800px' }}>
        <Link to={`/teacher/courses/${courseId}`} className="btn btn-secondary btn-sm" style={{ marginBottom: '24px' }}>
          <ArrowLeft size={14} /> Retour au cours
        </Link>

        <div className="flex-between" style={{ marginBottom: '28px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '4px' }}>{quiz.title}</h1>
            <p style={{ color: 'var(--text-muted)' }}>{questions.length} question{questions.length !== 1 ? 's' : ''}</p>
          </div>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Ajouter une question
          </button>
        </div>

        {questions.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">❓</div>
            <h3>Aucune question</h3>
            <p style={{ marginBottom: '16px' }}>Ajoutez des questions à ce quiz.</p>
            <button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Ajouter</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {questions.map((q, i) => {
              const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]');
              return (
                <div key={q.id} className="card animate-in" style={{ animationDelay: `${i * 0.04}s` }}>
                  <div className="flex-between" style={{ marginBottom: '14px' }}>
                    <span style={{ fontWeight: 700 }}>
                      <span style={{ color: 'var(--primary)', marginRight: '8px' }}>Q{i + 1}.</span>{q.question}
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(q)}>Modifier</button>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteQ(q.id)}><Trash2 size={13} /></button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {opts.map((opt, j) => (
                      <div key={j} style={{
                        padding: '8px 14px', borderRadius: '8px', fontSize: '14px',
                        background: opt === q.correct_answer ? 'rgba(22,163,74,0.15)' : 'var(--bg)',
                        border: `1px solid ${opt === q.correct_answer ? 'rgba(22,163,74,0.4)' : 'var(--border)'}`,
                        color: opt === q.correct_answer ? '#86efac' : 'var(--text)',
                        display: 'flex', alignItems: 'center', gap: '8px'
                      }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '12px' }}>{String.fromCharCode(65+j)}.</span>
                        {opt}
                        {opt === q.correct_answer && <span style={{ marginLeft: 'auto', fontSize: '12px' }}>✓</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Question Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editQ ? 'Modifier la question' : 'Nouvelle question'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: '16px' }}>
                <AlertCircle size={16} />{error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Question *</label>
              <textarea className="form-textarea" placeholder="Entrez votre question..." value={form.question} onChange={e => setForm(p => ({ ...p, question: e.target.value }))} />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label className="form-label" style={{ marginBottom: '10px', display: 'block' }}>Options de réponse *</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {form.options.map((opt, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '8px', flexShrink: 0,
                      background: form.correct_answer === opt && opt ? 'rgba(22,163,74,0.2)' : 'var(--bg-card2)',
                      border: `2px solid ${form.correct_answer === opt && opt ? '#22c55e' : 'var(--border)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '13px',
                      color: form.correct_answer === opt && opt ? '#86efac' : 'var(--text-muted)'
                    }}>
                      {String.fromCharCode(65 + i)}
                    </div>
                    <input
                      className="form-input"
                      placeholder={`Option ${String.fromCharCode(65 + i)}`}
                      value={opt}
                      onChange={e => { updateOption(i, e.target.value); if (form.correct_answer === opt) setForm(p => ({ ...p, correct_answer: '' })); }}
                    />
                    <input
                      type="radio"
                      name="correct"
                      checked={form.correct_answer === opt && opt !== ''}
                      onChange={() => { if (opt) setForm(p => ({ ...p, correct_answer: opt })); }}
                      title="Cocher comme bonne réponse"
                      style={{ width: 18, height: 18, cursor: 'pointer', accentColor: '#22c55e' }}
                    />
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                Cliquez sur le bouton radio (●) pour sélectionner la bonne réponse.
              </p>
            </div>

            {form.correct_answer && (
              <div className="alert alert-success" style={{ marginBottom: '16px' }}>
                ✓ Bonne réponse: <strong>{form.correct_answer}</strong>
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Enregistrement...' : <><Save size={14} /> Enregistrer</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
