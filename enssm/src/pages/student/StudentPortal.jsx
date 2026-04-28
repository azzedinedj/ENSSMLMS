import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import {
  ChevronRight, Search, BookOpen, GraduationCap,
  Calculator, Atom, Monitor, Languages, Brain,
  Activity, Palette, FlaskConical, Globe, Music,
  BookMarked, Cpu, Database, Code2, Sigma
} from 'lucide-react';
import { useLang } from '../../lib/LanguageContext';

// Map specialty name keywords → lucide icon + colors
const SPECIALTY_MAP = [
  { keys: ['math','riyad','رياض'],       Icon: Sigma,        bg: 'linear-gradient(135deg,#1e3a8a,#2563eb)', accent:'#2563eb' },
  { keys: ['phys','فيز'],               Icon: Atom,         bg: 'linear-gradient(135deg,#4c1d95,#7c3aed)', accent:'#7c3aed' },
  { keys: ['info','comput','حاسو','معل'], Icon: Monitor,      bg: 'linear-gradient(135deg,#0c4a6e,#0ea5e9)', accent:'#0ea5e9' },
  { keys: ['lang','لغ'],                 Icon: Languages,    bg: 'linear-gradient(135deg,#78350f,#d97706)', accent:'#d97706' },
  { keys: ['philo','فلس'],               Icon: Brain,        bg: 'linear-gradient(135deg,#064e3b,#059669)', accent:'#059669' },
  { keys: ['sport','رياض'],              Icon: Activity,     bg: 'linear-gradient(135deg,#7f1d1d,#dc2626)', accent:'#dc2626' },
  { keys: ['art','فن'],                  Icon: Palette,      bg: 'linear-gradient(135deg,#831843,#db2777)', accent:'#db2777' },
  { keys: ['chim','كيم'],                Icon: FlaskConical, bg: 'linear-gradient(135deg,#134e4a,#0d9488)', accent:'#0d9488' },
  { keys: ['bio','أحي'],                 Icon: BookMarked,   bg: 'linear-gradient(135deg,#1a4731,#16a34a)', accent:'#16a34a' },
  { keys: ['elec','كهر'],               Icon: Cpu,          bg: 'linear-gradient(135deg,#1e1b4b,#4f46e5)', accent:'#4f46e5' },
  { keys: ['intel','ذكاء','ai'],         Icon: Brain,        bg: 'linear-gradient(135deg,#0f172a,#6366f1)', accent:'#6366f1' },
  { keys: ['géo','geo','جغر'],           Icon: Globe,        bg: 'linear-gradient(135deg,#0f4c75,#1b9aaa)', accent:'#1b9aaa' },
  { keys: ['music','موس'],               Icon: Music,        bg: 'linear-gradient(135deg,#3b0764,#9333ea)', accent:'#9333ea' },
  { keys: ['prog','code','برمج'],        Icon: Code2,        bg: 'linear-gradient(135deg,#1c1917,#78716c)', accent:'#78716c' },
];

const DEFAULT_SPEC = { Icon: BookOpen, bg:'linear-gradient(135deg,#374151,#6b7280)', accent:'#6b7280' };

function getSpecMeta(name = '') {
  const lower = name.toLowerCase();
  return SPECIALTY_MAP.find(m => m.keys.some(k => lower.includes(k))) || DEFAULT_SPEC;
}

export default function StudentPortal() {
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { t } = useLang();

  useEffect(() => { fetchSpecialties(); }, []);

  async function fetchSpecialties() {
    setLoading(true);
    const { data } = await supabase.from('specialties').select('*, courses(count)').order('created_at');
    setSpecialties(data || []);
    setLoading(false);
  }

  const filtered = specialties.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingTop: 62 }}>

      {/* Hero */}
      <div style={{ background: 'linear-gradient(135deg,#eff6ff 0%,#f5f3ff 100%)', borderBottom: '1.5px solid #e2e8f0', padding: '40px 0 36px', textAlign: 'center' }}>
        <div className="container">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 99, background: '#eef2ff', border: '1.5px solid #c7d2fe', color: '#6366f1', fontSize: 12.5, fontWeight: 700, marginBottom: 16 }}>
            <GraduationCap size={13} /> {t('portal_badge')}
          </div>
          <h1 style={{ fontSize: 'clamp(22px,4vw,38px)', fontWeight: 900, marginBottom: 8, color: '#0f172a' }}>
            {t('portal_title')}
          </h1>
          <p style={{ color: '#64748b', fontSize: 14, marginBottom: 24 }}>
            {t('portal_sub')}
          </p>
          {/* Search */}
          <div style={{ position: 'relative', maxWidth: 380, margin: '0 auto' }}>
            <Search size={14} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="form-input"
              style={{ paddingLeft: 38, borderRadius: 10, fontSize: 13.5, background: '#fff' }}
              placeholder={t('portal_search')}
              value={search} onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="container" style={{ padding: '32px 16px' }}>
        {loading ? (
          <div className="loading-center"><div className="spinner" /><span style={{ color: '#94a3b8' }}>Loading...</span></div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div style={{ width: 64, height: 64, borderRadius: 18, background: '#eef2ff', border: '1.5px solid #c7d2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <GraduationCap size={30} color="#6366f1" />
            </div>
            <h3>{t('portal_none')}</h3>
          </div>
        ) : (
          <>
            <p style={{ color: '#94a3b8', fontSize: 12.5, marginBottom: 20 }}>
              {filtered.length} {t('portal_available')}
            </p>
            <div className="grid-3" style={{ gap: 18 }}>
              {filtered.map((spec, i) => {
                const { Icon, bg, accent } = getSpecMeta(spec.name);
                const count = spec.courses?.[0]?.count ?? 0;
                return (
                  <button key={spec.id}
                    onClick={() => navigate(`/student/${spec.id}`)}
                    style={{
                      all: 'unset', cursor: 'pointer', display: 'block',
                      borderRadius: 18, overflow: 'hidden',
                      background: '#fff', border: '1.5px solid #e2e8f0',
                      transition: 'transform 0.22s ease, box-shadow 0.22s ease',
                      animation: `slideUp 0.3s ease ${i * 0.06}s both`,
                    }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = `0 16px 40px ${accent}30`; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)';  e.currentTarget.style.boxShadow = 'none'; }}
                  >
                    {/* Gradient header */}
                    <div style={{ background: bg, padding: '26px 22px 20px', position: 'relative', overflow: 'hidden' }}>
                      {/* Decorative circles */}
                      <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
                      <div style={{ position: 'absolute', bottom: -18, left: 8, width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

                      {/* Icon box */}
                      <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.18)', border: '1.5px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                        <Icon size={26} color="#fff" strokeWidth={1.8} />
                      </div>

                      <h2 style={{ fontSize: 17, fontWeight: 800, color: '#fff', marginBottom: 5 }}>{spec.name}</h2>
                      <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.75)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <BookOpen size={11} /> {count} {t('portal_courses')}
                      </div>
                    </div>

                    {/* Body */}
                    <div style={{ padding: '14px 18px 18px' }}>
                      <p style={{ color: '#64748b', fontSize: 12.5, lineHeight: 1.6, marginBottom: 14, minHeight: 34, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {spec.description || 'Click to explore lessons and quizzes.'}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 500 }}>{t('portal_access')}</span>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <ChevronRight size={14} color="#fff" />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
