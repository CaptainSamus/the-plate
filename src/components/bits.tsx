import type { Macros } from '../types'
import { leanScore, swatch, tier } from '../lib/nutrition'

export function Ring({ value, goal, size = 200 }: { value: number; goal: number; size?: number }) {
  const stroke = 10
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = goal > 0 ? Math.min(value / goal, 1) : 0
  const over = value > goal
  const left = Math.round(goal - value)
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--rule)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? 'var(--accent)' : 'var(--ink)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div className="ring-center">
        <div className="ring-num">{Math.round(value).toLocaleString()}</div>
        <div className="ring-sub">of {goal.toLocaleString()} cal</div>
        <div className={'ring-left' + (over ? ' over' : '')}>
          {over ? `${Math.abs(left).toLocaleString()} over` : `${left.toLocaleString()} left`}
        </div>
      </div>
    </div>
  )
}

export function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const pct = goal > 0 ? Math.min((value / goal) * 100, 100) : 0
  return (
    <div className="macro">
      <div className="macro-top">
        <span className="kicker">{label}</span>
        <span className="macro-val">
          <b>{Math.round(value)}</b>
          <span className="muted"> / {goal}g</span>
        </span>
      </div>
      <div className="macro-track">
        <div className="macro-fill" style={{ width: pct + '%', background: color }} />
      </div>
    </div>
  )
}

export function Stars({ value, onChange, size = 'md' }: { value?: number; onChange?: (n: number) => void; size?: 'sm' | 'md' }) {
  const v = value ?? 0
  return (
    <span className={'stars ' + size} role={onChange ? 'radiogroup' : undefined} aria-label={`${v} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            className={n <= v ? 'on' : ''}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => onChange(n === v ? 0 : n)}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= v ? 'on' : ''}>★</span>
        ),
      )}
    </span>
  )
}

/** A meal photo, or typographic placeholder art when there is none. */
export function Photo({ src, name, className = '', cover = false }: { src?: string; name: string; className?: string; cover?: boolean }) {
  if (src) return <img className={'photo ' + className} src={src} alt={name} loading="lazy" />
  if (cover) {
    // Typographic "cover" for book pages without a photo.
    return (
      <div className={'photo placeholder cover ' + className} style={{ background: swatch(name || '?') }} aria-hidden="true">
        <span className="cover-mark">The Plate</span>
        <span className="cover-name">{name}</span>
      </div>
    )
  }
  return (
    <div className={'photo placeholder ' + className} style={{ background: swatch(name || '?') }} aria-hidden="true">
      <span>{(name || '?').trim().charAt(0).toUpperCase()}</span>
    </div>
  )
}

export function ScoreBadge({ m }: { m: Macros }) {
  const s = leanScore(m)
  const t = tier(s)
  return (
    <span className={'badge ' + t.cls} title="Grams of protein per 100 calories">
      {t.label} · {s.toFixed(1)}
    </span>
  )
}

export function MacroLine({ m }: { m: Macros }) {
  return (
    <span className="macroline">
      <b>{Math.round(m.calories)}</b> cal · <b>{Math.round(m.protein)}</b>p · {Math.round(m.carbs)}c · {Math.round(m.fat)}f
    </span>
  )
}
