// Gemeinsam für Server und Oberfläche: Ort und Weg eines Termins aus dem Pilot-Chat.
import { routeSteps, type Transit } from './day-plan-shared.ts'
import { travelModes, type TravelMode } from './planning-types.ts'

/** Gehört zum Vorschlag (task) oder zu einer Änderung (action) mit dieser Nummer. */
export type WayView = { of: 'task' | 'action', index: number, label: string, detail: string, mode: TravelMode, minutes: number | null, leave: string | null, start: string | null,
  route?: Transit, note?: string }
const clock = (iso: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
/** „Los um 18:52 · 43 Min. mit Bus und Bahn ab Zuhause“ */
export const wayHeadline = (way: WayView) => way.minutes === null ? way.note ?? travelModes[way.mode] :
  [way.leave ? 'Los um ' + clock(way.leave) : '', `${way.route ? '' : 'ca. '}${way.minutes} Min. ${way.mode === 'foot' ? 'zu Fuß' : 'mit ' + { car: 'dem Auto', transit: 'Bus und Bahn', bike: 'dem Fahrrad' }[way.mode]} ab Zuhause`].filter(Boolean).join(' · ')
export const waySteps = (way: WayView) => way.route ? routeSteps(way.route) : []
