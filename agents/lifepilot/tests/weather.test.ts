import { fileURLToPath } from 'node:url'
import { phoneScript } from '../../../hub/runtime/mobile.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readForecast, weekForecast } from '../../../hub/connectors/outfit-weather.ts'
import { daySky, skyIcons, skyNames, skyOf, weatherStrip } from '../../../hub/runtime/weather-shared.ts'

const pad = (n: number) => String(n).padStart(2, '0'), days = ['2026-12-28', '2026-12-29']
const raw = () => { const time = days.flatMap(day => Array.from({ length: 24 }, (_, h) => `${day}T${pad(h)}:00`)); return {
  current: { temperature_2m: 9.6, apparent_temperature: 6.2, weather_code: 3, is_day: 1 },
  hourly: { time, temperature_2m: time.map((_, n) => n / 2), precipitation_probability: time.map(() => 40), weather_code: time.map((_, n): number => n % 24 === 21 ? 65 : 1), is_day: time.map((_, n) => n % 24 > 8 && n % 24 < 17 ? 1 : 0) },
  daily: { time: days, weather_code: [65, 65], temperature_2m_min: [3.4, 4], temperature_2m_max: [9.5, 10], precipitation_probability_max: [40, null], sunrise: days.map(d => d + 'T08:17'), sunset: days.map(d => d + 'T16:42') } } }

test('Forecast answers are checked and shown as symbols', () => {
  const forecast = readForecast(raw(), 'Beispielstadt')
  assert.equal(forecast.hours.length, 48); assert.deepEqual(forecast.now, { temp: 10, feels: 6, sky: 'cloudy', night: false })
  assert.deepEqual(forecast.days[0], { day: '2026-12-28', min: 3, max: 10, rain: 40, sky: 'clear', rise: '08:17', set: '16:42' }, 'Eine nasse Stunde am Abend prägt nicht den Tag')
  assert.equal(forecast.zone, 'Europe/Berlin'); assert.equal(readForecast({ ...raw(), timezone: 'Europe/Lisbon' }, 'X').zone, 'Europe/Lisbon'); assert.equal(readForecast({ ...raw(), timezone: '<b>' }, 'X').zone, 'Europe/Berlin')
  const broken = raw(); broken.hourly.temperature_2m[0] = 999 as number; broken.hourly.weather_code[1] = 12
  assert.equal(readForecast(broken, 'X').hours.length, 46); assert.throws(() => readForecast({}, 'X'))
  assert.deepEqual([0, 2, 3, 45, 53, 63, 75, 95, 12].map(skyOf), ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'snow', 'thunder', null])
  const wet = forecast.hours.map(hour => ({ ...hour, sky: hour.at.slice(11, 13) >= '10' && hour.at.slice(11, 13) < '13' ? 'snow' as const : hour.sky })); assert.equal(daySky(wet, days[0]!), 'snow')
})
test('The timeline starts now and places sunrise and sunset', () => {
  const forecast = readForecast(raw(), 'Beispielstadt'), now = weatherStrip(forecast, days[0]!, '2026-12-28T13:57')
  assert.equal(now[0]!.label, 'Jetzt'); assert.equal(now.filter(item => item.temp !== undefined).length, 24)
  assert.deepEqual(now.slice(3, 6).map(item => item.label), ['16 Uhr', '16:42', '17 Uhr']); assert.equal(now[4]!.icon, 'set'); assert.equal(now[5]!.icon, 'clear-night')
  assert.ok(!weatherStrip(forecast, days[0]!, '2026-12-28T16:50').some(item => item.at === '2026-12-28T16:42'), 'Vergangenes fehlt')
  const next = weatherStrip(forecast, days[1]!, '2026-12-28T13:57'); assert.equal(next[0]!.label, '00 Uhr'); assert.equal(next.length, 26)
  assert.deepEqual(weatherStrip(forecast, '2027-01-09', '2027-01-09T10:00'), [])
})
test('Weather is fetched at most every half hour and survives an outage', async () => {
  let calls = 0; const start = Date.now(), load = async () => { calls++; return readForecast(raw(), 'Beispielstadt', new Date(start)) }, down = async () => { calls++; throw Error() }
  assert.equal(await weekForecast('<b>', start, load), null); assert.equal(calls, 0)
  const first = await weekForecast('Beispielstadt', start, load); await weekForecast('Beispielstadt', start + 60_000, load); assert.equal(calls, 1)
  assert.equal(await weekForecast('Beispielstadt', start + 1_900_000, down), first); assert.equal(calls, 2)
  await weekForecast('Beispielstadt', start + 1_930_000, down); assert.equal(calls, 2); await weekForecast('Beispielstadt', start + 1_970_000, load); assert.equal(calls, 3)
})
test('Mac and iPhone draw the same symbols', () => {
  const app = phoneScript(fileURLToPath(new URL('../../../mobile/app', import.meta.url))).toString('utf8')
  assert.deepEqual(JSON.parse(/^const skyIcons=(.+)$/mu.exec(app)![1]!), skyIcons); assert.deepEqual(JSON.parse(/^const skyNames=(.+)$/mu.exec(app)![1]!), skyNames)
})
