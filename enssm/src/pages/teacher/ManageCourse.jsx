import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Plus, Trash2, Upload, FileText, ClipboardList, X, Loader, Users, CheckCircle, ChevronRight, Eye, ExternalLink } from 'lucide-react';
import { getFileType } from '../../lib/utils';
import { CircleProgress } from '../../components/UI';

export default function ManageCourse() {
  const { courseId } = useParams();
  const [course,    setCourse]    = useState(null);
  const [lessons,   setLessons]   = useState([]);
  const [quizzes,   setQuizzes]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('lessons');
  const [quizStats, setQuizStats] = useState({});

  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showQuizModal,   setShowQuizModal]   = useState(false);
  const [lessonForm,      setLessonForm]      = useState({ title:'', file:null });
  const [quizForm,        setQuizForm]        = useState({ title:'' });
  const [uploading,       setUploading]       = useState(false);
  const [deleteTarget,    setDeleteTarget]    = useState(null);
  const [deleting,        setDeleting]        = useState(false);
  const [previewLesson,   setPreviewLesson]   = useState(null);
  const [previewQuiz,     setPreviewQuiz]     = useState(null);

  useEffect(() => { fetchData(); }, [courseId]);

  async function fetchData() {
    setLoading(true);
    const [{ data:c }, { data:l }, { data:q }] = await Promise.all([
      supabase.from('courses').select('*').eq('id', courseId).single(),
      supabase.from('lessons').select('*').eq('course_id', courseId).order('created_at'),
      supabase.from('quizzes').select('*, questions(count)').eq('course_id', courseId).order('created_at'),
    ]);
    setCourse(c); setLessons(l||[]); setQuizzes(q||[]);
    setLoading(false);
    if (q) q.forEach(qz => fetchQuizStats(qz.id));
  }

  async function fetchQuizStats(quizId) {
    const { data } = await supabase.from('answers').select('student_id,is_correct').eq('quiz_id', quizId);
    if (!data) return;
    const students = new Set(data.map(a => a.student_id));
    const correct  = data.filter(a => a.is_correct).length;
    const total    = data.length;
    setQuizStats(prev => ({ ...prev, [quizId]: { participants: students.size, correct, total, rate: total > 0 ? Math.round((correct/total)*100) : 0 } }));
  }

  useEffect(() => {
    const ch = supabase.channel('manage-rt').on('postgres_changes',{event:'INSERT',schema:'public',table:'answers'},() => {
      quizzes.forEach(q => fetchQuizStats(q.id));
    }).subscribe();
    return () => supabase.removeChannel(ch);
  }, [quizzes]);

  async function uploadLesson() {
    if (!lessonForm.title || !lessonForm.file) return;
    setUploading(true);
    const file = lessonForm.file;
    const ext  = file.name.split('.').pop();
    const path = `${courseId}/${Date.now()}.${ext}`;
    const { error: ue } = await supabase.storage.from('lessons').upload(path, file);
    if (ue) { alert('Upload error: ' + ue.message); setUploading(false); return; }
    const { data:{ publicUrl } } = supabase.storage.from('lessons').getPublicUrl(path);
    await supabase.from('lessons').insert({ course_id:courseId, title:lessonForm.title, file_url:publicUrl, type:getFileType(file.name) });
    setShowLessonModal(false); setLessonForm({ title:'', file:null }); setUploading(false); fetchData();
  }

  async function createQuiz() {
    if (!quizForm.title.trim()) return;
    await supabase.from('quizzes').insert({ course_id:courseId, title:quizForm.title });
    setShowQuizModal(false); setQuizForm({ title:'' }); fetchData();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'lesson') {
        const path = deleteTarget.item.file_url.split('/lessons/')[1];
        if (path) await supabase.storage.from('lessons').remove([decodeURIComponent(path)]);
        const { error } = await supabase.from('lessons').delete().eq('id', deleteTarget.item.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('quizzes').delete().eq('id', deleteTarget.item.id);
        if (error) throw error;
      }
      setDeleteTarget(null); await fetchData();
    } catch(e) { alert('Error: ' + e.message); }
    setDeleting(false);
  }

  async function openQuizPreview(quiz) {
    const { data: questions } = await supabase.from('questions').select('*').eq('quiz_id', quiz.id).order('created_at');
    setPreviewQuiz({ quiz, questions: questions||[] });
  }

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  if (!course) return <div className="container" style={{padding:'40px 0'}}><div className="alert alert-error">Course not found.</div></div>;

  const tabBtn = (id, label, icon) => (
    <button onClick={() => setActiveTab(id)} style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 16px', borderRadius:8, border:'none', cursor:'pointer', fontFamily:'var(--font)', fontWeight:600, fontSize:13, background:activeTab===id?'#6366f1':'transparent', color:activeTab===id?'#fff':'#64748b', transition:'var(--t)' }}>
      {icon}{label}
    </button>
  );

  return (
    <div style={{ paddingTop:62, minHeight:'100vh', background:'#f8fafc' }}>
      <div className="container" style={{ padding:'20px 16px' }}>
        <Link to="/teacher" style={{ display:'inline-flex', alignItems:'center', gap:6, color:'#6366f1', fontSize:13, fontWeight:600, textDecoration:'none', marginBottom:14 }}>
          <ArrowLeft size={13}/> Dashboard
        </Link>
        <h1 style={{ fontSize:22, fontWeight:800, marginBottom:4 }}>{course.title}</h1>
        {course.description && <p style={{ color:'#64748b', fontSize:13, marginBottom:16 }}>{course.description}</p>}

        <div style={{ display:'flex', gap:4, marginBottom:18, background:'#fff', borderRadius:10, padding:4, width:'fit-content', border:'1.5px solid #e2e8f0' }}>
          {tabBtn('lessons', `Lessons (${lessons.length})`, <FileText size={13}/>)}
          {tabBtn('quizzes', `Quizzes (${quizzes.length})`, <ClipboardList size={13}/>)}
        </div>

        {/* LESSONS */}
        {activeTab === 'lessons' && (
          <>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
              <h2 style={{ fontWeight:700, fontSize:16 }}>Lessons</h2>
              <button onClick={() => setShowLessonModal(true)} style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 16px', borderRadius:9, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer', fontFamily:'var(--font)', fontWeight:700, fontSize:13 }}>
                <Upload size={14}/> Add Lesson
              </button>
            </div>
            {lessons.length === 0 ? (
              <div className="empty"><div className="empty-icon">📄</div><h3>No lessons yet</h3><p>Add PDF or PowerPoint files.</p></div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {lessons.map(lesson => (
                  <div key={lesson.id} style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:13, padding:'13px 16px', display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
                    <div style={{ width:40, height:40, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', background: lesson.type==='pdf'?'#fef2f2':'#eef2ff', flexShrink:0 }}>
                      <FileText size={18} color={lesson.type==='pdf'?'#ef4444':'#6366f1'}/>
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, fontSize:14 }}>{lesson.title}</div>
                      <span style={{ fontSize:10.5, padding:'2px 8px', borderRadius:5, fontWeight:700, background:lesson.type==='pdf'?'#fef2f2':'#eef2ff', color:lesson.type==='pdf'?'#ef4444':'#6366f1', border:`1px solid ${lesson.type==='pdf'?'#fecaca':'#c7d2fe'}` }}>
                        {lesson.type.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ display:'flex', gap:7, flexShrink:0 }}>
                      <button onClick={() => setPreviewLesson(lesson)} style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', cursor:'pointer', color:'#475569', fontSize:12.5, fontWeight:600 }}>
                        <Eye size={13}/> Preview
                      </button>
                      <a href={lesson.file_url} target="_blank" rel="noopener noreferrer" style={{ display:'flex', alignItems:'center', padding:'6px 10px', borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', color:'#475569', textDecoration:'none' }}>
                        <ExternalLink size={13}/>
                      </a>
                      <button onClick={() => setDeleteTarget({ type:'lesson', item:lesson, name:lesson.title })} style={{ display:'flex', alignItems:'center', padding:'6px 10px', borderRadius:8, border:'1.5px solid #fecaca', background:'#fef2f2', color:'#ef4444', cursor:'pointer' }}>
                        <Trash2 size={13}/>
                      </button>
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
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
              <h2 style={{ fontWeight:700, fontSize:16 }}>Quizzes</h2>
              <button onClick={() => setShowQuizModal(true)} style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 16px', borderRadius:9, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer', fontFamily:'var(--font)', fontWeight:700, fontSize:13 }}>
                <Plus size={14}/> Create Quiz
              </button>
            </div>
            {quizzes.length === 0 ? (
              <div className="empty"><div className="empty-icon">📝</div><h3>No quizzes yet</h3><p>Create quizzes for your students.</p></div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {quizzes.map(quiz => {
                  const s = quizStats[quiz.id];
                  const rColor = s ? (s.rate>=70?'#10b981':s.rate>=40?'#f59e0b':'#ef4444') : '#94a3b8';
                  return (
                    <div key={quiz.id} style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:13, padding:'16px' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12, flexWrap:'wrap' }}>
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight:800, fontSize:15, marginBottom:6 }}>{quiz.title}</div>
                          <span style={{ fontSize:11, padding:'2px 9px', borderRadius:99, background:'#f5f3ff', color:'#8b5cf6', fontWeight:600, border:'1px solid #ddd6fe' }}>
                            {quiz.questions?.[0]?.count ?? 0} questions
                          </span>
                          {s ? (
                            <div style={{ display:'flex', gap:8, marginTop:10, flexWrap:'wrap', alignItems:'center' }}>
                              <CircleProgress pct={s.rate} color={rColor} size={60} thick={6}/>
                              <div>
                                <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                                  <span style={{ fontSize:12, color:'#6366f1', fontWeight:600, display:'flex', alignItems:'center', gap:4 }}><Users size={12}/>{s.participants} students</span>
                                  <span style={{ fontSize:12, color:'#10b981', fontWeight:600, display:'flex', alignItems:'center', gap:4 }}><CheckCircle size={12}/>{s.correct}/{s.total} correct</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p style={{ fontSize:12.5, color:'#94a3b8', marginTop:8 }}>No answers yet</p>
                          )}
                        </div>
                        <div style={{ display:'flex', flexDirection:'column', gap:7, flexShrink:0 }}>
                          <button onClick={() => openQuizPreview(quiz)} style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', cursor:'pointer', color:'#475569', fontSize:12.5, fontWeight:600 }}>
                            <Eye size={13}/> Preview
                          </button>
                          <div style={{ display:'flex', gap:7 }}>
                            <button onClick={() => setDeleteTarget({ type:'quiz', item:quiz, name:quiz.title })} style={{ display:'flex', alignItems:'center', padding:'6px 10px', borderRadius:8, border:'1.5px solid #fecaca', background:'#fef2f2', color:'#ef4444', cursor:'pointer' }}>
                              <Trash2 size={13}/>
                            </button>
                            <Link to={`/teacher/courses/${courseId}/quiz/${quiz.id}`} style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', borderRadius:8, background:'#6366f1', color:'#fff', textDecoration:'none', fontSize:12.5, fontWeight:700 }}>
                              Questions <ChevronRight size={12}/>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* LESSON UPLOAD MODAL */}
      {showLessonModal && (
        <div className="modal-overlay" onClick={() => setShowLessonModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Lesson</h2>
              <button className="modal-close" onClick={() => setShowLessonModal(false)}><X size={19}/></button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" placeholder="Lesson title" value={lessonForm.title} onChange={e => setLessonForm(p => ({ ...p, title:e.target.value }))}/>
            </div>
            <div className="form-group">
              <label className="form-label">File (PDF or PowerPoint) *</label>
              <input type="file" accept=".pdf,.ppt,.pptx" className="form-input" style={{ padding:8 }} onChange={e => setLessonForm(p => ({ ...p, file:e.target.files[0] }))}/>
            </div>
            {lessonForm.file && <div className="alert alert-info" style={{ marginBottom:14 }}>📎 {lessonForm.file.name} ({(lessonForm.file.size/1024/1024).toFixed(2)} MB)</div>}
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowLessonModal(false)}>Cancel</button>
              <button onClick={uploadLesson} disabled={uploading||!lessonForm.title||!lessonForm.file} style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 18px', borderRadius:9, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer', fontFamily:'var(--font)', fontWeight:700, fontSize:13, opacity:uploading||!lessonForm.title||!lessonForm.file?0.5:1 }}>
                {uploading ? <><Loader size={14}/> Uploading...</> : <><Upload size={14}/> Upload</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUIZ CREATE MODAL */}
      {showQuizModal && (
        <div className="modal-overlay" onClick={() => setShowQuizModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Quiz</h2>
              <button className="modal-close" onClick={() => setShowQuizModal(false)}><X size={19}/></button>
            </div>
            <div className="form-group">
              <label className="form-label">Quiz Title *</label>
              <input className="form-input" placeholder="Ex: Chapter 1 Quiz" value={quizForm.title} onChange={e => setQuizForm({ title:e.target.value })}/>
            </div>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowQuizModal(false)}>Cancel</button>
              <button onClick={createQuiz} disabled={!quizForm.title.trim()} style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 18px', borderRadius:9, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer', fontFamily:'var(--font)', fontWeight:700, fontSize:13, opacity:!quizForm.title.trim()?0.5:1 }}>
                <Plus size={14}/> Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div style={{ background:'#fff', border:'1.5px solid #fecaca', borderRadius:16, padding:28, maxWidth:380, width:'100%', textAlign:'center', animation:'popIn 0.2s ease' }} onClick={e => e.stopPropagation()}>
            <div style={{ width:52, height:52, borderRadius:'50%', background:'#fef2f2', border:'2px solid #fecaca', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' }}>
              <Trash2 size={22} color="#ef4444"/>
            </div>
            <h2 style={{ fontSize:17, fontWeight:800, marginBottom:8 }}>Delete {deleteTarget.type === 'lesson' ? 'Lesson' : 'Quiz'}?</h2>
            <div style={{ padding:'8px 14px', borderRadius:8, background:'#f8fafc', border:'1.5px solid #e2e8f0', fontWeight:700, margin:'10px 0 16px', fontSize:14 }}>{deleteTarget.name}</div>
            <div style={{ display:'flex', gap:10, justifyContent:'center' }}>
              <button className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
              <button onClick={confirmDelete} disabled={deleting} style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 18px', borderRadius:9, background:'#ef4444', color:'#fff', border:'none', cursor:'pointer', fontFamily:'var(--font)', fontWeight:700, fontSize:13, opacity:deleting?0.5:1 }}>
                <Trash2 size={13}/>{deleting ? 'Deleting...' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LESSON PREVIEW MODAL */}
      {previewLesson && (
        <div className="modal-overlay" onClick={() => setPreviewLesson(null)}>
          <div style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:16, width:'98vw', maxWidth:1200, height:'94vh', display:'flex', flexDirection:'column', animation:'popIn 0.2s ease', overflow:'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding:'11px 18px', borderBottom:'1.5px solid #e2e8f0', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0, background:'#f8fafc' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ padding:'3px 10px', borderRadius:99, background:'#eef2ff', color:'#6366f1', fontSize:11.5, fontWeight:700, border:'1px solid #c7d2fe' }}>Student Preview</span>
                <span style={{ fontWeight:700, fontSize:14 }}>{previewLesson.title}</span>
                <span style={{ fontSize:10.5, padding:'2px 7px', borderRadius:5, fontWeight:700, background:previewLesson.type==='pdf'?'#fef2f2':'#eef2ff', color:previewLesson.type==='pdf'?'#ef4444':'#6366f1', border:`1px solid ${previewLesson.type==='pdf'?'#fecaca':'#c7d2fe'}` }}>
                  {previewLesson.type.toUpperCase()}
                </span>
              </div>
              <div style={{ display:'flex', gap:7 }}>
                <a href={previewLesson.file_url} target="_blank" rel="noopener noreferrer" style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 12px', borderRadius:7, background:'#6366f1', color:'#fff', textDecoration:'none', fontSize:12, fontWeight:700 }}>
                  <ExternalLink size={12}/> Open
                </a>
                <button onClick={() => setPreviewLesson(null)} style={{ padding:6, borderRadius:7, border:'1.5px solid #e2e8f0', background:'#fff', cursor:'pointer', color:'#64748b', display:'flex', lineHeight:0 }}>
                  <X size={17}/>
                </button>
              </div>
            </div>
            <div style={{ flex:1, overflow:'hidden', background:'#1a1a2e' }}>
              {previewLesson.type === 'pdf' ? (
                <iframe src={previewLesson.file_url} style={{ width:'100%', height:'100%', border:'none', display:'block' }} title={previewLesson.title}/>
              ) : previewLesson.type === 'pptx' ? (
                <iframe key={previewLesson.id}
                  src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewLesson.file_url)}&wdStartOn=1&wdEmbedCode=0&wdPrint=0&wdZoom=100`}
                  style={{ width:'100%', height:'100%', border:'none', display:'block' }}
                  title={previewLesson.title} allowFullScreen/>
              ) : (
                <div style={{ height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, color:'#94a3b8' }}>
                  <FileText size={44}/>
                  <p>Preview not available for this file type.</p>
                  <a href={previewLesson.file_url} target="_blank" rel="noopener noreferrer" style={{ padding:'9px 18px', borderRadius:9, background:'#6366f1', color:'#fff', textDecoration:'none', fontSize:13, fontWeight:700 }}>Open File</a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* QUIZ PREVIEW MODAL */}
      {previewQuiz && (
        <div className="modal-overlay" onClick={() => setPreviewQuiz(null)}>
          <div style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:16, width:'95%', maxWidth:640, maxHeight:'92vh', overflowY:'auto', animation:'popIn 0.2s ease' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding:'14px 20px', borderBottom:'1.5px solid #e2e8f0', display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, background:'#fff', zIndex:10 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ padding:'3px 10px', borderRadius:99, background:'#f5f3ff', color:'#8b5cf6', fontSize:11.5, fontWeight:700, border:'1px solid #ddd6fe' }}>Student Quiz Preview</span>
                <span style={{ fontWeight:700, fontSize:14 }}>{previewQuiz.quiz.title}</span>
              </div>
              <button onClick={() => setPreviewQuiz(null)} style={{ padding:6, borderRadius:7, border:'1.5px solid #e2e8f0', background:'#fff', cursor:'pointer', color:'#64748b', display:'flex', lineHeight:0 }}><X size={17}/></button>
            </div>
            <div style={{ padding:20 }}>
              {previewQuiz.questions.length === 0 ? (
                <div className="empty"><div className="empty-icon">❓</div><h3>No questions yet</h3><p>Add questions via the Questions button.</p></div>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {previewQuiz.questions.map((q, i) => {
                    const options = Array.isArray(q.options) ? q.options : JSON.parse(q.options||'[]');
                    return (
                      <div key={q.id} style={{ borderRadius:12, border:'1.5px solid #e2e8f0', padding:16, position:'relative' }}>
                        <span style={{ position:'absolute', top:0, right:0, padding:'3px 10px', background:'#ecfdf5', borderBottomLeftRadius:8, fontSize:11, color:'#10b981', fontWeight:700 }}>
                          Correct: {q.correct_answer}
                        </span>
                        <div style={{ fontWeight:700, marginBottom:12, fontSize:14, paddingRight:100 }}>
                          <span style={{ color:'#6366f1', marginRight:6 }}>Q{i+1}.</span>{q.question}
                        </div>
                        <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                          {options.map((opt, j) => (
                            <div key={j} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 13px', borderRadius:9, border:`1.5px solid ${opt===q.correct_answer?'#a7f3d0':'#e2e8f0'}`, background:opt===q.correct_answer?'#ecfdf5':'#f8fafc', fontSize:13.5 }}>
                              <div style={{ width:22, height:22, borderRadius:6, background:opt===q.correct_answer?'#10b981':'#fff', border:`1.5px solid ${opt===q.correct_answer?'#10b981':'#e2e8f0'}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:800, color:opt===q.correct_answer?'#fff':'#94a3b8', flexShrink:0 }}>
                                {opt===q.correct_answer?'✓':String.fromCharCode(65+j)}
                              </div>
                              {opt}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  <div style={{ padding:'12px 14px', borderRadius:10, background:'#eef2ff', border:'1.5px solid #c7d2fe', fontSize:12.5, color:'#6366f1' }}>
                    Correct answers are shown here for teachers only. Students see them after submitting.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
