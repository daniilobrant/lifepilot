import { useEffect, useState } from 'react'
import { FormWindow } from './dialog.tsx'
import { skyIcon, skyIcons, skyName, weatherStrip, type Forecast, type StripItem } from '../runtime/weather-shared.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
const weekday = (day: string, style: 'short' | 'long' = 'short') => new Intl.DateTimeFormat('de-DE', { weekday: style, timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z')).replace('.', '')
const local = (zone: string) => new Date().toLocaleString('sv-SE', { timeZone: zone }).replace(' ', 'T').slice(0, 16)

function SkyIcon({ name, size = 24 }: { name: string, size?: number }) {
  return <svg className="sky-icon" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">{skyIcons[name]!.map(([tone, path], n) => <path key={n} data-tone={tone} d={path} />)}</svg>
}

function Strip({ items, label }: { items: StripItem[], label: string }) {
  return <ol className="weather-strip" tabIndex={0} aria-label={label}>
    {items.map(item => <li key={item.at + item.icon}>
      <span>{item.label}</span><SkyIcon name={item.icon} /><span className="visually-hidden">{item.name}</span>
      {item.temp === undefined ? <small>{item.icon === 'rise' ? 'Aufgang' : 'Untergang'}</small> : <><strong>{item.temp}°</strong><small data-wet={(item.rain ?? 0) >= 30 || undefined}>{item.rain ?? 0} %<span className="visually-hidden"> Regen</span></small></>}
    </li>)}
  </ol>
}

/** Wetter auf Start, so klein wie „Als Nächstes“ daneben: jetzt und die nächsten 24 Stunden. Die sieben Tage öffnen sich auf Klick. */
export function WeatherCard({ api }: { api: Api }) {
  const [state, setState] = useState<{ forecast: Forecast | null, place: boolean }>(), [chosen, setChosen] = useState<string>()
  useEffect(() => {
    let active = true
    const load = () => void api<{ forecast: Forecast | null, place: boolean }>('/weather', undefined, 15_000).then(value => { if (active) setState(value) }, () => {})
    load()
    const timer = setInterval(() => { if (!document.hidden) load() }, 300_000)
    return () => { active = false; clearInterval(timer) }
  }, [api])
  const forecast = state?.forecast, now = local(forecast?.zone ?? 'Europe/Berlin'), today = now.slice(0, 10), days = forecast?.days.filter(item => item.day >= today) ?? []
  if (state && !state.place) return null
  if (!forecast || !days[0]) return <section className="card weather-card" aria-label="Wetter"><p className="empty">{state ? 'Das Wetter ist gerade nicht erreichbar. LifePilot versucht es gleich noch einmal.' : 'Wetter wird geladen …'}</p></section>
  const next = weatherStrip(forecast, today, now), hour = next.find(item => item.temp !== undefined), day = days.find(item => item.day === chosen) ?? days[0]
  // Bei älterem Stand zählt die Vorhersage für die laufende Stunde, nicht die damalige Messung.
  const live = forecast.now && Date.now() - Date.parse(forecast.updated) < 3_600_000 ? forecast.now : null
  const place = forecast.place + (forecast.away ? ' · auf Reise' : '')
  return <section className="card weather-card" aria-label={'Wetter in ' + place}>
    <div className="weather-now">
      <small title={place}>{place}</small>
      <span className="weather-temp"><SkyIcon name={live ? skyIcon(live.sky, live.night) : hour?.icon ?? days[0].sky} size={32} /><strong>{live?.temp ?? hour?.temp ?? days[0].max}°</strong></span>
      <span>{live ? skyName(live.sky, live.night) : hour?.name}</span>
      <button type="button" className="link" onClick={() => setChosen(today)}>7 Tage →</button>
    </div>
    <Strip items={next} label="Verlauf der nächsten 24 Stunden" />
    {chosen ? <FormWindow title={'Wetter in ' + place} onClose={() => setChosen(undefined)} guard={false} wide><div className="weather-week">
      <div className="weather-days" role="group" aria-label="Tag wählen">
        {days.map(item => <button type="button" key={item.day} aria-pressed={item.day === day.day} aria-label={`${item.day === today ? 'Heute' : weekday(item.day, 'long')}, ${skyName(item.sky, false)}, ${item.min} bis ${item.max} Grad, Regen bis ${item.rain ?? 0} Prozent`} onClick={() => setChosen(item.day)}>
          <span>{item.day === today ? 'Heute' : weekday(item.day)}</span><SkyIcon name={item.sky} size={28} /><span>{item.max}°</span><small>{item.min}°</small><small data-wet={(item.rain ?? 0) >= 30 || undefined}>{item.rain ?? 0} %</small></button>)}
      </div>
      <p className="weather-facts"><strong>{day.day === today ? 'Heute' : weekday(day.day, 'long')} · {skyName(day.sky, false)}</strong><span>{day.min}° bis {day.max}° · Regen bis {day.rain ?? 0} %{day.rise && day.set ? ` · Sonne ${day.rise} – ${day.set}` : ''}</span></p>
      <Strip key={day.day} items={weatherStrip(forecast, day.day, now)} label={'Verlauf ' + (day.day === today ? 'heute' : 'am ' + weekday(day.day, 'long'))} />
      <small className="weather-source">Stand {new Date(forecast.updated).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, Deutscher Wetterdienst</small>
    </div></FormWindow> : null}
  </section>
}
