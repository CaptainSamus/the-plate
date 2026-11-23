import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import { SLOTS } from '../types'
import { addDays, fmtLongDate, leanScore, sum, tier, todayISO } from '../lib/nutrition'
import { MacroBar, MacroLine, Photo, Ring } from '../components/bits'
import { IconBookmark } from '../components/icons'

export function Today() {
  const { meals, goals } = useStore()
  const ui = useUI()
  const [date, setDate] = useState(todayISO)
  const isToday = date === todayISO()

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === date).sort((a, b) => a.createdAt - b.createdAt),
    [meals, date],
  )
  const total = sum(dayMeals)
  const score = leanScore(total)

  return (
    <div className="page today">
      <div className="dateline">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">←</button>
        <div className="dateline-text">
          <span className="kicker">{isToday ? 'Today' : date < todayISO() ? 'Looking back' : 'Ahead'}</span>
          <h1 className="display">{fmtLongDate(date)}</h1>
        </div>
        <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">→</button>
      </div>
      {!isToday && (
        <button className="link-btn center" onClick={() => setDate(todayISO())}>Back to today</button>
      )}

      <section className="hero-stats">
        <Ring value={total.calories} goal={goals.calories} />
        <div className="hero-side">
          <MacroBar label="Protein" value={total.protein} goal={goals.protein} color="var(--accent)" />
          <MacroBar label="Carbs" value={total.carbs} goal={goals.carbs} color="var(--mustard)" />
          <MacroBar label="Fat" value={total.fat} goal={goals.fat} color="var(--sage)" />
          {total.calories > 0 && (
            <p className="lean-note">
              <span className={'badge ' + tier(score).cls}>{tier(score).label}</span> day, at{' '}
              <b>{score.toFixed(1)}g</b> of protein per 100 calories.
            </p>
          )}
        </div>
      </section>

      <a className="bowl-cta" href="#/bowls"><span><b>Build a bowl</b> · base, protein, toppings, sauce, with macros and cost</span><span aria-hidden="true">→</span></a>

      {SLOTS.map((slot) => {
        const list = dayMeals.filter((m) => m.slot === slot)
        const slotTotal = sum(list)
        return (
          <section key={slot} className="slot">
            <header className="slot-head">
              <h2 className="section-title">{slot}</h2>
              <span className="rule" />
              {list.length > 0 && <span className="muted small">{Math.round(slotTotal.calories)} cal</span>}
            </header>
            <div className="meal-list">
              {list.map((m) => (
                <button key={m.id} className="meal-card" onClick={() => ui.openLog(m)}>
                  <Photo src={m.photo} name={m.name} className="meal-thumb" />
                  <div className="meal-body">
                    <div className="meal-name">{m.name}</div>
                    {m.place && <div className="meal-place">{m.place}</div>}
                    <MacroLine m={m} />
                  </div>
                  {m.pageId && <span className="bookmark" title="In your book"><IconBookmark /></span>}
                </button>
              ))}
              <button className="add-slot" onClick={() => ui.openLog({ slot, date })}>+ Add {slot}</button>
            </div>
          </section>
        )
      })}
    </div>
  )
}
