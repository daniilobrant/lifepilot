/** Datum und Uhrzeit im Chat so, wie man sie sagt: „Fr., 2. Januar · 20:00–22:30 Uhr“. Eingabe ist Berliner Ortszeit. */
export function chatWhen(start: string, minutes?: number | null, weeks = 1): string {
  const day = new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).format(new Date(start.slice(0, 10) + 'T12:00:00Z'))
  const time = start.slice(11, 16)
  if (!time) return day
  const end = minutes ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + minutes : 0
  const until = end ? '–' + String(Math.floor(end / 60) % 24).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0') : ''
  return `${day} · ${time}${until} Uhr${weeks > 1 ? ` · jede Woche, ${weeks} Mal` : ''}`
}
