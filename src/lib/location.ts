import type { SavedLocation } from '../types'

/** How each built-in chain shows up in OpenStreetMap brand / name tags. */
/** Chains that existed before a location's `checked` list was recorded. */
export const LEGACY_CHECKED = ['chipotle', 'cava', 'sweetgreen', 'chickfila', 'mcdonalds', 'wendys', 'subway', 'jerseymikes', 'panera', 'starbucks', 'dunkin']

export const CHAIN_MATCH: Record<string, RegExp> = {
  chipotle: /chipotle/i,
  cava: /^cava\b/i,
  sweetgreen: /sweetgreen/i,
  chickfila: /chick-?fil-?a/i,
  mcdonalds: /mcdonald/i,
  wendys: /wendy'?’?s/i,
  subway: /^subway$/i,
  jerseymikes: /jersey mike/i,
  panera: /panera/i,
  starbucks: /starbucks/i,
  dunkin: /dunkin/i,
  sheetz: /^sheetz/i,
  roots: /roots natural/i,
  foodlion: /^food lion/i,
  ihop: /\bihop\b/i,
  burgerking: /burger king/i,
  popeyes: /popeyes/i,
  kfc: /\bkfc\b|kentucky fried chicken/i,
  pandaexpress: /panda express/i,
  firehousesubs: /firehouse subs/i,
  jamba: /\bjamba\b/i,
  dollartree: /dollar tree/i,
}

const NAME_REGEX = 'chipotle|cava|sweetgreen|chick-fil-a|mcdonald|wendy|subway|jersey mike|panera|starbucks|dunkin|sheetz|roots natural|ihop|burger king|popeyes|kfc|kentucky fried chicken|panda express|firehouse subs|jamba|dollar tree'

export async function lookupZip(zip: string): Promise<{ lat: number; lon: number; label: string }> {
  const res = await fetch(`https://api.zippopotam.us/us/${encodeURIComponent(zip)}`)
  if (res.status === 404) throw new Error(`Couldn’t find zip code ${zip}.`)
  if (!res.ok) throw new Error('The zip code lookup service isn’t responding. Try again in a minute.')
  const data = await res.json()
  const p = data.places?.[0]
  if (!p) throw new Error(`Couldn’t find zip code ${zip}.`)
  return {
    lat: parseFloat(p.latitude),
    lon: parseFloat(p.longitude),
    label: `${p['place name']}, ${p['state abbreviation']}`,
  }
}

function milesBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

interface OsmElement {
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

const OVERPASS_ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']

async function queryOverpass(query: string): Promise<{ elements: OsmElement[] }> {
  let busy = false
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
        signal: AbortSignal.timeout(70_000),
      })
      if (res.ok) return await res.json()
      if (res.status === 429 || res.status >= 500) busy = true
    } catch {
      busy = true
    }
  }
  throw new Error(
    busy
      ? 'The free map service is overloaded right now. Try again in a minute, or pick a smaller radius.'
      : 'Couldn’t reach the map service. Check your connection and try again.',
  )
}

/** Finds restaurant locations near a point using OpenStreetMap data. */
export async function findNearby(zip: string, radiusMi: number): Promise<SavedLocation> {
  const { lat, lon, label } = await lookupZip(zip)
  // A bounding box uses Overpass's spatial index and is much faster than a radius search;
  // results outside the circle are dropped below.
  const dLat = radiusMi / 69
  const dLon = radiusMi / (69 * Math.cos((lat * Math.PI) / 180))
  const bbox = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map((n) => n.toFixed(4)).join(',')
  const query = `[out:json][timeout:60][bbox:${bbox}];
(
  nwr["amenity"="fast_food"]["brand"];
  nwr["amenity"="restaurant"]["brand"];
  nwr["amenity"="cafe"]["brand"];
  nwr["amenity"="fuel"]["brand"~"^Sheetz",i];
  nwr["shop"="convenience"]["brand"~"^Sheetz",i];
  nwr["shop"="supermarket"]["brand"~"^Food Lion",i];
  nwr["shop"="variety_store"]["brand"~"Dollar Tree",i];
  nwr["shop"="variety_store"]["name"~"Dollar Tree",i];
  nwr["amenity"~"^(fast_food|restaurant|cafe)$"][!"brand"]["name"~"${NAME_REGEX}",i];
);
out center tags;`

  const data = await queryOverpass(query)

  const nearby: SavedLocation['nearby'] = {}
  const others = new Map<string, { count: number; nearestMi: number }>()

  for (const el of data.elements) {
    const pLat = el.lat ?? el.center?.lat
    const pLon = el.lon ?? el.center?.lon
    const tags = el.tags ?? {}
    const brand = tags.brand || tags.name
    if (pLat === undefined || pLon === undefined || !brand) continue
    const mi = milesBetween(lat, lon, pLat, pLon)
    if (mi > radiusMi) continue

    const chainId = Object.keys(CHAIN_MATCH).find((id) => CHAIN_MATCH[id].test(brand))
    const bucket = chainId ? nearby : null
    if (bucket && chainId) {
      const cur = bucket[chainId]
      bucket[chainId] = cur ? { count: cur.count + 1, nearestMi: Math.min(cur.nearestMi, mi) } : { count: 1, nearestMi: mi }
    } else {
      const cur = others.get(brand)
      others.set(brand, cur ? { count: cur.count + 1, nearestMi: Math.min(cur.nearestMi, mi) } : { count: 1, nearestMi: mi })
    }
  }

  return {
    zip,
    label,
    lat,
    lon,
    radiusMi,
    nearby,
    others: [...others.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => a.nearestMi - b.nearestMi)
      .slice(0, 40),
    checked: Object.keys(CHAIN_MATCH),
    checkedAt: Date.now(),
  }
}

export const fmtMiles = (mi: number) => (mi < 0.1 ? '<0.1 mi' : mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi)} mi`)
