import type { BowlIngredient, BowlStep } from '../types'

export type BowlPick = { ing: BowlIngredient; qty: number }

interface VisualSpec {
  color: string
  color2: string
  pattern:
    | 'grains'
    | 'leaves'
    | 'cubes'
    | 'noodles'
    | 'strips'
    | 'crumbles'
    | 'fillet'
    | 'shrimp'
    | 'eggs'
    | 'kernels'
    | 'beans'
    | 'slices'
    | 'rings'
    | 'florets'
    | 'shreds'
    | 'dollop'
    | 'drizzle'
}

const VISUALS: Record<string, VisualSpec> = {
  // Bases
  'white-rice': { color: '#f5f0e4', color2: '#dfd6c2', pattern: 'grains' },
  'brown-rice': { color: '#c9ad86', color2: '#a4835a', pattern: 'grains' },
  'jasmine-rice': { color: '#faf6ec', color2: '#e4dbc7', pattern: 'grains' },
  'cauli-rice': { color: '#efe9da', color2: '#d5ccb8', pattern: 'crumbles' },
  romaine: { color: '#699e4c', color2: '#467430', pattern: 'leaves' },
  greens: { color: '#5b8c48', color2: '#7a4b5e', pattern: 'leaves' },
  kale: { color: '#35663b', color2: '#234a28', pattern: 'leaves' },
  quinoa: { color: '#d8be8f', color2: '#b39463', pattern: 'grains' },
  potatoes: { color: '#dfb15b', color2: '#b57b2b', pattern: 'cubes' },
  zoodles: { color: '#78b053', color2: '#b8dc86', pattern: 'noodles' },

  // Proteins
  chicken: { color: '#e5b982', color2: '#9a5d28', pattern: 'strips' },
  'chicken-strips': { color: '#e8c474', color2: '#8e6224', pattern: 'strips' },
  'beef-93': { color: '#7c4a32', color2: '#4d2b1b', pattern: 'crumbles' },
  'beef-85': { color: '#6e3d28', color2: '#452214', pattern: 'crumbles' },
  turkey: { color: '#b8845c', color2: '#8a5b38', pattern: 'crumbles' },
  steak: { color: '#7d3a2c', color2: '#b85a4a', pattern: 'strips' },
  salmon: { color: '#ee8264', color2: '#f7b29c', pattern: 'fillet' },
  shrimp: { color: '#f28c6b', color2: '#ffd0bf', pattern: 'shrimp' },
  'egg-whites': { color: '#faf8f2', color2: '#e2dccb', pattern: 'dollop' },
  eggs: { color: '#faf6eb', color2: '#f2b830', pattern: 'eggs' },
  tofu: { color: '#ebd9b4', color2: '#c59958', pattern: 'cubes' },
  rotisserie: { color: '#d49a5d', color2: '#8e5122', pattern: 'strips' },

  // Toppings
  corn: { color: '#f4c63d', color2: '#d99b18', pattern: 'kernels' },
  chickpeas: { color: '#dfc085', color2: '#b89252', pattern: 'beans' },
  'black-beans': { color: '#363237', color2: '#5c555e', pattern: 'beans' },
  edamame: { color: '#7cb854', color2: '#538a32', pattern: 'beans' },
  cucumber: { color: '#84c26b', color2: '#d9efc8', pattern: 'slices' },
  tomato: { color: '#df4535', color2: '#f58473', pattern: 'cubes' },
  'red-onion': { color: '#9c3d72', color2: '#dfa9c7', pattern: 'rings' },
  'pickled-onion': { color: '#d6458a', color2: '#f7a6cc', pattern: 'rings' },
  peppers: { color: '#eb5e34', color2: '#f5a638', pattern: 'strips' },
  broccoli: { color: '#42803e', color2: '#275925', pattern: 'florets' },
  mushrooms: { color: '#a8927c', color2: '#75604d', pattern: 'slices' },
  spinach: { color: '#3d7a3c', color2: '#255225', pattern: 'leaves' },
  'sweet-potato': { color: '#e57c35', color2: '#b34f17', pattern: 'cubes' },
  avocado: { color: '#83b84b', color2: '#c6df84', pattern: 'slices' },
  feta: { color: '#f7f5ee', color2: '#dcd7c9', pattern: 'cubes' },
  cheddar: { color: '#f09b28', color2: '#d47412', pattern: 'shreds' },
  parmesan: { color: '#f2e4ba', color2: '#d6be80', pattern: 'shreds' },
  cottage: { color: '#f8f6f0', color2: '#e2ddd0', pattern: 'dollop' },
  hummus: { color: '#e4cca0', color2: '#c7a46b', pattern: 'dollop' },
  jalapeno: { color: '#4fa33c', color2: '#b6df9c', pattern: 'rings' },

  // Sauces
  'hot-sauce': { color: '#d92e20', color2: '#f56a4d', pattern: 'drizzle' },
  salsa: { color: '#cf3829', color2: '#6a9e43', pattern: 'dollop' },
  'greek-yogurt': { color: '#f7f5ef', color2: '#89b37c', pattern: 'dollop' },
  tzatziki: { color: '#eef3ea', color2: '#6ea166', pattern: 'dollop' },
  'light-sour-cream': { color: '#faf8f2', color2: '#e4dfd2', pattern: 'dollop' },
  'light-ranch': { color: '#f4f2ea', color2: '#7da36a', pattern: 'drizzle' },
  'sriracha-mayo': { color: '#eb6e44', color2: '#f59c73', pattern: 'drizzle' },
  teriyaki: { color: '#5c2d16', color2: '#965228', pattern: 'drizzle' },
  bbq: { color: '#6b2818', color2: '#a34427', pattern: 'drizzle' },
  buffalo: { color: '#e85222', color2: '#f58442', pattern: 'drizzle' },
  vinaigrette: { color: '#d9b53b', color2: '#7b9c48', pattern: 'drizzle' },
  tahini: { color: '#d8be90', color2: '#b39463', pattern: 'drizzle' },
  soy: { color: '#452416', color2: '#78462c', pattern: 'drizzle' },
  'olive-oil': { color: '#c9b338', color2: '#e8d86b', pattern: 'drizzle' },
  honey: { color: '#e6a022', color2: '#f7c95c', pattern: 'drizzle' },
}

