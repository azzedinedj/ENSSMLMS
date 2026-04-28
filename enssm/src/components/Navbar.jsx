import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen } from 'lucide-react';
import { getStudentId } from '../lib/utils';
import { useLang } from '../lib/LanguageContext';

export default function Navbar() {
  const location = useLocation();
  const isTeacher = location.pathname.startsWith('/teacher');
  const isStudent = location.pathname.startsWith('/student');
  const { lang, switchLang } = useLang();
  const shortId = getStudentId().replace('student_', '').slice(0, 8).toUpperCase();

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      height: 62,
      background: '#ffffff',
      borderBottom: '1.5px solid #e2e8f0',
    }}>
      <div className="container" style={{ height: '100%', display: 'flex', alignItems: 'center', gap: 10 }}>

        {/* ── Logo + Wordmark ── */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none', flexShrink: 0 }}>
          <img
            src="/ennssm.png"
            alt="ENSSM Logo"
            style={{ width: 36, height: 36, borderRadius: 9, objectFit: 'cover', border: '1.5px solid #e2e8f0' }}
            onError={e => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextSibling.style.display = 'flex';
            }}
          />
          {/* Fallback icon if image fails */}
          <div style={{
            width: 36, height: 36, borderRadius: 9,
            background: isTeacher ? '#8b5cf6' : '#6366f1',
            display: 'none', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, color: '#fff', fontWeight: 800, flexShrink: 0
          }}>E</div>

          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a', lineHeight: 1.1 }}>
              ENSSM <span style={{ color: isTeacher ? '#8b5cf6' : '#6366f1' }}>LMS</span>
            </div>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#94a3b8', letterSpacing: '.07em', textTransform: 'uppercase' }}>
              {isTeacher ? 'Teacher' : isStudent ? 'Student' : 'Platform'}
            </div>
          </div>
        </Link>

        {/* ── Nav pills ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8, flex: 1 }}>
          {isStudent && (
            <Link to="/student" style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '5px 12px', borderRadius: 7,
              background: '#eef2ff', color: '#6366f1',
              fontSize: 12.5, fontWeight: 600, textDecoration: 'none',
              border: '1.5px solid #c7d2fe'
            }}>
              <BookOpen size={13} /> <span className="hide-xs">Specialties</span>
            </Link>
          )}
          {isTeacher && (
            <Link to="/teacher" style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '5px 12px', borderRadius: 7,
              background: '#f5f3ff', color: '#8b5cf6',
              fontSize: 12.5, fontWeight: 600, textDecoration: 'none',
              border: '1.5px solid #ddd6fe'
            }}>
              <LayoutDashboard size={13} /> <span className="hide-xs">Dashboard</span>
            </Link>
          )}
        </div>

        {/* ── Right side ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>

          {/* Lang switcher */}
          <div style={{ display: 'flex', background: '#f8fafc', borderRadius: 7, padding: 2, border: '1.5px solid #e2e8f0' }}>
            {[{ c: 'en', l: 'EN' }, { c: 'ar', l: 'ع' }].map(x => (
              <button key={x.c} onClick={() => switchLang(x.c)} style={{
                padding: '3px 10px', borderRadius: 5, border: 'none', cursor: 'pointer',
                fontFamily: 'var(--font)', fontWeight: 700, fontSize: 11.5,
                background: lang === x.c ? '#6366f1' : 'transparent',
                color:      lang === x.c ? '#fff'    : '#94a3b8',
                transition: 'var(--t)'
              }}>{x.l}</button>
            ))}
          </div>

          {/* Student ID */}
          {isStudent && (
            <div style={{
              padding: '4px 10px', borderRadius: 7,
              background: '#f0fdf4', border: '1.5px solid #a7f3d0',
              fontSize: 11, fontWeight: 700, color: '#065f46',
              display: 'flex', alignItems: 'center', gap: 5
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
              <span>ID: {shortId}</span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
