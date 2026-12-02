import { Problem } from '../runtime/settings.ts'
import { fetchBoundedJson } from './trip-places.ts'
import type { PlaceHit } from '../runtime/planning-types.ts'

/*
 * Ortssuche für die Planung, nur nach Klick. Der eingegebene Suchtext geht an den Kartendienst Photon (wie bei Reisen).
 * Koordinaten aus langen Google-Maps-Links werden lokal gelesen; bei Kurzlinks wird nur die Weiterleitung bei Google erfragt.
 */
const shortHosts = new Set(['maps.app.goo.gl', 'goo.gl'])
const googleHost = (host: string) => /^(?:www\.|maps\.)?google\.(?:com|de|at|ch)$/u.test(host)
const unreadable = () => new Problem(400, 'Aus diesem Link lässt sich kein Ort lesen. Öffne den Ort in Google Maps und kopiere den Link aus der Adresszeile.')
const valid = (lat: number, lon: number) => Math.abs(lat) <= 90 && Math.abs(lon) <= 180
const decode = (value: string) => { try { return decodeURIComponent(value.replace(/\+/gu, ' ')) } catch { return '' } }

export function readMapsLink(url: URL): { hit?: PlaceHit, query?: string } {
  const full = url.pathname + url.search
  const name = decode(/\/place\/([^/@?]+)/u.exec(url.pathname)?.[1] ?? '').replace(/[\u0000-\u001f\u007f]/gu, '').trim().slice(0, 160)
  const query = ['q', 'query', 'destination'].map(key => url.searchParams.get(key)?.trim() ?? '').find(Boolean) ?? ''
  const pair = /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/u.exec(full) ?? /^(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)$/u.exec(query) ?? /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/u.exec(full)
  if (pair && valid(Number(pair[1]), Number(pair[2]))) {
    return { hit: { label: name || 'Ort aus Google-Maps-Link', detail: 'Aus deinem Google-Maps-Link', lat: Number(pair[1]), lon: Number(pair[2]) } }
  }
  const text = query || name
  return text ? { query: text.slice(0, 160) } : {}
}

async function followShortLink(start: URL, request: typeof fetch): Promise<URL> {
  let url = start
  for (let hop = 0; hop < 3; hop++) {
    if (url.hostname === 'consent.google.com') {
      const next = url.searchParams.get('continue')
      if (!next) break
      url = new URL(next)
    }
    if (googleHost(url.hostname)) return url
    if (!shortHosts.has(url.hostname)) break
    let response: Response
    try { response = await request(url, { redirect: 'manual', signal: AbortSignal.timeout(5000) }) }
    catch { throw new Problem(503, 'Der Kurzlink ist gerade nicht erreichbar.') }
    await response.body?.cancel()
    const location = response.headers.get('location')
    if (!location) break
    url = new URL(location, url)
    if (url.protocol !== 'https:') break
  }
  if (googleHost(url.hostname)) return url
  throw unreadable()
}

function hitsFromPhoton(raw: unknown): PlaceHit[] {
  const features = raw && typeof raw === 'object' && 'features' in raw && Array.isArray(raw.features) ? raw.features : []
  return features.slice(0, 8).flatMap((feature: any) => {
    const point = feature?.geometry?.coordinates, props = feature?.properties ?? {}
    const str = (key: string) => typeof props[key] === 'string' ? props[key].replace(/[\u0000-\u001f\u007f]/gu, '').trim() : ''
    if (!Array.isArray(point) || typeof point[0] !== 'number' || typeof point[1] !== 'number' || !valid(point[1], point[0])) return []
    const street = [str('street'), str('housenumber')].filter(Boolean).join(' ')
    const city = [str('postcode'), str('city') || str('district') || str('county')].filter(Boolean).join(' ')
    const label = (str('name') || street || city).slice(0, 120)
    if (!label) return []
    return [{ label: [label, city && !label.includes(city) ? city : ''].filter(Boolean).join(', ').slice(0, 160),
      detail: [street !== label ? street : '', str('country')].filter(Boolean).join(' · ').slice(0, 140), lat: point[1], lon: point[0] }]
  })
}

export async function searchPlanningPlaces(input: unknown, request: typeof fetch = fetch, json: (url: URL) => Promise<unknown> = fetchBoundedJson): Promise<PlaceHit[]> {
  let query = typeof input === 'string' ? input.trim() : ''
  if (query.length < 3 || query.length > 800 || /[\p{Cc}]/u.test(query)) throw new Problem(400, 'Gib mindestens drei Zeichen oder einen Google-Maps-Link ein.')
  if (/^https?:\/\//iu.test(query)) {
    let url: URL
    try { url = new URL(query) } catch { throw unreadable() }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !(shortHosts.has(url.hostname) || googleHost(url.hostname))) {
      throw new Problem(400, 'Nur Links von Google Maps werden gelesen.')
    }
    const read = readMapsLink(shortHosts.has(url.hostname) ? await followShortLink(url, request) : url)
    if (read.hit) return [read.hit]
    if (!read.query) throw unreadable()
    query = read.query
  }
  if (query.length > 160) throw new Problem(400, 'Der Suchtext ist zu lang.')
  const url = new URL('https://photon.komoot.io/api/')
  url.search = new URLSearchParams({ q: query, lang: 'de', limit: '6' }).toString()
  try { return hitsFromPhoton(await json(url)) }
  catch { throw new Problem(503, 'Die Ortssuche ist gerade nicht erreichbar.') }
}
