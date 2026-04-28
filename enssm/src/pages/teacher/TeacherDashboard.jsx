import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import {
  Plus, BookOpen, Trash2, Edit3, ChevronRight, X,
  FileText, TrendingUp, Users, Layers, Settings,
  BarChart2, CheckCircle, LogOut, ShieldCheck
} from 'lucide-react';
import { useLang } from '../../lib/LanguageContext';

const EMOJI_OPTIONS = ['💻', '⚡', '📡', '🏗️', '🔬', '🧪', '📐', '🎓', '🔧', '🌐', '🤖', '📊', '⚽', '🎨', '🤔'];
const COLOR_OPTIONS = ['#2563eb', '#7c3aed', '#0ea5e9', '#d97706', '#059669', '#db2777', '#dc2626', '#0891b2'];

/* ─── Teacher specialty stored in localStorage ─── */
function getTeacherSpecialty() {
  try { return JSON.parse(localStorage.getItem('enssm_teacher_spec') || 'null'); } catch { return null; }
}
function setTeacherSpecialty(spec) {
  localStorage.setItem('enssm_teacher_spec', JSON.stringify(spec));
}

export default function TeacherDashboard() {
  const { t } = useLang();

  // Teacher's chosen specialty
  const [teacherSpec, setTeacherSpec] = useState(() => getTeacherSpecialty());
  const [showPicker, setShowPicker] = useState(() => !getTeacherSpecialty());

  const [specialties, setSpecialties] = useState([]);
  const [courses, setCourses] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('courses');
  const [stats, setStats] = useState({ courses: 0, lessons: 0, quizzes: 0, answers: 0 });
  const [quizStats, setQuizStats] = useState({});

  // Modals
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editCourse, setEditCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({ title: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name } to confirm delete
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (teacherSpec) fetchData();
    else fetchSpecialties();
  }, [teacherSpec]);

  async function fetchSpecialties() {
    const { data } = await supabase.from('specialties').select('*').order('created_at');
    setSpecialties(data || []);
    setLoading(false);
  }

  async function fetchData() {
    if (!teacherSpec) return;
    setLoading(true);

    // Fetch courses for THIS specialty only
    const { data: co } = await supabase
      .from('courses')
      .select('*, lessons(count), quizzes(count)')
      .eq('specialty_id', teacherSpec.id)
      .order('created_at', { ascending: false });

    // Fetch quizzes for those courses
    const courseIds = (co || []).map(c => c.id);
    let qzList = [];
    if (courseIds.length > 0) {
      const { data: qz } = await supabase
        .from('quizzes')
        .select('*, questions(count)')
        .in('course_id', courseIds)
        .order('created_at', { ascending: false });
      qzList = qz || [];
    }

    // Count lessons & answers
    let lessonCount = 0, answerCount = 0;
    if (courseIds.length > 0) {
      const [{ count: lc }, { count: ac }] = await Promise.all([
        supabase.from('lessons').select('*', { count: 'exact', head: true }).in('course_id', courseIds),
        supabase.from('answers').select('*', { count: 'exact', head: true })
          .in('quiz_id', qzList.map(q => q.id).length > 0 ? qzList.map(q => q.id) : ['00000000-0000-0000-0000-000000000000']),
      ]);
      lessonCount = lc || 0;
      answerCount = ac || 0;
    }

    setCourses(co || []);
    setQuizzes(qzList);
    setStats({ courses: (co || []).length, lessons: lessonCount, quizzes: qzList.length, answers: answerCount });
    setLoading(false);

    // fetch quiz stats
    qzList.forEach(q => fetchQuizStat(q.id));
  }

  async function fetchQuizStat(quizId) {
    const { data } = await supabase.from('answers').select('student_id, is_correct').eq('quiz_id', quizId);
    if (!data || data.length === 0) return;
    const students = new Set(data.map(a => a.student_id));
    const correct = data.filter(a => a.is_correct).length;
    setQuizStats(prev => ({
      ...prev,
      [quizId]: { participants: students.size, correct, total: data.length, rate: Math.round((correct / data.length) * 100) }
    }));
  }

  // Realtime
  useEffect(() => {
    const ch = supabase.channel('teacher-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'answers' }, payload => {
        fetchQuizStat(payload.new.quiz_id);
        setStats(prev => ({ ...prev, answers: prev.answers + 1 }));
      }).subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  // ── Course CRUD ──
  function openAddCourse() { setCourseForm({ title: '', description: '' }); setEditCourse(null); setShowCourseModal(true); }
  function openEditCourse(c) { setCourseForm({ title: c.title, description: c.description || '' }); setEditCourse(c); setShowCourseModal(true); }

  async function saveCourse() {
    if (!courseForm.title.trim()) return;
    setSaving(true);
    const payload = { ...courseForm, specialty_id: teacherSpec.id };
    if (editCourse) await supabase.from('courses').update(payload).eq('id', editCourse.id);
    else await supabase.from('courses').insert(payload);
    setShowCourseModal(false);
    await fetchData();
    setSaving(false);
  }
  function askDeleteCourse(course) {
    setDeleteTarget({ id: course.id, name: course.title });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.from('courses').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (error) {
      alert('Erreur lors de la suppression: ' + error.message);
      return;
    }
    await fetchData();
  }

  // logout specialty
  function changeSpecialty() {
    localStorage.removeItem('enssm_teacher_spec');
    setTeacherSpec(null);
    setShowPicker(true);
    fetchSpecialties();
  }

  // global stats for banner
  const totalParticipants = Object.values(quizStats).reduce((s, q) => s + q.participants, 0);
  const totalCorrect = Object.values(quizStats).reduce((s, q) => s + q.correct, 0);
  const totalAnswers = Object.values(quizStats).reduce((s, q) => s + q.total, 0);
  const globalRate = totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

  const tabStyle = tab => ({
    padding: '9px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
    fontFamily: 'var(--font)', fontSize: 14, fontWeight: 500,
    background: activeTab === tab ? '#7c3aed' : 'transparent',
    color: activeTab === tab ? '#fff' : 'var(--text-muted)',
    transition: 'var(--transition)'
  });

  /* ══════════════════════════════════════════
     SPECIALTY PICKER (first time)
  ══════════════════════════════════════════ */
  if (showPicker) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ maxWidth: 560, width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{ width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg,#7c3aed,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', boxShadow: '0 4px 16px rgba(124,58,237,0.3)' }}>
              <ShieldCheck size={32} color="#fff" />
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Accès Enseignant</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Sélectionnez votre spécialité pour accéder uniquement à vos cours
            </p>
          </div>

          {loading ? (
            <div className="loading-center"><div className="spinner" /></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {specialties.map(spec => (
                <button key={spec.id} onClick={() => {
                  setTeacherSpecialty(spec);
                  setTeacherSpec(spec);
                  setShowPicker(false);
                }} style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  padding: '16px 20px', borderRadius: 14,
                  background: '#fff', border: '2px solid var(--border)',
                  cursor: 'pointer', transition: 'all 0.2s ease',
                  textAlign: 'left', fontFamily: 'var(--font)'
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = spec.color || '#2563eb'; e.currentTarget.style.background = `${spec.color || '#2563eb'}08`; e.currentTarget.style.transform = 'translateX(4px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = '#fff'; e.currentTarget.style.transform = 'none'; }}
                >
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: `${spec.color || '#2563eb'}15`, border: `1px solid ${spec.color || '#2563eb'}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
                    {spec.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{spec.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{spec.description || '—'}</div>
                  </div>
                  <ChevronRight size={18} color="var(--text-dim)" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════
     MAIN DASHBOARD
  ══════════════════════════════════════════ */
  return (
    <div style={{ padding: '32px 0', minHeight: '100vh', background: 'var(--bg)' }}>
      <div className="container">

        {/* Header */}
        <div className="flex-between" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: `${teacherSpec.color || '#7c3aed'}15`, border: `1px solid ${teacherSpec.color || '#7c3aed'}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
              {teacherSpec.icon}
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)' }}>{teacherSpec.name}</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Espace enseignant — accès restreint à votre spécialité</p>
            </div>
          </div>
          <button onClick={changeSpecialty} className="btn btn-secondary btn-sm">
            <LogOut size={13} /> Changer
          </button>
        </div>

        {/* Stats */}
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <StatCard label="Matières" value={stats.courses} icon={<BookOpen size={18} />} color={teacherSpec.color || '#7c3aed'} bg={`${teacherSpec.color || '#7c3aed'}0d`} border={`${teacherSpec.color || '#7c3aed'}25`} />
          <StatCard label="Leçons" value={stats.lessons} icon={<FileText size={18} />} color="#0ea5e9" bg="#f0f9ff" border="#bae6fd" />
          <StatCard label="Quiz" value={stats.quizzes} icon={<Layers size={18} />} color="#7c3aed" bg="#f5f3ff" border="#ddd6fe" />
          <StatCard label="Réponses" value={stats.answers} icon={<TrendingUp size={18} />} color="#059669" bg="#f0fdf4" border="#bbf7d0" />
        </div>

        {/* Live Stats Banner */}
        {stats.answers > 0 && (
          <div style={{ marginBottom: 24, padding: '18px 22px', borderRadius: 14, background: 'linear-gradient(135deg,#f5f3ff,#eff6ff)', border: '1px solid #ddd6fe', display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 7px #22c55e', animation: 'pulse 1.5s ease infinite' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#7c3aed' }}>Live</span>
            </div>
            <AnalyticBit icon={<Users size={13} />} label="Participants" value={totalParticipants} color="#2563eb" />
            <AnalyticBit icon={<CheckCircle size={13} />} label="Correctes" value={totalCorrect} color="#059669" />
            <AnalyticBit icon={<BarChart2 size={13} />} label="Taux" value={`${globalRate}%`} color={globalRate >= 70 ? '#059669' : globalRate >= 40 ? '#d97706' : '#dc2626'} />
            <div style={{ flex: 1, minWidth: 100 }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Taux de réussite</div>
              <div className="progress-bar" style={{ height: 10 }}>
                <div className="progress-fill" style={{ width: `${globalRate}%`, background: `linear-gradient(90deg,${globalRate >= 70 ? '#16a34a' : globalRate >= 40 ? '#d97706' : '#dc2626'},${globalRate >= 70 ? '#22c55e' : globalRate >= 40 ? '#f59e0b' : '#ef4444'})` }} />
              </div>
            </div>
          </div>
        )}

        {/* Per-quiz stats */}
        {quizzes.length > 0 && Object.keys(quizStats).length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>Statistiques par quiz</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {quizzes.map(quiz => {
                const s = quizStats[quiz.id];
                if (!s) return null;
                return (
                  <div key={quiz.id} className="card" style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{quiz.title}</div>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{quiz.questions?.[0]?.count ?? 0} questions</span>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                        <AnalyticBit icon={<Users size={12} />} label="Participants" value={s.participants} color="#2563eb" />
                        <AnalyticBit icon={<CheckCircle size={12} />} label="Correctes" value={`${s.correct}/${s.total}`} color="#059669" />
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 80 }}>
                            <div className="progress-bar" style={{ height: 8 }}>
                              <div className="progress-fill" style={{ width: `${s.rate}%`, background: s.rate >= 70 ? '#16a34a' : s.rate >= 40 ? '#d97706' : '#dc2626' }} />
                            </div>
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 800, color: s.rate >= 70 ? '#059669' : s.rate >= 40 ? '#d97706' : '#dc2626' }}>{s.rate}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--bg-card)', borderRadius: 10, padding: 4, width: 'fit-content', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          <button style={tabStyle('courses')} onClick={() => setActiveTab('courses')}>
            <BookOpen size={13} style={{ display: 'inline', marginRight: 6 }} />Matières ({stats.courses})
          </button>
          <button style={tabStyle('quizzes')} onClick={() => setActiveTab('quizzes')}>
            <Layers size={13} style={{ display: 'inline', marginRight: 6 }} />Quiz ({stats.quizzes})
          </button>
        </div>

        {loading ? <div className="loading-center"><div className="spinner" /></div> : (
          <>
            {/* COURSES */}
            {activeTab === 'courses' && (
              <>
                <div className="flex-between" style={{ marginBottom: 14 }}>
                  <h2 style={{ fontWeight: 700 }}>Matières — {teacherSpec.name}</h2>
                  <button className="btn btn-primary btn-sm" onClick={openAddCourse}><Plus size={14} /> Ajouter</button>
                </div>
                {courses.length === 0 ? (
                  <div className="empty"><div className="empty-icon">📚</div><h3>Aucune matière</h3><button className="btn btn-primary" onClick={openAddCourse} style={{ marginTop: 12 }}><Plus size={14} /> Créer</button></div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {courses.map((course, i) => (
                      <div key={course.id} className="card animate-in" style={{ animationDelay: `${i * 0.03}s`, borderLeft: `4px solid ${teacherSpec.color || '#7c3aed'}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{course.title}</div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: '#eff6ff', color: '#2563eb', fontWeight: 600 }}>{course.lessons?.[0]?.count ?? 0} leçons</span>
                              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: '#f5f3ff', color: '#7c3aed', fontWeight: 600 }}>{course.quizzes?.[0]?.count ?? 0} quiz</span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => openEditCourse(course)}><Edit3 size={12} /></button>
                            <button
                              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: 'var(--font)' }}
                              onClick={() => askDeleteCourse(course)}
                            >
                              <Trash2 size={13} />
                            </button>
                            <Link to={`/teacher/courses/${course.id}`} className="btn btn-primary btn-sm">
                              Gérer <ChevronRight size={12} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* QUIZZES */}
            {activeTab === 'quizzes' && (
              <>
                <h2 style={{ fontWeight: 700, marginBottom: 14 }}>Quiz — {teacherSpec.name}</h2>
                {quizzes.length === 0 ? (
                  <div className="empty"><div className="empty-icon">📝</div><h3>Aucun quiz</h3><p>Créez des quiz depuis chaque matière.</p></div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {quizzes.map((quiz, i) => {
                      const s = quizStats[quiz.id];
                      return (
                        <div key={quiz.id} className="card animate-in" style={{ animationDelay: `${i * 0.03}s` }}>
                          <div style={{ fontWeight: 700, marginBottom: 8 }}>{quiz.title}</div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{quiz.questions?.[0]?.count ?? 0} questions</span>
                            {s ? (
                              <>
                                <AnalyticBit icon={<Users size={12} />} label="Participants" value={s.participants} color="#2563eb" />
                                <AnalyticBit icon={<CheckCircle size={12} />} label="Taux" value={`${s.rate}%`} color={s.rate >= 70 ? '#059669' : s.rate >= 40 ? '#d97706' : '#dc2626'} />
                              </>
                            ) : <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>Aucune réponse</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* COURSE MODAL */}
      {showCourseModal && (
        <div className="modal-overlay" onClick={() => setShowCourseModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editCourse ? 'Modifier la matière' : 'Nouvelle matière'}</h2>
              <button className="modal-close" onClick={() => setShowCourseModal(false)}><X size={20} /></button>
            </div>
            <div style={{ padding: '8px 14px', borderRadius: 8, background: `${teacherSpec.color}12`, border: `1px solid ${teacherSpec.color}25`, marginBottom: 16, fontSize: 13, color: teacherSpec.color, fontWeight: 600 }}>
              {teacherSpec.icon} Spécialité: {teacherSpec.name}
            </div>
            <div className="form-group">
              <label className="form-label">Titre *</label>
              <input className="form-input" placeholder="Ex: Intelligence Artificielle" value={courseForm.title} onChange={e => setCourseForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={courseForm.description} onChange={e => setCourseForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowCourseModal(false)}>Annuler</button>
              <button className="btn btn-primary" onClick={saveCourse} disabled={saving || !courseForm.title.trim()}>
                {saving ? '...' : (editCourse ? 'Mettre à jour' : 'Créer')}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* ════ DELETE CONFIRM MODAL ════ */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div style={{
            background: '#fff', border: '1px solid var(--border)', borderRadius: 16,
            padding: 32, maxWidth: 400, width: '100%', textAlign: 'center',
            animation: 'slideUp 0.2s ease', boxShadow: '0 20px 60px rgba(0,0,0,0.15)'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fef2f2', border: '2px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Trash2 size={24} color="#dc2626" />
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Supprimer la matière ?</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 8 }}>
              Vous allez supprimer :
            </p>
            <div style={{ padding: '10px 16px', borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border)', fontWeight: 700, marginBottom: 20, fontSize: 15 }}>
              {deleteTarget.name}
            </div>
            <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 24 }}>
              ⚠️ Toutes les leçons et quiz associés seront supprimés.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Annuler
              </button>
              <button
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font)', fontSize: 14, fontWeight: 600, opacity: deleting ? 0.6 : 1 }}
                onClick={confirmDelete}
                disabled={deleting}
              >
                <Trash2 size={14} />
                {deleting ? 'Suppression...' : 'Oui, supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>
    </div>
  );
}

function StatCard({ label, value, icon, color, bg, border }) {
  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color, textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</span>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color, boxShadow: `0 2px 6px ${color}20` }}>{icon}</div>
      </div>
      <div style={{ fontSize: 34, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
    </div>
  );
}

function AnalyticBit({ icon, label, value, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, background: '#fff', border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <span style={{ color }}>{icon}</span>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}:</span>
      <span style={{ fontSize: 12, fontWeight: 800, color }}>{value}</span>
    </div>
  );
}