const FALLBACK_BY_STEP: Record<BowlStep, VisualSpec> = {
  base: { color: '#d6c39c', color2: '#b0996e', pattern: 'grains' },
  protein: { color: '#c47b5a', color2: '#8f4f32', pattern: 'strips' },
  topping: { color: '#6fa85b', color2: '#467a36', pattern: 'cubes' },
  sauce: { color: '#e4472b', color2: '#f28b50', pattern: 'drizzle' },
}

export function visualFor(ing: BowlIngredient): VisualSpec {
  return VISUALS[ing.id] ?? FALLBACK_BY_STEP[ing.step]
}

/** Small visual swatch for ingredient picker chips. */
export function IngredientSwatch({ ing }: { ing: BowlIngredient }) {
  const v = visualFor(ing)
  return (
    <svg className="ing-swatch" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" fill="var(--paper)" stroke="var(--rule)" strokeWidth="1" />
      {v.pattern === 'grains' && (
        <>
          <circle cx="16" cy="16" r="11.5" fill={v.color} />
          <g fill={v.color2} opacity="0.65">
            <ellipse cx="11" cy="12" rx="2.2" ry="1.1" transform="rotate(-25 11 12)" />
            <ellipse cx="19" cy="11" rx="2.2" ry="1.1" transform="rotate(20 19 11)" />
            <ellipse cx="15" cy="17" rx="2.2" ry="1.1" transform="rotate(10 15 17)" />
            <ellipse cx="21" cy="19" rx="2.2" ry="1.1" transform="rotate(-35 21 19)" />
            <ellipse cx="11" cy="21" rx="2.2" ry="1.1" transform="rotate(30 11 21)" />
          </g>
        </>
      )}
      {v.pattern === 'leaves' && (
        <g>
          <ellipse cx="12" cy="14" rx="6" ry="4.5" fill={v.color} transform="rotate(-25 12 14)" />
          <ellipse cx="20" cy="13" rx="5.5" ry="4" fill={v.color2} transform="rotate(28 20 13)" />
          <ellipse cx="16" cy="20" rx="6.5" ry="4.5" fill={v.color} transform="rotate(8 16 20)" />
        </g>
      )}
      {v.pattern === 'noodles' && (
        <g fill="none" strokeWidth="2.4" strokeLinecap="round">
          <path d="M8 13c3-4 6 4 9 0s6 4 7 0" stroke={v.color} />
          <path d="M7 18c4-3 6 4 10 0s5 3 8 0" stroke={v.color2} />
          <path d="M10 22c3-2 6 2 12-1" stroke={v.color} />
        </g>
      )}
      {v.pattern === 'strips' && (
        <g>
          <rect x="7" y="9" width="18" height="4.2" rx="2.1" fill={v.color} transform="rotate(-12 16 11)" />
          <rect x="7" y="14.5" width="18" height="4.2" rx="2.1" fill={v.color} transform="rotate(-12 16 16.5)" />
          <rect x="8" y="20" width="16" height="4" rx="2" fill={v.color} transform="rotate(-12 16 22)" />
          <path d="M11 9.5l1.5 13M16.5 8.5l1.5 13.5M21.5 9l1 12" stroke={v.color2} strokeWidth="1.2" opacity="0.7" />
        </g>
      )}
      {v.pattern === 'crumbles' && (
        <g>
          <circle cx="11" cy="13" r="3.4" fill={v.color} />
          <circle cx="18" cy="11" r="3.6" fill={v.color2} />
          <circle cx="21" cy="17" r="3.5" fill={v.color} />
          <circle cx="14" cy="19" r="3.8" fill={v.color2} />
          <circle cx="10" cy="20" r="2.8" fill={v.color} />
          <circle cx="16" cy="15" r="2.6" fill={v.color} />
        </g>
      )}
      {v.pattern === 'fillet' && (
        <g>
          <rect x="7" y="10" width="18" height="12" rx="4" fill={v.color} />
          <path d="M10 11c2 3 2 7 0 10M15 11c2 3 2 7 0 10M20 11c2 3 2 7 0 10" stroke={v.color2} strokeWidth="1.4" fill="none" />
        </g>
      )}
      {v.pattern === 'shrimp' && (
        <path d="M21 11c-4-3-10-1-11 4-1 4 2 8 6 7 2-.5 3-2 2-3.5" fill="none" stroke={v.color} strokeWidth="4.6" strokeLinecap="round" />
      )}
      {v.pattern === 'eggs' && (
        <g>
          <ellipse cx="16" cy="16" rx="10" ry="8.5" fill={v.color} stroke="var(--rule)" strokeWidth="0.8" />
          <circle cx="16.5" cy="16" r="4.3" fill={v.color2} />
        </g>
      )}
      {v.pattern === 'cubes' && (
        <g>
          <rect x="8" y="9" width="7" height="7" rx="1.6" fill={v.color} transform="rotate(-8 11.5 12.5)" />
          <rect x="17" y="10" width="6.5" height="6.5" rx="1.6" fill={v.color2} transform="rotate(12 20 13)" />
          <rect x="11.5" y="17" width="7" height="6.5" rx="1.6" fill={v.color} transform="rotate(6 15 20)" />
        </g>
      )}
      {v.pattern === 'kernels' && (
        <g>
          {[
            [11, 12], [16, 10.5], [21, 13], [13, 17], [18.5, 16.5], [11.5, 21], [17, 21.5], [21.5, 19.5],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.4" fill={i % 2 ? v.color2 : v.color} />
          ))}
        </g>
      )}
      {v.pattern === 'beans' && (
        <g>
          <ellipse cx="12" cy="12" rx="3.4" ry="2.2" fill={v.color} transform="rotate(-30 12 12)" />
          <ellipse cx="20" cy="13" rx="3.4" ry="2.2" fill={v.color2} transform="rotate(25 20 13)" />
          <ellipse cx="14" cy="19" rx="3.5" ry="2.3" fill={v.color} transform="rotate(15 14 19)" />
          <ellipse cx="21" cy="20" rx="3.2" ry="2.1" fill={v.color} transform="rotate(-20 21 20)" />
        </g>
      )}
      {v.pattern === 'slices' && (
        <g>
          <path d="M8 20a9 9 0 0 1 16 0z" fill={v.color} />
          <path d="M10.5 19a6.5 6.5 0 0 1 11 0z" fill={v.color2} />
        </g>
      )}
      {v.pattern === 'rings' && (
        <g fill="none" strokeWidth="2.4">
          <circle cx="13" cy="14" r="4.5" stroke={v.color} />
          <circle cx="19" cy="18" r="4.5" stroke={v.color2} />
        </g>
      )}
      {v.pattern === 'florets' && (
        <g>
          <rect x="14.5" y="17" width="3" height="6" rx="1" fill={v.color} />
          <circle cx="12" cy="14" r="4" fill={v.color} />
          <circle cx="16" cy="11.5" r="4.2" fill={v.color2} />
          <circle cx="20" cy="14" r="4" fill={v.color} />
        </g>
      )}
      {v.pattern === 'shreds' && (
        <g strokeLinecap="round" strokeWidth="2.2">
          <path d="M9 12l7-2M14 15l8-1M8 18l9 1M13 22l8-2" stroke={v.color} />
          <path d="M11 15l6 2M17 11l5 3" stroke={v.color2} />
        </g>
      )}
      {v.pattern === 'dollop' && (
        <g>
          <circle cx="16" cy="16" r="8.5" fill={v.color} stroke="var(--rule)" strokeWidth="0.7" />
          <path d="M13 14c2-2 6-1 6 2 0 2-2 3-4 2" fill="none" stroke={v.color2} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      {v.pattern === 'drizzle' && (
        <path
          d="M8 11c4-2 6 3 10 0s4 4 6 2M8 17c4-2 6 3 10 0s4 4 6 2M10 22c4-2 6 2 12 0"
          fill="none"
          stroke={v.color}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

/** Renders a topping or protein cluster centered around (cx, cy) inside the bowl. */
function Cluster({ ing, cx, cy, scale = 1 }: { ing: BowlIngredient; cx: number; cy: number; scale?: number }) {
  const v = visualFor(ing)
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`} className="bv-pop">
      {v.pattern === 'strips' && (
        <g>
          {[-14, -5, 4, 13].map((dy, i) => (
            <g key={i} transform={`translate(0 ${dy}) rotate(${-10 + i * 4})`}>
              <rect x="-24" y="-4.5" width="48" height="9" rx="4.5" fill={v.color} stroke={v.color2} strokeWidth="1" />
              <path d="M-14 -4l2 8M-3 -4l2 8M8 -4l2 8" stroke={v.color2} strokeWidth="1.5" opacity="0.65" />
            </g>
          ))}
        </g>
      )}
      {v.pattern === 'crumbles' && (
        <g>
          {[
            [-18, -10, 7], [-5, -14, 8], [10, -11, 7.5], [20, -2, 7],
            [-14, 3, 8], [0, -2, 8.5], [13, 6, 8], [-4, 12, 7.5],
            [-20, 11, 6.5], [18, 13, 6], [6, 15, 6.5],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? v.color2 : v.color} />
          ))}
        </g>
      )}
      {v.pattern === 'fillet' && (
        <g transform="rotate(-8)">
          <rect x="-28" y="-17" width="56" height="34" rx="10" fill={v.color} />
          <path d="M-18 -15c4 10 4 20 0 30M-6 -15c4 10 4 20 0 30M6 -15c4 10 4 20 0 30M18 -15c4 10 4 20 0 30" stroke={v.color2} strokeWidth="2.4" fill="none" opacity="0.85" />
        </g>
      )}
      {v.pattern === 'shrimp' && (
        <g>
          {[
            [-14, -8, -15], [12, -10, 35], [-10, 12, 110], [14, 10, -70],
          ].map(([x, y, rot], i) => (
            <path
              key={i}
              d="M8 -8c-6-4-14-1-15 6-1 6 3 11 9 10 3-.5 4-2.5 3-4.5"
              transform={`translate(${x} ${y}) rotate(${rot})`}
              fill="none"
              stroke={i % 2 ? v.color : v.color}
              strokeWidth="7.5"
              strokeLinecap="round"
            />
          ))}
        </g>
      )}
      {v.pattern === 'eggs' && (
        <g>
          {[[-14, -4], [14, 5]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <ellipse cx="0" cy="0" rx="15" ry="12.5" fill={v.color} stroke="rgba(0,0,0,0.12)" strokeWidth="1" />
              <circle cx="1" cy="0" r="6.5" fill={v.color2} />
            </g>
          ))}
        </g>
      )}
      {v.pattern === 'cubes' && (
        <g>
          {[
            [-14, -10, -12], [2, -12, 14], [14, -4, -6],
            [-12, 6, 10], [4, 5, -14], [14, 11, 8], [-2, 14, 4],
          ].map(([x, y, rot], i) => (
            <rect key={i} x={x - 6} y={y - 6} width="12" height="12" rx="3" fill={i % 3 === 0 ? v.color2 : v.color} transform={`rotate(${rot} ${x} ${y})`} />
          ))}
        </g>
      )}
      {v.pattern === 'kernels' && (
        <g>
          {[
            [-14, -8], [-5, -12], [5, -10], [14, -5],
            [-12, 2], [-2, -1], [8, 1], [15, 7],
            [-8, 11], [2, 12], [11, 13], [-16, 10],
          ].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="4.2" ry="3.4" fill={i % 2 ? v.color2 : v.color} transform={`rotate(${i * 25} ${x} ${y})`} />
          ))}
        </g>
      )}
      {v.pattern === 'beans' && (
        <g>
          {[
            [-14, -8, -25], [-2, -12, 20], [11, -7, -15],
            [-10, 4, 30], [3, 2, -35], [14, 6, 15],
            [-6, 13, -10], [8, 14, 25],
          ].map(([x, y, rot], i) => (
            <ellipse key={i} cx={x} cy={y} rx="6" ry="3.8" fill={i % 2 ? v.color2 : v.color} transform={`rotate(${rot} ${x} ${y})`} />
          ))}
        </g>
      )}
      {v.pattern === 'slices' && (
        <g>
          {[
            [-12, -6, -25], [4, -4, 5], [14, 8, 35], [-6, 10, -10],
          ].map(([x, y, rot], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
              <path d="M-13 5a13 13 0 0 1 26 0z" fill={v.color} />
              <path d="M-9.5 4a9.5 9.5 0 0 1 19 0z" fill={v.color2} />
            </g>
          ))}
        </g>
      )}
      {v.pattern === 'rings' && (
        <g fill="none" strokeWidth="3.2">
          <circle cx="-10" cy="-6" r="8" stroke={v.color} />
          <circle cx="8" cy="-8" r="7" stroke={v.color2} />
          <circle cx="0" cy="7" r="8.5" stroke={v.color} />
          <circle cx="14" cy="6" r="6.5" stroke={v.color2} />
        </g>
      )}
      {v.pattern === 'florets' && (
        <g>
          {[[-11, -5], [9, -7], [-2, 8]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle cx="-5" cy="0" r="6.5" fill={v.color} />
              <circle cx="1" cy="-5" r="7" fill={v.color2} />
              <circle cx="6" cy="1" r="6.5" fill={v.color} />
            </g>
          ))}
        </g>
      )}
      {v.pattern === 'leaves' && (
        <g>
          {[
            [-12, -6, -30], [6, -9, 25], [12, 5, -15], [-6, 9, 40],
          ].map(([x, y, rot], i) => (
            <ellipse key={i} cx={x} cy={y} rx="11" ry="7" fill={i % 2 ? v.color2 : v.color} transform={`rotate(${rot} ${x} ${y})`} />
          ))}
        </g>
      )}
      {v.pattern === 'shreds' && (
        <g strokeLinecap="round" strokeWidth="3.2">
          <path d="M-18 -8l14-4M-4 -12l16 3M-15 2l18-2M-6 9l16 4M-16 12l12-3M4 -2l14 6" stroke={v.color} />
          <path d="M-12 -3l12 5M2 -9l12 5M-10 10l14-4" stroke={v.color2} />
        </g>
      )}
      {v.pattern === 'dollop' && (
        <g>
          <circle cx="0" cy="0" r="17" fill={v.color} stroke="rgba(0,0,0,0.08)" strokeWidth="1" />
          <path d="M-7 -4c4-5 13-3 13 4 0 5-5 7-9 4" fill="none" stroke={v.color2} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {(v.pattern === 'grains' || v.pattern === 'noodles' || v.pattern === 'drizzle') && (
        <circle cx="0" cy="0" r="15" fill={v.color} />
      )}
    </g>
  )
}

/** Renders the base fill inside the bowl clip circle. */
function BaseLayer({ bases, clipId }: { bases: BowlPick[]; clipId: string }) {
  if (!bases.length) return null

  const renderFill = (ing: BowlIngredient, xOffset = 0, half = false) => {
    const v = visualFor(ing)
    return (
      <g key={ing.id} className="bv-pop">
        <rect x={half ? xOffset : 22} y="22" width={half ? 98 : 196} height="196" fill={v.color} />
        {v.pattern === 'grains' && (
          <g fill={v.color2} opacity="0.55">
            {Array.from({ length: 28 }, (_, i) => {
              const x = (half ? xOffset + 10 : 38) + ((i * 37) % (half ? 78 : 164))
              const y = 38 + ((i * 53) % 164)
              return <ellipse key={i} cx={x} cy={y} rx="4" ry="1.8" transform={`rotate(${(i * 41) % 180} ${x} ${y})`} />
            })}
          </g>
        )}
        {v.pattern === 'leaves' && (
          <g opacity="0.55">
            {Array.from({ length: 14 }, (_, i) => {
              const x = (half ? xOffset + 14 : 44) + ((i * 43) % (half ? 70 : 152))
              const y = 44 + ((i * 61) % 152)
              return (
                <ellipse
                  key={i}
                  cx={x}
                  cy={y}
                  rx="20"
                  ry="12"
                  fill={i % 2 ? v.color2 : v.color}
                  stroke={v.color2}
                  strokeWidth="1"
                  transform={`rotate(${(i * 47) % 180} ${x} ${y})`}
                />
              )
            })}
          </g>
        )}
        {v.pattern === 'cubes' && (
          <g opacity="0.65">
            {Array.from({ length: 16 }, (_, i) => {
              const x = (half ? xOffset + 12 : 42) + ((i * 41) % (half ? 74 : 156))
              const y = 42 + ((i * 59) % 156)
              return (
                <rect
                  key={i}
                  x={x - 7}
                  y={y - 7}
                  width="14"
                  height="14"
                  rx="3"
                  fill={v.color2}
                  transform={`rotate(${(i * 29) % 90} ${x} ${y})`}
                />
              )
            })}
          </g>
        )}
        {v.pattern === 'noodles' && (
          <g fill="none" stroke={v.color2} strokeWidth="4" strokeLinecap="round" opacity="0.7">
            {[55, 85, 115, 145, 175].map((y, i) => (
              <path key={i} d={`M30 ${y}q30 -14 60 0t60 0t60 0`} />
            ))}
          </g>
        )}
        {v.pattern === 'crumbles' && (
          <g fill={v.color2} opacity="0.6">
            {Array.from({ length: 24 }, (_, i) => {
              const x = (half ? xOffset + 10 : 38) + ((i * 39) % (half ? 78 : 164))
              const y = 38 + ((i * 51) % 164)
              return <circle key={i} cx={x} cy={y} r={3.5 + (i % 3)} />
            })}
          </g>
        )}
      </g>
    )
  }

  return (
    <g clipPath={`url(#${clipId})`}>
      {bases.length === 1 ? (
        renderFill(bases[0].ing)
      ) : (
        <>
          {renderFill(bases[0].ing, 22, true)}
          {renderFill(bases[1].ing, 120, true)}
          <line x1="120" y1="22" x2="120" y2="218" stroke="rgba(0,0,0,0.08)" strokeWidth="2" />
        </>
      )}
    </g>
  )
}

/** Live overhead SVG illustration of the bowl as ingredients are added. */
export function BowlVisual({
  items,
  size = 'lg',
  uidSuffix = 'main',
}: {
  items: BowlPick[]
  size?: 'lg' | 'sm' | 'xs'
  uidSuffix?: string
}) {
  const bases = items.filter((x) => x.ing.step === 'base')
  const proteins = items.filter((x) => x.ing.step === 'protein')
  const toppings = items.filter((x) => x.ing.step === 'topping')
  const sauces = items.filter((x) => x.ing.step === 'sauce')

  const clipId = `bowl-clip-${uidSuffix}`
  const gradId = `bowl-rim-${uidSuffix}`

  // Spread toppings in neat pockets around the bowl rim so each stays visible.
  const toppingSlots: [number, number][] = [
    [68, 86], [172, 86], [70, 154], [170, 154],
    [120, 62], [120, 178], [58, 120], [182, 120],
  ]

  return (
    <svg
      className={`bowl-svg bowl-svg-${size}`}
      viewBox="0 0 240 240"
      role="img"
      aria-label={items.length ? `Bowl with ${items.map((x) => x.ing.name).join(', ')}` : 'Empty bowl'}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="120" cy="120" r="94" />
        </clipPath>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="var(--paper-2)" />
          <stop offset="82%" stopColor="var(--rule)" />
          <stop offset="100%" stopColor="color-mix(in srgb, var(--ink) 18%, var(--rule))" />
        </radialGradient>
      </defs>

      {/* Soft table shadow */}
      <circle cx="122" cy="126" r="108" fill="rgba(0,0,0,0.10)" />

      {/* Outer stoneware rim */}
      <circle cx="120" cy="120" r="108" fill={`url(#${gradId})`} stroke="var(--rule)" strokeWidth="1.5" />

      {/* Inner ceramic bowl floor */}
      <circle cx="120" cy="120" r="94" fill="var(--paper)" />

      {items.length === 0 ? (
        <g opacity="0.55">
          <circle cx="120" cy="120" r="56" fill="none" stroke="var(--rule)" strokeWidth="2" strokeDasharray="5 6" />
          {size === 'lg' && (
            <text x="120" y="124" textAnchor="middle" fill="var(--muted)" fontSize="11.5" fontWeight="600">
              Tap ingredients
            </text>
          )}
        </g>
      ) : (
        <>
          {/* Layer 1: Base */}
          <BaseLayer bases={bases} clipId={clipId} />

          {/* Layer 2: Toppings arranged around the bowl */}
          <g clipPath={`url(#${clipId})`}>
            {toppings.slice(0, 8).map((t, idx) => {
              const [cx, cy] = toppingSlots[idx % toppingSlots.length]
              const s = t.qty > 1 ? 0.92 : 0.78
              return <Cluster key={t.ing.id} ing={t.ing} cx={cx} cy={cy} scale={s} />
            })}
          </g>

          {/* Layer 3: Protein focal point in the center */}
          <g clipPath={`url(#${clipId})`}>
            {proteins.map((p, idx) => {
              const count = proteins.length
              const cx = count === 1 ? 120 : idx === 0 ? 96 : 146
              const cy = count === 1 ? 118 : idx === 0 ? 112 : 128
              const s = p.qty >= 2 ? 1.18 : count > 1 ? 0.88 : 1.0
              return <Cluster key={p.ing.id} ing={p.ing} cx={cx} cy={cy} scale={s} />
            })}
          </g>

          {/* Layer 4: Sauce drizzle or dollop on top */}
          <g clipPath={`url(#${clipId})`}>
            {sauces.map((s, idx) => {
              const v = visualFor(s.ing)
              if (v.pattern === 'dollop') {
                const offset = idx * 24 - (sauces.length - 1) * 12
                return <Cluster key={s.ing.id} ing={s.ing} cx={120 + offset} cy={120 + (idx % 2 ? 14 : -10)} scale={0.78} />
              }
              return (
                <path
                  key={s.ing.id}
                  className="bv-pop"
                  d={
                    idx % 2 === 0
                      ? 'M58 92c22-18 32 22 58 2s38 22 64-2M64 134c24-16 34 20 58 2s34 18 56-4'
                      : 'M68 112c20-16 36 18 56 0s34 16 52-4'
                  }
                  fill="none"
                  stroke={v.color}
                  strokeWidth={s.qty > 1 ? 6 : 4.5}
                  strokeLinecap="round"
                  opacity="0.88"
                />
              )
            })}
          </g>
        </>
      )}

      {/* Subtle inner rim shadow for ceramic depth */}
      <circle cx="120" cy="120" r="94" fill="none" stroke="rgba(0,0,0,0.09)" strokeWidth="5" />
    </svg>
  )
}
