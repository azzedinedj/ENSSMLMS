import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, FileText, ClipboardList, ExternalLink, Play, Maximize2, X } from 'lucide-react';
import { useLang } from '../../lib/LanguageContext';

export default function CourseDetail() {
  const { specialtyId, courseId } = useParams();
  const navigate  = useNavigate();
  const { t }     = useLang();
  const [course,       setCourse]       = useState(null);
  const [lessons,      setLessons]      = useState([]);
  const [quizzes,      setQuizzes]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeLesson, setActiveLesson] = useState(null);
  const [activeTab,    setActiveTab]    = useState('lessons');
  const [fullscreen,   setFullscreen]   = useState(false);
  const [isMobile,     setIsMobile]     = useState(window.innerWidth < 700);

  useEffect(() => {
    fetchData();
    const onResize = () => setIsMobile(window.innerWidth < 700);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [courseId]);

  async function fetchData() {
    setLoading(true);
    const [{ data:c }, { data:l }, { data:q }] = await Promise.all([
      supabase.from('courses').select('*').eq('id', courseId).single(),
      supabase.from('lessons').select('*').eq('course_id', courseId).order('created_at'),
      supabase.from('quizzes').select('*, questions(count)').eq('course_id', courseId).order('created_at'),
    ]);
    setCourse(c); setLessons(l||[]); setQuizzes(q||[]);
    if (l && l.length > 0) setActiveLesson(l[0]);
    setLoading(false);
  }

  function getViewerUrl(lesson) {
    if (lesson.type === 'pptx') {
      return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(lesson.file_url)}&wdStartOn=1&wdEmbedCode=0&wdPrint=0`;
    }
    return lesson.file_url;
  }

  if (loading) return <div className="loading-center" style={{ paddingTop: 100 }}><div className="spinner" /></div>;
  if (!course) return <div className="container" style={{ padding: '40px 0' }}><div className="alert alert-error">Course not found.</div></div>;

  const tabBtn = (id, label, icon) => (
    <button onClick={() => setActiveTab(id)} style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '7px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
      fontFamily: 'var(--font)', fontSize: 13, fontWeight: 600,
      background: activeTab === id ? '#6366f1' : 'transparent',
      color:      activeTab === id ? '#fff'    : '#64748b',
      transition: 'var(--t)'
    }}>{icon}{label}</button>
  );

  return (
    <div style={{ paddingTop: 62, minHeight: '100vh', background: '#f8fafc' }}>

      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1.5px solid #e2e8f0', padding: '14px 0' }}>
        <div className="container">
          <Link to={`/student/${specialtyId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6366f1', fontSize: 13, fontWeight: 600, textDecoration: 'none', marginBottom: 8 }}>
            <ArrowLeft size={13} /> Back to subjects
          </Link>
          <h1 style={{ fontSize: 'clamp(17px,3vw,22px)', fontWeight: 800, color: '#0f172a', marginBottom: 2 }}>{course.title}</h1>
          {course.description && <p style={{ color: '#64748b', fontSize: 13 }}>{course.description}</p>}
        </div>
      </div>

      <div className="container" style={{ padding: '18px 16px' }}>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16, background: '#fff', borderRadius: 10, padding: 4, width: 'fit-content', border: '1.5px solid #e2e8f0' }}>
          {tabBtn('lessons', `Lessons (${lessons.length})`, <FileText size={13} />)}
          {tabBtn('quizzes', `Quizzes (${quizzes.length})`, <ClipboardList size={13} />)}
        </div>

        {/* LESSONS */}
        {activeTab === 'lessons' && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '200px 1fr',
            gap: 12,
            alignItems: 'start'
          }}>
            {/* Sidebar */}
            <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, padding: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', padding: '5px 8px 8px', textTransform: 'uppercase', letterSpacing: '.07em' }}>
                Course Lessons
              </div>
              {lessons.length === 0 ? (
                <p style={{ padding: '10px 8px', color: '#94a3b8', fontSize: 12.5 }}>No lessons yet.</p>
              ) : lessons.map(lesson => {
                const active = activeLesson?.id === lesson.id;
                return (
                  <button key={lesson.id} onClick={() => setActiveLesson(lesson)} style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                    padding: '9px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                    background: active ? '#eef2ff' : 'transparent',
                    borderLeft: `3px solid ${active ? '#6366f1' : 'transparent'}`,
                    textAlign: 'left', fontFamily: 'var(--font)', transition: 'var(--t)', marginBottom: 2
                  }}>
                    <FileText size={13} color={active ? '#6366f1' : '#94a3b8'} style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: 12.5, fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: active ? '#6366f1' : '#0f172a' }}>
                      {lesson.title}
                    </span>
                    <span style={{
                      fontSize: 9.5, padding: '1px 6px', borderRadius: 5, fontWeight: 700, flexShrink: 0,
                      background: lesson.type === 'pdf' ? '#fef2f2' : '#eff6ff',
                      color:      lesson.type === 'pdf' ? '#ef4444' : '#6366f1',
                      border:    `1px solid ${lesson.type === 'pdf' ? '#fecaca' : '#c7d2fe'}`
                    }}>{lesson.type.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>

            {/* Viewer */}
            <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
              {!activeLesson ? (
                <div className="empty"><div className="empty-icon">📄</div><h3>Select a lesson</h3></div>
              ) : (
                <>
                  {/* Toolbar */}
                  <div style={{ padding: '9px 14px', borderBottom: '1.5px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{activeLesson.title}</span>
                      <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 5, fontWeight: 700, background: activeLesson.type === 'pdf' ? '#fef2f2' : '#eff6ff', color: activeLesson.type === 'pdf' ? '#ef4444' : '#6366f1', border: `1px solid ${activeLesson.type === 'pdf' ? '#fecaca' : '#c7d2fe'}` }}>
                        {activeLesson.type.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => setFullscreen(true)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 7, border: '1.5px solid #c7d2fe', background: '#eef2ff', cursor: 'pointer', color: '#6366f1', fontSize: 11.5, fontWeight: 700 }}>
                        <Maximize2 size={12} /> Fullscreen
                      </button>
                      <a href={activeLesson.file_url} target="_blank" rel="noopener noreferrer"
                        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 7, border: '1.5px solid #e2e8f0', background: '#fff', color: '#475569', textDecoration: 'none', fontSize: 11.5, fontWeight: 700 }}>
                        <ExternalLink size={12} /> Open
                      </a>
                    </div>
                  </div>

                  {/* Iframe */}
                  {activeLesson.type === 'pptx' ? (
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9' }}>
                      <iframe
                        key={activeLesson.id}
                        src={getViewerUrl(activeLesson)}
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', display: 'block' }}
                        title={activeLesson.title}
                        allowFullScreen
                      />
                    </div>
                  ) : activeLesson.type === 'pdf' ? (
                    <iframe
                      key={activeLesson.id}
                      src={activeLesson.file_url}
                      style={{ width: '100%', height: 560, border: 'none', display: 'block' }}
                      title={activeLesson.title}
                    />
                  ) : (
                    <div style={{ height: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#94a3b8' }}>
                      <FileText size={36} />
                      <p>Preview not available.</p>
                      <a href={activeLesson.file_url} target="_blank" rel="noopener noreferrer" style={{ padding: '8px 16px', borderRadius: 8, background: '#6366f1', color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>Download</a>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* QUIZZES */}
        {activeTab === 'quizzes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {quizzes.length === 0 ? (
              <div className="empty"><div className="empty-icon">📝</div><h3>No quizzes available</h3></div>
            ) : quizzes.map((quiz, i) => (
              <div key={quiz.id} className="anim-up" style={{ animationDelay: `${i * 0.05}s`, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 14, padding: '16px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>{quiz.title}</h3>
                    <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 99, background: '#f5f3ff', color: '#8b5cf6', fontWeight: 600, border: '1px solid #ddd6fe' }}>
                      {quiz.questions?.[0]?.count ?? 0} questions
                    </span>
                  </div>
                  <button
                    onClick={() => navigate(`/student/${specialtyId}/course/${courseId}/quiz/${quiz.id}`)}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 20px', borderRadius: 10, background: '#6366f1', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'var(--font)', fontWeight: 700, fontSize: 13.5 }}>
                    <Play size={14} /> Start Quiz
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FULLSCREEN */}
      {fullscreen && activeLesson && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: '#000', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 46, background: '#1a1a2e', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', flexShrink: 0 }}>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>{activeLesson.title}</span>
            <button onClick={() => setFullscreen(false)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 14px', borderRadius: 7, background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'var(--font)', fontWeight: 700, fontSize: 12.5 }}>
              <X size={13} /> Close
            </button>
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <iframe
              key={'fs-' + activeLesson.id}
              src={getViewerUrl(activeLesson)}
              style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
              title={activeLesson.title}
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}
