import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, BookOpen, ClipboardList, ChevronRight, Play } from 'lucide-react';

export default function SpecialtyPage() {
  const { specialtyId } = useParams();
  const navigate = useNavigate();
  const [specialty, setSpecialty] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [specialtyId]);

  async function fetchData() {
    setLoading(true);
    const [{ data: s }, { data: c }] = await Promise.all([
      supabase.from('specialties').select('*').eq('id', specialtyId).single(),
      supabase.from('courses')
        .select('*, lessons(count), quizzes(count)')
        .eq('specialty_id', specialtyId)
        .order('created_at'),
    ]);
    setSpecialty(s);
    setCourses(c || []);
    setLoading(false);
  }

  if (loading) return <div className="loading-center"><div className="spinner" /><span>Chargement...</span></div>;
  if (!specialty) return (
    <div className="container" style={{ padding: '40px 0' }}>
      <div className="alert alert-error">Spécialité introuvable.</div>
    </div>
  );

  const COLORS = ['#2563eb', '#7c3aed', '#0ea5e9', '#d97706', '#059669', '#db2777'];

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(37,99,235,0.1), rgba(14,165,233,0.05))',
        borderBottom: '1px solid var(--border)',
        padding: '32px 0'
      }}>
        <div className="container">
          <Link to="/student" className="btn btn-secondary btn-sm" style={{ marginBottom: '20px' }}>
            <ArrowLeft size={14} /> Toutes les spécialités
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: 60, height: 60, borderRadius: '16px', fontSize: '30px',
              background: 'rgba(37,99,235,0.15)', border: '1px solid rgba(37,99,235,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {specialty.icon || '📚'}
            </div>
            <div>
              <h1 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '4px' }}>{specialty.name}</h1>
              <p style={{ color: 'var(--text-muted)' }}>{specialty.description}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Courses */}
      <div className="container" style={{ padding: '36px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
            Matières disponibles
            <span style={{ marginLeft: 10, fontSize: '14px', color: 'var(--text-muted)', fontWeight: 400 }}>
              ({courses.length})
            </span>
          </h2>
        </div>

        {courses.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📭</div>
            <h3>Aucune matière pour l'instant</h3>
            <p>L'enseignant n'a pas encore ajouté de cours pour cette spécialité.</p>
          </div>
        ) : (
          <div className="grid-3" style={{ gap: '18px' }}>
            {courses.map((course, i) => {
              const color = COLORS[i % COLORS.length];
              const lessonCount = course.lessons?.[0]?.count ?? 0;
              const quizCount = course.quizzes?.[0]?.count ?? 0;
              return (
                <div
                  key={course.id}
                  className="card"
                  style={{
                    cursor: 'pointer', transition: 'all 0.22s ease',
                    animation: `slideUp 0.3s ease ${i * 0.06}s both`
                  }}
                  onClick={() => navigate(`/student/${specialtyId}/course/${course.id}`)}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.borderColor = color;
                    e.currentTarget.style.boxShadow = `0 8px 30px ${color}20`;
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'var(--border)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {/* Top bar */}
                  <div style={{ height: '4px', borderRadius: '2px', background: color, marginBottom: '18px' }} />

                  {/* Icon + Title */}
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '12px', flexShrink: 0,
                      background: `${color}18`, border: `1px solid ${color}30`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <BookOpen size={20} color={color} />
                    </div>
                    <div>
                      <h3 style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px' }}>{course.title}</h3>
                      <p style={{
                        color: 'var(--text-muted)', fontSize: '12px',
                        overflow: 'hidden', display: '-webkit-box',
                        WebkitLineClamp: 2, WebkitBoxOrient: 'vertical'
                      }}>
                        {course.description || 'Cliquez pour accéder au cours.'}
                      </p>
                    </div>
                  </div>

                  {/* Stats */}
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <BookOpen size={12} color={color} /> {lessonCount} leçon{lessonCount !== 1 ? 's' : ''}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <ClipboardList size={12} color={color} /> {quizCount} quiz
                      </span>
                    </div>
                    <ChevronRight size={16} color={color} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
