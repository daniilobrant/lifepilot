import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { fetchOutfitWeather, outfitLocation } from '../connectors/outfit-weather.ts'
import { mentionedDates } from './message-analysis.ts'
import { Problem } from './settings.ts'
import { dateInBerlin, isDate, shiftDay } from './values.ts'

const weatherQuestion = /\b(?:(?:dünne|dicke|warme|leichte)\s+jacke|jacke\s+(?:nötig|mitnehmen)|wetter(?:vorhersage|bericht)?|temperatur|regnet|regnen|regen|schneit|schneien|regenschirm|schirm|regenjacke|regenwahrscheinlichkeit|wie\s+(?:warm|kalt)\s+(?:wird|ist)(?=.*\b(?:es|heute|morgen|draußen)))\b/iu
const separateAction = /\b(?:outfit|anziehen|reise\s+planen|packliste|erinner(?:e|ung)|aufgabe|trag\s+ein|termin\s+erstellen|buche)\b/iu

/** Nur die Stadt aus einer Adresse; Straße und Hausnummer gehen nicht an den Wetterdienst. */
export const cityOf = (address: string) => /(?:^|[\s,])\d{5}\s+([\p{L}][\p{L} .-]+)/u.exec(address)?.[1]?.trim() ??
  // Ohne Postleitzahl nur der letzte Teil nach einem Komma, und nur ohne Ziffern.
  (address.includes(',') ? address.split(',').map(part => part.trim()).filter(part => part && !/^deutschland$/iu.test(part)).slice(1).at(-1)?.match(/^[\p{L}][\p{L} .-]+$/u)?.[0] : undefined) ?? ''

export async function weatherFromChat(
  input: string, profileLocation: string, today: string,
  forecast = fetchOutfitWeather, home = '',
): Promise<Result | null> {
  const request = input.trim()
  if (!weatherQuestion.test(request) || separateAction.test(request)) return null

  const result = {tasks:[], questions:[]}, umbrella = /\b(?:regenschirm|schirm|regenjacke|regnet|regnen|regen)\b/iu.test(request)
  const dates = Object.entries(mentionedDates(request, today))
  const days = [...new Set(dates.map(([, day]) => day))]
  // „Regnet es am Wochenende?“ bekommt beide Tage; in Nebensätzen mit anderem Ort bleibt die Rückfrage.
  if (/^(?!.*\b(?:in|für|bei)\b)/iu.test(request) && /\bwochenende\b/iu.test(request)) {
    const weekday = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7, name = (at: string) => new Intl.DateTimeFormat('de-DE', { weekday: 'long', timeZone: 'UTC' }).format(new Date(at + 'T12:00:00Z'))
    const both = weekday === 6 ? [today] : [shiftDay(today, 5 - weekday), shiftDay(today, 6 - weekday)], parts: string[] = []
    for (const at of both) { const one = await weatherFromChat(`Wetter am ${at.split('-').reverse().join('.')}`, profileLocation, today, forecast, home); if (!one?.summary) return one; parts.push(name(at) + ': ' + one.summary.replace(/ Quelle: Open-Meteo\.$/u, '')) }
    return { ...result, summary: parts.join('\n') + '\nQuelle: Open-Meteo.' }
  }
  if (days.length > 1 || /\b(?:wochenende|nächste\s+woche)\b/iu.test(request))
    return {...result, questions:['Für welchen einzelnen Tag möchtest du das Wetter wissen?'],choices:/wochenende/iu.test(request)?['Wetter am Samstag','Wetter am Sonntag']:['Wetter heute','Wetter morgen','Wetter übermorgen']}
  const day = days[0] ?? today
  if (!isDate(day) || day < dateInBerlin() || day > shiftDay(dateInBerlin(), 15))
    return {...result, questions:['Für welchen Tag von heute bis 15 Tage im Voraus möchtest du das Wetter wissen?']}

  const explicit = /\b(?:in|für|bei)\s+(.+?)\s*[?!.]*$/iu.exec(request.replace(/\b(?:einen?|den|meinen?)\s+(?:regenschirm|schirm|regenjacke)\b/giu, ''))?.[1]?.trim()
  let place = explicit ?? ''
  for (const [label] of dates) {
    if (place.toLocaleLowerCase('de-DE') === label) place = ''
    else if (place.toLocaleLowerCase('de-DE').endsWith(' ' + label)) place = place.slice(0, -label.length).trim()
  }
  if (/^(?:mich|uns|mir|hier|zuhause|(?:meine[rmn]?|dem)\s+(?:aktuellen\s+)?standort)$/iu.test(place)) place = ''
  place ||= outfitLocation(profileLocation) ? profileLocation : home
  if (!outfitLocation(place))
    return {...result, questions:['Für welchen Ort möchtest du das Wetter wissen? Frag zum Beispiel „Wie wird das Wetter in Stuttgart?“ oder hinterlege deinen Ort im persönlichen Profil.']}

  try {
    const weather = await forecast(place, day)
    const date = day.split('-').reverse().join('.')
    const degrees = (value: number) => value.toLocaleString('de-DE', {maximumFractionDigits:1}) + ' °C'
    const details = [
      weather.current === undefined ? '' : 'aktuell ' + degrees(weather.current),
      'Tiefstwert ' + degrees(weather.min) + ', Höchstwert ' + degrees(weather.max),
      weather.rain === undefined ? '' : 'bis zu ' + weather.rain + ' % Niederschlagswahrscheinlichkeit',
      weather.wind === undefined ? '' : 'Wind bis ' + Math.round(weather.wind) + ' km/h',
    ].filter(Boolean)
    const coat = !/\bjacke\b/iu.test(request) || umbrella ? '' : (weather.max < 11 ? 'Nimm lieber eine warme Jacke. ' : weather.max < 17 ? 'Eine leichte Jacke reicht, am besten mit Pullover darunter. ' : 'Eine dünne Jacke reicht. ') + ((weather.rain ?? 0) >= 50 ? 'Es regnet wahrscheinlich, sie sollte wasserdicht sein. ' : '')
    const advice = !umbrella || weather.rain === undefined ? coat : weather.rain >= 50 ? 'Ja, nimm einen Schirm mit. ' : weather.rain >= 25 ? 'Ein kleiner Schirm schadet nicht. ' : 'Nein, es bleibt voraussichtlich trocken. '
    return {...result, summary: advice + `${weather.place.replace(/, Deutschland$/u, '')} am ${date} · ${details.join(' · ')}. Quelle: Open-Meteo.`}
  } catch (error) {
    return {...result, questions:[error instanceof Problem ? error.message : 'Die Wetterdaten sind gerade nicht erreichbar.']}
  }
}
