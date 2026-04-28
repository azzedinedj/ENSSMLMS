// Shared UI components

export function CircleProgress({ pct = 0, color = '#6366f1', size = 80, thick = 7, sub = '', label = '' }) {
  const r   = (size - thick * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={thick}/>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={thick}
            strokeDasharray={circ} strokeDashoffset={offset}
            strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.6s ease' }}/>
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: size * 0.22, fontWeight: 800, color, lineHeight: 1 }}>{pct}%</span>
          {sub && <span style={{ fontSize: size * 0.14, color: '#94a3b8', fontWeight: 600 }}>{sub}</span>}
        </div>
      </div>
      {label && <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600, textAlign: 'center', maxWidth: size + 20 }}>{label}</span>}
    </div>
  );
}

export function StatChip({ icon, label, value, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 8, background: `${color}12`, border: `1px solid ${color}30` }}>
      <span style={{ color }}>{icon}</span>
      <span style={{ fontSize: 11, color: '#64748b' }}>{label}:</span>
      <span style={{ fontSize: 12, fontWeight: 700, color }}>{value}</span>
    </div>
  );
}

export function LiveDot() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s infinite' }}/>
      <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>LIVE</span>
    </span>
  );
}
