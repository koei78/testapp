export type LatLng = { lat: number; lng: number }

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

// simple localStorage cache to reduce calls in demo
function cacheGet(key: string): LatLng | null {
  try {
    const raw = localStorage.getItem(`geo:${key}`)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}
function cacheSet(key: string, value: LatLng) {
  try {
    localStorage.setItem(`geo:${key}`, JSON.stringify(value))
  } catch {}
}

export async function geocodeAddress(address: string): Promise<LatLng | null> {
  if (!address) return null
  const cached = cacheGet(address)
  if (cached) return cached
  if (!API_KEY) return null
  try {
    const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${API_KEY}`)
    const json = await res.json()
    const loc = json?.results?.[0]?.geometry?.location
    if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
      const val = { lat: loc.lat, lng: loc.lng }
      cacheSet(address, val)
      return val
    }
  } catch {}
  return null
}

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

