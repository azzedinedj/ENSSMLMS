import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { getStudentId } from '../../lib/utils';
import { useLang } from '../../lib/LanguageContext';
import { ArrowLeft, CheckCircle, XCircle, ChevronRight, Award, RefreshCw, Clock, AlertTriangle } from 'lucide-react';

const TIMER_SECONDS = 30;

export default function QuizPage() {
  const { specialtyId, courseId, quizId } = useParams();
  const navigate = useNavigate();
  const { t } = useLang();
  const studentId = getStudentId();

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Timer state
  const [currentQ, setCurrentQ] = useState(0);   // current question index
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [timeUp, setTimeUp] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => { fetchQuiz(); }, [quizId]);

  async function fetchQuiz() {
    setLoading(true);
    const [{ data: q }, { data: qs }] = await Promise.all([
      supabase.from('quizzes').select('*').eq('id', quizId).single(),
      supabase.from('questions').select('*').eq('quiz_id', quizId).order('created_at'),
    ]);
    setQuiz(q);
    setQuestions(qs || []);
    setLoading(false);
  }

  // Start timer when questions loaded
  useEffect(() => {
    if (questions.length > 0 && !submitted) startTimer();
    return () => clearInterval(timerRef.current);
  }, [questions, currentQ, submitted]);

  function startTimer() {
    clearInterval(timerRef.current);
    setTimeLeft(TIMER_SECONDS);
    setTimeUp(false);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleTimeUp() {
    setTimeUp(true);
    // auto move to next question after 1.5s
    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(prev => prev + 1);
        setTimeUp(false);
      }
    }, 1500);
  }

  function selectAnswer(questionId, option) {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [questionId]: option }));
    // Move to next question automatically after selection
    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(prev => prev + 1);
      }
    }, 400);
  }

  async function handleSubmit() {
    clearInterval(timerRef.current);
    if (Object.keys(answers).length === 0) {
      alert(t('quiz_all_required'));
      return;
    }
    setSubmitting(true);
    const rows = questions.map(q => ({
      quiz_id: quizId,
      question_id: q.id,
      student_id: studentId,
      answer: answers[q.id] || '—',
      is_correct: answers[q.id] === q.correct_answer,
    }));
    const { error } = await supabase.from('answers').insert(rows);
    if (error) { alert('Erreur lors de la soumission.'); setSubmitting(false); return; }
    const correct = rows.filter(r => r.is_correct).length;
    setResults({ correct, total: questions.length, score: Math.round((correct / questions.length) * 100) });
    setSubmitted(true);
    setSubmitting(false);
  }

  if (loading) return <div className="loading-center"><div className="spinner" /><span>Chargement...</span></div>;
  if (!quiz) return <div className="container" style={{ padding: '40px 0' }}><div className="alert alert-error">Quiz introuvable.</div></div>;

  /* ══ RESULTS ══ */
  if (submitted && results) {
    const pct = results.score;
    const color = pct >= 80 ? '#059669' : pct >= 50 ? '#d97706' : '#dc2626';
    const msg = pct >= 80 ? 'Excellent ! 🎉' : pct >= 50 ? 'Bon effort ! 👍' : 'Continuez à réviser ! 📖';
    return (
      <div style={{ padding: '40px 0' }}>
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card animate-in" style={{ textAlign: 'center', padding: '48px 40px' }}>
            <div style={{ width: 90, height: 90, borderRadius: '50%', background: `${color}12`, border: `3px solid ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <Award size={40} color={color} />
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>{t('quiz_done')}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{quiz.title}</p>
            <p style={{ color, fontWeight: 700, marginBottom: 28 }}>{msg}</p>

            <div style={{ background: `${color}08`, border: `1px solid ${color}25`, borderRadius: 16, padding: 24, marginBottom: 24 }}>
              <div style={{ fontSize: 60, fontWeight: 900, color, lineHeight: 1 }}>{pct}%</div>
              <div style={{ color: 'var(--text-muted)', marginTop: 8 }}>
                {results.correct} / {results.total} correctes
              </div>
              <div style={{ marginTop: 14 }}>
                <div className="progress-bar" style={{ height: 10 }}>
                  <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            </div>

            {/* Correction */}
            <div style={{ textAlign: 'left', marginBottom: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>{t('quiz_correction')}</div>
              {questions.map((q, i) => {
                const ua = answers[q.id];
                const ok = ua === q.correct_answer;
                return (
                  <div key={q.id} style={{ padding: '11px 14px', borderRadius: 10, marginBottom: 8, background: ok ? '#f0fdf4' : '#fef2f2', border: `1px solid ${ok ? '#bbf7d0' : '#fecaca'}` }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      {ok ? <CheckCircle size={15} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} /> : <XCircle size={15} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>Q{i + 1}. {q.question}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('quiz_your_answer')} <span style={{ color: ok ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{ua || '—'}</span></div>
                        {!ok && <div style={{ fontSize: 12 }}>{t('quiz_correct')} <span style={{ color: '#16a34a', fontWeight: 700 }}>{q.correct_answer}</span></div>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => { setAnswers({}); setSubmitted(false); setResults(null); setCurrentQ(0); }}>
                <RefreshCw size={14} /> {t('quiz_retry')}
              </button>
              <button className="btn btn-primary" onClick={() => navigate(`/student/${specialtyId}/course/${courseId}`)}>
                <ArrowLeft size={14} /> {t('quiz_back_course')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ══ QUIZ SCREEN ══ */
  if (questions.length === 0) return <div className="container" style={{ padding: 40 }}><div className="alert alert-info">Aucune question dans ce quiz.</div></div>;

  const q = questions[currentQ];
  const options = Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]');
  const selected = answers[q.id];
  const timerPct = (timeLeft / TIMER_SECONDS) * 100;
  const timerColor = timeLeft > 15 ? '#059669' : timeLeft > 8 ? '#d97706' : '#dc2626';
  const answered = Object.keys(answers).length;

  return (
    <div style={{ padding: '32px 0', minHeight: '100vh', background: 'var(--bg)' }}>
      <div className="container" style={{ maxWidth: 680 }}>

        <Link to={`/student/${specialtyId}/course/${courseId}`} className="btn btn-secondary btn-sm" style={{ marginBottom: 24 }}>
          <ArrowLeft size={14} /> {t('quiz_back')}
        </Link>

        {/* Quiz header */}
        <div className="card" style={{ marginBottom: 20, padding: '18px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <h1 style={{ fontSize: 18, fontWeight: 800 }}>{quiz.title}</h1>
            {/* Timer circle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 10, background: timeLeft <= 8 ? '#fef2f2' : timeLeft <= 15 ? '#fffbeb' : '#f0fdf4', border: `1px solid ${timerColor}30` }}>
              {timeLeft <= 8 ? <AlertTriangle size={16} color={timerColor} /> : <Clock size={16} color={timerColor} />}
              <span style={{ fontSize: 20, fontWeight: 900, color: timerColor, minWidth: 28, textAlign: 'center' }}>{timeLeft}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>sec</span>
            </div>
          </div>

          {/* Timer bar */}
          <div style={{ marginBottom: 14 }}>
            <div className="progress-bar" style={{ height: 6 }}>
              <div className="progress-fill" style={{ width: `${timerPct}%`, background: timerColor, transition: 'width 1s linear' }} />
            </div>
          </div>

          {/* Progress dots */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {questions.map((_, i) => (
              <button key={i} onClick={() => setCurrentQ(i)} style={{
                width: 30, height: 30, borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'var(--font)',
                fontSize: 12, fontWeight: 700,
                background: i === currentQ ? '#2563eb' : answers[questions[i].id] ? '#dcfce7' : 'var(--bg-card2)',
                color: i === currentQ ? '#fff' : answers[questions[i].id] ? '#16a34a' : 'var(--text-muted)',
                outline: i === currentQ ? '2px solid #2563eb' : 'none', outlineOffset: 2
              }}>{i + 1}</button>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {answered} / {questions.length} {t('quiz_answered')} — Q{currentQ + 1}/{questions.length}
          </div>
        </div>

        {/* Time up warning */}
        {timeUp && (
          <div className="alert alert-error" style={{ marginBottom: 16, animation: 'slideUp 0.2s ease' }}>
            <AlertTriangle size={16} /> Temps écoulé ! Passage à la question suivante...
          </div>
        )}

        {/* Question card */}
        <div className="card animate-in" key={q.id}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>
            <span style={{ color: '#2563eb', marginRight: 8 }}>Q{currentQ + 1}.</span>{q.question}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {options.map((opt, j) => {
              const isSel = selected === opt;
              return (
                <button key={j} onClick={() => selectAnswer(q.id, opt)} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', borderRadius: 12,
                  border: `2px solid ${isSel ? '#2563eb' : 'var(--border)'}`,
                  background: isSel ? '#eff6ff' : '#fff',
                  cursor: 'pointer', fontFamily: 'var(--font)', fontSize: 14, color: 'var(--text)',
                  textAlign: 'left', transition: 'all 0.15s ease',
                  boxShadow: isSel ? '0 0 0 3px rgba(37,99,235,0.1)' : 'none'
                }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                    border: `2px solid ${isSel ? '#2563eb' : 'var(--border)'}`,
                    background: isSel ? '#2563eb' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 800, color: isSel ? '#fff' : 'var(--text-muted)'
                  }}>
                    {isSel ? '✓' : String.fromCharCode(65 + j)}
                  </div>
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setCurrentQ(p => Math.max(0, p - 1))} disabled={currentQ === 0}>← Précédent</button>
            {currentQ < questions.length - 1 ? (
              <button className="btn btn-primary btn-sm" onClick={() => setCurrentQ(p => p + 1)}>Suivant →</button>
            ) : (
              <button className="btn btn-success" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Envoi...' : t('quiz_submit')} <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Submit all (floating) */}
        {answered > 0 && answered === questions.length && currentQ < questions.length - 1 && (
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <button className="btn btn-success" onClick={handleSubmit} disabled={submitting} style={{ padding: '12px 28px' }}>
              {submitting ? 'Envoi...' : t('quiz_submit')} <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
