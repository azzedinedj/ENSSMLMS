import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { BookOpen, ChevronRight, Search, Clock } from 'lucide-react';

export default function StudentView() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchCourses();
  }, []);

  async function fetchCourses() {
    setLoading(true);
    const { data } = await supabase
      .from('courses')
      .select('*, lessons(count), quizzes(count)')
      .order('created_at', { ascending: false });
    setCourses(data || []);
    setLoading(false);
  }

  const filtered = courses.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: '40px 0' }}>
      <div className="container">
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }}>Mes cours</h1>
          <p style={{ color: 'var(--text-muted)' }}>Sélectionnez un cours pour accéder aux leçons et quiz</p>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', maxWidth: '400px', marginBottom: '32px' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="form-input"
            style={{ paddingLeft: '38px' }}
            placeholder="Rechercher un cours..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /><span>Chargement...</span></div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📚</div>
            <h3>{search ? 'Aucun résultat' : 'Aucun cours disponible'}</h3>
            <p>{search ? 'Essayez un autre terme.' : "Les cours seront disponibles bientôt."}</p>
          </div>
        ) : (
          <div className="grid-3">
            {filtered.map((course, i) => (
              <Link key={course.id} to={`/courses/${course.id}`} style={{ textDecoration: 'none' }}>
                <div className="card card-hover animate-in" style={{ animationDelay: `${i * 0.05}s`, cursor: 'pointer' }}>
                  {/* Color banner */}
                  <div style={{
                    height: '6px', borderRadius: '4px', marginBottom: '20px',
                    background: `hsl(${(i * 47 + 210) % 360}, 70%, 55%)`
                  }} />
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '12px', flexShrink: 0,
                      background: `hsla(${(i * 47 + 210) % 360}, 70%, 55%, 0.15)`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <BookOpen size={20} color={`hsl(${(i * 47 + 210) % 360}, 70%, 65%)`} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{ fontWeight: 700, marginBottom: '6px', fontSize: '16px' }}>{course.title}</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '13px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {course.description || 'Pas de description.'}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <span className="badge badge-blue">{course.lessons?.[0]?.count ?? 0} leçons</span>
                      <span className="badge badge-purple">{course.quizzes?.[0]?.count ?? 0} quiz</span>
                    </div>
                    <ChevronRight size={16} color="var(--text-muted)" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
