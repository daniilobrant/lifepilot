// Gemeinsame Grundlage der klickbaren Vorführung. Alles bleibt im Speicher dieser Seite: kein Server, keine KI, keine Übertragung.
(() => {
  // Die Beispieldaten gehören zu einem festen Tag, deshalb beginnt die Uhr der Vorführung dort.
  const Real = Date, shift = window.VORFUEHRUNG.at - Real.now()
  class Shifted extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift) } static now() { return Real.now() + shift } }
  window.Date = Shifted
  const memory = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size } } }
  for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { value: memory(), configurable: true })
  try { navigator.serviceWorker.register = () => Promise.reject(new Error('Vorführung')) } catch { /* nicht vorhanden */ }
  const design = new URLSearchParams(location.search).get('design')
  if (design) for (const key of ['theme', 'lifepilot-theme']) localStorage.setItem(key, design)
  const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })
  const missing = window.__fehlt = []
  window.Vorfuehrung = {
    json, missing, uid: () => crypto.randomUUID(), wait: ms => new Promise(ok => setTimeout(ok, ms)),
    plain: t => String(t).toLocaleLowerCase('de-DE').replace(/[?!.\s]+/gu, ' ').trim(),
    note: 'Das geht nur in der installierten App. Die Vorführung zeigt Beispieldaten.',
    free: ['Freie Nachrichten versteht Pilot in der installierten App.', 'Hier antwortet er auf die Fragen zum Antippen.'],
    more: ['Was steht heute an?', 'Welche Fristen kommen?', 'Was bleibt mir übrig?', 'Wann ist meine nächste Reise?'],
  }
})()
