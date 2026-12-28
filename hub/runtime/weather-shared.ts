/* Wetter auf Start: Wetterlage, Symbole und Zeitstrahl. Reine Funktionen, für Mac und Server; das iPhone führt dieselben Symbole in app.js. */
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'thunder'
export type WeatherHour = { at: string, temp: number, rain: number | null, sky: Sky, night: boolean }
export type WeatherDay = { day: string, min: number, max: number, rain: number | null, sky: Sky, rise: string, set: string }
/** `zone` ist die Zeitzone des Orts, `away` heißt: Reiseziel statt Wohnort. */
export type Forecast = { place: string, zone: string, away?: boolean, updated: string, now: { temp: number, feels: number | null, sky: Sky, night: boolean } | null, hours: WeatherHour[], days: WeatherDay[] }

export const skyNames: Record<Sky, string> = { clear: 'Klar', partly: 'Teils bewölkt', cloudy: 'Bewölkt', fog: 'Nebel', drizzle: 'Leichter Regen', rain: 'Regen', snow: 'Schnee', thunder: 'Gewitter' }
export const skyName = (sky: Sky, night: boolean) => sky === 'clear' && !night ? 'Sonnig' : skyNames[sky]

/** Wettercode der Weltorganisation für Meteorologie (WMO 4677) in eine unserer acht Lagen. */
export function skyOf(code: number): Sky | null {
  if (code === 0 || code === 1) return 'clear'
  if (code === 2) return 'partly'
  if (code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57 || code === 61 || code === 80) return 'drizzle'
  if (code >= 62 && code <= 67 || code === 81 || code === 82) return 'rain'
  if (code >= 71 && code <= 77 || code === 85 || code === 86) return 'snow'
  if (code >= 95 && code <= 99) return 'thunder'
  return null
}

const cloud = 'M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.5a4.3 4.3 0 0 1 .3 8.5z', high = 'M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6.5a4.3 4.3 0 0 1 .3 8.5z', low = 'M6.5 20a3.6 3.6 0 0 1-.4-7.18A5 5 0 0 1 15.5 12.3a3.9 3.9 0 0 1 .3 7.7z'
const sun = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19', moon = 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z'
/** Teile eines Wettersymbols von hinten nach vorn: Farbton und Pfad. */
export const skyIcons: Record<string, [tone: 'sun' | 'moon' | 'cloud' | 'rain', path: string][]> = {
  clear: [['sun', sun]], 'clear-night': [['moon', moon]],
  partly: [['sun', 'M19.5 8.5a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0ZM16 1.5v1.5m7 5.5h-1.5M21 3.5l-1 1M11 3.5l1 1'], ['cloud', low]],
  'partly-night': [['moon', 'M21.5 9.5A5.5 5.5 0 0 1 14.5 2.5a5.5 5.5 0 1 0 7 7Z'], ['cloud', low]],
  cloudy: [['cloud', cloud]], fog: [['cloud', high], ['rain', 'M6 18.5h12M8 21.5h8']],
  drizzle: [['cloud', high], ['rain', 'M9.5 18l-.7 2.5M14.5 18l-.7 2.5']], rain: [['cloud', high], ['rain', 'M8 18l-1 3.5M12.5 18l-1 3.5M17 18l-1 3.5']],
  snow: [['cloud', high], ['rain', 'M8 18.2v.1M12 18.2v.1M16 18.2v.1M10 21.3v.1M14 21.3v.1']], thunder: [['cloud', high], ['sun', 'm12.5 15.5-2.5 3.5h3.5l-2 3.5']],
  rise: [['sun', 'M3 19h18M7 19a5 5 0 0 1 10 0M12 4v6M9.5 6.5 12 4l2.5 2.5']], set: [['sun', 'M3 19h18M7 19a5 5 0 0 1 10 0M12 4v6M9.5 7.5 12 10l2.5-2.5']],
}
export const skyIcon = (sky: Sky, night: boolean) => night && skyIcons[sky + '-night'] ? sky + '-night' : sky

/** Typisches Wetter eines Tags zwischen 8 und 20 Uhr: nass ab drei nassen Stunden, Gewitter ab zwei, sonst die häufigste Lage. */
export function daySky(hours: WeatherHour[], day: string): Sky | null {
  const all = hours.filter(hour => hour.at.startsWith(day) && hour.at.slice(11, 13) >= '08' && hour.at.slice(11, 13) < '20').map(hour => hour.sky), wet = all.filter(sky => ['drizzle', 'rain', 'snow', 'thunder'].includes(sky))
  if (all.length < 6) return null
  if (wet.filter(sky => sky === 'thunder').length >= 2) return 'thunder'
  const pool = wet.length >= 3 ? wet : all.filter(sky => !wet.includes(sky)), count = (sky: Sky) => pool.filter(item => item === sky).length
  return [...new Set(pool)].sort((a, b) => count(b) - count(a))[0] ?? null
}

export type StripItem = { at: string, label: string, icon: string, name: string, temp?: number, rain?: number | null }
/** Zeitstrahl: heute ab der laufenden Stunde für 24 Stunden, sonst der ganze Tag; Sonnenauf- und -untergang stehen an ihrer Stelle. */
export function weatherStrip(forecast: Forecast, day: string, now: string): StripItem[] {
  const today = day === now.slice(0, 10), from = today ? now.slice(0, 13) + ':00' : day + 'T00:00', first = forecast.hours.findIndex(hour => hour.at >= from)
  if (first < 0) return []
  const hours = forecast.hours.slice(first, first + 24), last = hours.at(-1)!.at.slice(0, 13) + ':59', start = today ? now : from
  return [...hours.map((hour, n) => ({ at: hour.at, label: today && n === 0 ? 'Jetzt' : hour.at.slice(11, 13) + ' Uhr', icon: skyIcon(hour.sky, hour.night), name: skyName(hour.sky, hour.night), temp: hour.temp, rain: hour.rain })),
    ...forecast.days.flatMap(item => [{ at: item.day + 'T' + item.rise, label: item.rise, icon: 'rise', name: 'Sonnenaufgang' }, { at: item.day + 'T' + item.set, label: item.set, icon: 'set', name: 'Sonnenuntergang' }]).filter(item => item.at.length === 16 && item.at >= start && item.at <= last)]
    .sort((a, b) => a.at.localeCompare(b.at))
}
