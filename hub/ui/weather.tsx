import { useEffect, useState } from 'react'
import { skyIcon, skyIcons, skyName, weatherStrip, type Forecast } from '../runtime/weather-shared.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
const weekday = (day: string, style: 'short' | 'long' = 'short') => new Intl.DateTimeFormat('de-DE', { weekday: style, timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z')).replace('.', '')
const berlin = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Berlin' }).replace(' ', 'T').slice(0, 16)

function SkyIcon({ name, size = 24 }: { name: string, size?: number }) {
  return <svg className="sky-icon" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">{skyIcons[name]!.map(([tone, path], n) => <path key={n} data-tone={tone} d={path} />)}</svg>
}

/** Wetter für heute und die nächsten Tage: oben der Überblick, darunter der Zeitstrahl des gewählten Tags. */
export function WeatherCard({ api }: { api: Api }) {
  const [state, setState] = useState<{ forecast: Forecast | null, place: boolean }>(), [chosen, setChosen] = useState('')
  useEffect(() => {
    let active = true
    const load = () => void api<{ forecast: Forecast | null, place: boolean }>('/weather', undefined, 15_000).then(value => { if (active) setState(value) }, () => {})
    load()
    const timer = setInterval(() => { if (!document.hidden) load() }, 300_000)
    return () => { active = false; clearInterval(timer) }
  }, [api])
  const now = berlin(), today = now.slice(0, 10), forecast = state?.forecast, days = forecast?.days.filter(item => item.day >= today) ?? []
  const day = days.find(item => item.day === chosen) ?? days[0]
  if (state && !state.place) return null
  if (!forecast || !day) return <section className="card weather-card" aria-label="Wetter"><p className="empty">{state ? 'Das Wetter ist gerade nicht erreichbar. LifePilot versucht es gleich noch einmal.' : 'Wetter wird geladen …'}</p></section>
  const current = day.day === today, strip = weatherStrip(forecast, day.day, now), hour = strip.find(item => item.temp !== undefined)
  // Bei älterem Stand zählt die Vorhersage für die laufende Stunde, nicht die damalige Messung.
  const live = current && forecast.now && Date.now() - Date.parse(forecast.updated) < 3_600_000 ? forecast.now : null
  const icon = live ? skyIcon(live.sky, live.night) : current && hour ? hour.icon : day.sky, name = live ? skyName(live.sky, live.night) : current && hour ? hour.name : skyName(day.sky, false)
  return <section className="card weather-card" aria-label="Wetter">
    <div className="weather-head">
      <SkyIcon name={icon} size={48} />
      <div className="weather-now"><strong>{current ? `${live?.temp ?? hour?.temp ?? day.max}°` : `${day.max}°`}</strong><span>{current ? name : `${weekday(day.day, 'long')} · ${name}`}</span></div>
      <dl className="weather-facts">
        <div><dt>Tiefst / Höchst</dt><dd>{day.min}° / {day.max}°</dd></div>
        <div><dt>Regen bis</dt><dd>{day.rain ?? 0} %</dd></div>
        {day.rise && day.set ? <div><dt>Sonne</dt><dd>{day.rise} – {day.set}</dd></div> : null}
      </dl>
    </div>
    <ol className="weather-strip" key={day.day} tabIndex={0} aria-label={current ? 'Verlauf der nächsten 24 Stunden' : 'Verlauf am ' + weekday(day.day, 'long')}>
      {strip.map(item => <li key={item.at + item.icon} data-sun={item.temp === undefined || undefined}>
        <span>{item.label}</span><SkyIcon name={item.icon} size={28} /><span className="visually-hidden">{item.name}</span>
        {item.temp === undefined ? <small>{item.icon === 'rise' ? 'Aufgang' : 'Untergang'}</small> : <><strong>{item.temp}°</strong><small data-wet={(item.rain ?? 0) >= 30 || undefined}>{item.rain ?? 0} %<span className="visually-hidden"> Regen</span></small></>}
      </li>)}
    </ol>
    <div className="weather-days" role="group" aria-label="Tag wählen">
      {days.map(item => <button type="button" key={item.day} aria-pressed={item.day === day.day} aria-label={`${item.day === today ? 'Heute' : weekday(item.day, 'long')}, ${skyName(item.sky, false)}, ${item.min} bis ${item.max} Grad, Regen bis ${item.rain ?? 0} Prozent`} onClick={() => setChosen(item.day)}>
        <span>{item.day === today ? 'Heute' : weekday(item.day)}</span><SkyIcon name={item.sky} /><span className="weather-range">{item.max}° <small>{item.min}°</small></span></button>)}
    </div>
    <small className="weather-source">{forecast.place} · Stand {new Date(forecast.updated).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, Deutscher Wetterdienst</small>
  </section>
}
