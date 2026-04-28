import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, Layers, ClipboardList, Zap, GraduationCap } from 'lucide-react';
import { useLang } from '../lib/LanguageContext';

export default function Home() {
  const { t, lang } = useLang();
  const isAr = lang === 'ar';

  return (
    <div style={{ minHeight: '100vh' }}>

      {/* ── Hero ── */}
      <section style={{
        padding: '90px 0 80px', textAlign: 'center',
        background: 'linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%)',
        borderBottom: '1px solid var(--border)'
      }}>
        <div className="container">
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            padding: '6px 18px', borderRadius: 999,
            background: '#eff6ff', border: '1px solid #bfdbfe',
            color: '#2563eb', fontSize: 13, fontWeight: 600, marginBottom: 24
          }}>
            <Zap size={13} /> {t('home_badge')}
          </div>

          <h1 style={{ fontSize: 'clamp(36px,6vw,64px)', fontWeight: 900, lineHeight: 1.08, marginBottom: 16 }}>
            {t('home_title1')}<br />
            <span style={{
              background: 'linear-gradient(135deg,#2563eb,#7c3aed)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>
              ENSSM LMS
            </span>
          </h1>

          <p style={{ color: 'var(--text-muted)', fontSize: 17, maxWidth: 500, margin: '0 auto 44px', lineHeight: 1.7 }}>
            {t('home_subtitle')}
          </p>

          {/* Single CTA — student only */}
          <Link to="/student" style={{ textDecoration: 'none' }}>
            <div style={{
              display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
              padding: '32px 48px', borderRadius: 20, cursor: 'pointer',
              background: '#fff', border: '2px solid #bfdbfe',
              boxShadow: '0 8px 32px rgba(37,99,235,0.12)',
              transition: 'all 0.25s ease', minWidth: 240
            }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 20px 48px rgba(37,99,235,0.2)'; e.currentTarget.style.borderColor = '#2563eb'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(37,99,235,0.12)'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
            >
              <div style={{
                width: 64, height: 64, borderRadius: 18, marginBottom: 16,
                background: 'linear-gradient(135deg,#2563eb,#0ea5e9)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(37,99,235,0.3)'
              }}>
                <GraduationCap size={32} color="#fff" />
              </div>
              <div style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', marginBottom: 6 }}>{t('home_student_label')}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 18 }}>{t('home_student_sub')}</div>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '10px 24px', borderRadius: 8, fontWeight: 600,
                background: 'linear-gradient(135deg,#2563eb,#0ea5e9)', color: '#fff', fontSize: 14
              }}>
                {t('home_start')} <ArrowRight size={15} />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ padding: '70px 0' }}>
        <div className="container">
          <h2 style={{ textAlign: 'center', fontSize: 26, fontWeight: 800, marginBottom: 44, color: 'var(--text)' }}>
            {t('home_how')}
          </h2>
          <div className="grid-3">
            {[
              { num: '01', icon: <Layers size={26} color="#2563eb" />, title: t('home_step1_title'), desc: t('home_step1_desc'), color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
              { num: '02', icon: <BookOpen size={26} color="#7c3aed" />, title: t('home_step2_title'), desc: t('home_step2_desc'), color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
              { num: '03', icon: <ClipboardList size={26} color="#059669" />, title: t('home_step3_title'), desc: t('home_step3_desc'), color: '#059669', bg: '#f0fdf4', border: '#bbf7d0' },
            ].map((s, i) => (
              <div key={i} className="card animate-in" style={{ textAlign: 'center', animationDelay: `${i * 0.1}s`, border: `1px solid ${s.border}`, background: s.bg }}>
                <div style={{
                  width: 60, height: 60, borderRadius: 16, background: '#fff', border: `1px solid ${s.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 16px', position: 'relative',
                  boxShadow: `0 4px 12px ${s.color}20`
                }}>
                  {s.icon}
                  <div style={{
                    position: 'absolute', top: -8, right: -8, width: 22, height: 22,
                    borderRadius: '50%', background: s.color, color: '#fff',
                    fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>{s.num}</div>
                </div>
                <h3 style={{ fontWeight: 700, marginBottom: 8, color: s.color }}>{s.title}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
