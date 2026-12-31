// Ersetzt den Mac hinter der iPhone-App durch einen Beispielstand. Der Schlüssel entsteht bei jedem Öffnen neu und gilt nur für diese Seite.
(() => {
  const V = window.VORFUEHRUNG, T = window.Vorfuehrung, raw = crypto.getRandomValues(new Uint8Array(32)), seen = new Map()
  indexedDB.deleteDatabase('lifepilot-mobile')
  history.replaceState(null, '', location.pathname + '#k=' + btoa(String.fromCharCode(...raw)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''))
  const seal = async value => { const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value)))), out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12); return out }
  const file = async (value, options) => options.headers?.['if-none-match'] ? new Response(null, { status: 304 }) : new Response(await seal(value), { headers: { etag: '"1"' } })
  function chat(b) {
    if (b.op === 'view') return { runs: b.runs.map(id => seen.get(id)).filter(Boolean) }
    if (b.op !== 'send') return null
    const hit = Object.entries(V.chat).find(([q]) => T.plain(q) === T.plain(b.text)), run = structuredClone(hit?.[1] ?? Object.values(V.chat)[0])
    Object.assign(run, { id: T.uid(), at: new Date().toISOString() })
    if (!hit) Object.assign(run, { messages: [{ who: 'du', lines: [b.text] }], card: { title: 'Vorführung', lines: T.free }, more: T.more, open: null })
    seen.set(run.id, run); return { run }
  }
  const real = window.fetch.bind(window)
  window.fetch = async (input, options = {}) => {
    const path = new URL(String(input.url || input), location.href).pathname
    await T.wait(80)
    if (path === '/data.bin') return file(V.data, options)
    if (path === '/pictures.bin') return file({ pictures: V.pics }, options)
    if (path === '/sw.js') return new Response('')
    // „Beschäftigt“: Änderungen bleiben sichtbar auf dem iPhone, so wie unterwegs ohne Mac.
    if (path === '/sync') return T.json({}, 409)
    if (path === '/chat') { const answer = chat(JSON.parse(options.body)); if (answer) return T.json(answer) }
    if (/\.(js|css|svg|png)$/.test(path)) return real(input, options)
    T.missing.push(path); return new Response(T.note, { status: 423 })
  }
})()
