// Gemeinsam für Server und Oberfläche: ohne Abhängigkeiten zu Datenbank oder Node.
/** later: man wäre wegen eines früheren Termins schon dort; gilt nur, falls man doch noch zu Hause ist. */
export type TransitLeg = { mode: 'walk' | 'bus' | 'tram' | 'subway' | 'train' | 'ferry' | 'other', line: string, from: string, to: string, start: string, end: string }
/** Verbindung mit Bus und Bahn: Losgehen, Ankunft und die einzelnen Abschnitte samt Fußwegen. */
export type Transit = { leave: string, arrive: string, legs: TransitLeg[] }
export type Departure = { title: string, start: string, leave: string, to: string, minutes: number, later?: boolean, category?: 'university' | 'work' | 'leisure', route?: Transit }
export type DayPlan = { day: string, first: { title: string, start: string } | null, departures: Departure[], leave: string | null, wake: string | null }

/**
 * Was jetzt noch ansteht: alle kommenden Wege, die nicht auf einem früheren Weg aufbauen. Ist der frühere Weg schon vorbei
 * (vielleicht bist du gar nicht hingegangen), zählt der nächste Termin am selben Ort als eigener Weg.
 */
export function upcoming(plan: DayPlan, now = new Date(), grace = 15) {
  const from = now.valueOf() - grace * 60_000
  return plan.departures.filter((item, index) => Date.parse(item.leave) > from && (!item.later ||
    !plan.departures.slice(0, index).some(prev => Date.parse(prev.leave) > from)))
}

const time = (iso: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
const kinds: Record<TransitLeg['mode'], string> = { walk: '', bus: 'Bus', tram: 'Tram', subway: 'U-Bahn', train: '', ferry: 'Fähre', other: '' }

/** Die Verbindung in kurzen Schritten: „6 Min. zu Fuß zu Hauptbahnhof“, „08:33 RE 5 ab Hauptbahnhof bis Messe“. */
export function routeSteps(route: Transit): string[] {
  return route.legs.flatMap((leg, index) => {
    const minutes = Math.round((Date.parse(leg.end) - Date.parse(leg.start)) / 60_000)
    if (leg.mode === 'walk') {
      if (minutes < 1) return []
      if (leg.from && leg.from === leg.to) return [`${minutes} Min. Umstieg in ${leg.to}`]
      return [`${minutes} Min. zu Fuß ${index === route.legs.length - 1 || !leg.to ? 'zum Ziel' : 'zu ' + leg.to}`]
    }
    const name = [kinds[leg.mode], leg.line].filter(Boolean).join(' ') || 'Bahn'
    return [`${time(leg.start)} ${name}${leg.from ? ' ab ' + leg.from : ''}${leg.to ? ' bis ' + leg.to : ''}`]
  }).concat(`an ${time(route.arrive)}`)
}
