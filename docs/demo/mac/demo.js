// Ersetzt den lokalen Server der Mac-App durch aufgezeichnete Beispielantworten.
(() => {
  const V = window.VORFUEHRUNG, T = window.Vorfuehrung, { get, state, cal } = V, now = () => new Date().toISOString()
  const day = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)
  const mail = (id, subject, from, label, category, reason, preview, hours) => ({ id, subject, from, label, category, reasons: [reason], preview, important: true, reply: false, person: true, at: new Date(Date.now() - hours * 36e5).toISOString() })
  const feed = { account: 'max@mustermann.test', messages: [
    mail('m1', 'Abgabe der Hausarbeit Marketing', 'Prof. Dr. Erika Beispiel', 'university', 'university', 'Frist in dieser Woche', 'Bitte laden Sie die Hausarbeit bis zum genannten Termin hoch.', 2),
    mail('m2', 'Einladung zum Vorstellungsgespräch', 'Beispiel GmbH', 'careers', 'applications', 'Einladung mit Termin', 'Wir freuen uns, Sie persönlich kennenzulernen.', 5),
    mail('m3', 'Retoure eingegangen', 'Musterversand', 'returns', 'orders', 'Bestellung oder Retoure', 'Deine Rücksendung ist angekommen. Die Gutschrift folgt.', 9),
    mail('m4', 'Kundentermin nächste Woche', 'Lena Muster', 'work', 'work', 'Persönliche Nachricht mit Frage', 'Passt dir Dienstag um 10 Uhr für die Abstimmung?', 20),
    mail('m5', 'Training am Samstag', 'Sportverein Musterstadt', 'leisure', 'volleyball', 'Terminänderung', 'Das Training beginnt eine halbe Stunde später.', 28)] }
  const areas = { work: 'arbeit', university: 'uni', leisure: 'privat' }
  function changeTask(id, patch) {
    const task = state.tasks.find(t => t.id === id); if (!task) return null
    Object.assign(task, patch, { revision: task.revision + 1, updated_at: now(), completed_at: patch.status === 'done' ? now() : null })
    const row = get['/tasks-board'].find(b => b.taskId === id)
    if (row) Object.assign(row, { title: task.title, due_date: task.due_date, revision: task.revision, completed: task.status === 'done', completed_at: task.completed_at, area: areas[task.category] || row.area, priority: { high: 'high', normal: 'medium', low: 'low' }[task.priority] || row.priority })
    if (task.status === 'archived') { get['/tasks-board'] = get['/tasks-board'].filter(b => b.taskId !== id); state.tasks = state.tasks.filter(t => t !== task) }
    if (task.status !== 'open') cal.entries = cal.entries.filter(e => e.taskId !== id)
    else for (const e of cal.entries) if (e.taskId === id) Object.assign(e, { title: task.title, ...(e.kind === 'deadline' && task.due_date && { day: task.due_date }) })
    return task
  }
  function newTask(title, date, kind, category, detail = '') {
    const task = { id: T.uid(), run_id: null, title, detail, due_date: date || null, kind, priority: 'normal', status: 'open', related_id: null, revision: 1, updated_at: now(), category: category || 'leisure', completed_at: null, project_id: null, steps: [] }
    state.tasks.push(task); get['/tasks/' + task.id] = { task, history: [{ id: 1, actor: 'ui', event: 'Erstellt', at: now() }] }
    return task
  }
  const entry = (task, at, endsAt, date) => cal.entries.push({ id: task.id, taskId: task.id, title: task.title, priority: 'normal', category: task.category, day: date, kind: at ? 'slot' : 'deadline', at, endsAt })
  const ticked = new Map()
  // Projektschritte und Fristen abhaken: Projekt, Startseite und Aufgabenliste bleiben gleich.
  function project(b) {
    const own = get['/projects'].projects.find(p => p.id === b.project), step = own?.steps.find(s => s.id === b.step), done = step ? b.plan.completed : b.plan.deadlineCompleted
    if (!own || typeof done !== 'boolean') return null
    if (step) step.completed = done
    own.revision++
    for (const d of get['/projects'].deadlines) if (d.id === (b.step ?? own.id)) d.completed = done
    for (const row of get['/tasks-board']) if (row.projectId === own.id) { row.revision = own.revision; if ((row.stepId ?? null) === (b.step ?? null)) row.completed = done }
    return { id: own.id }
  }
  function board(b) {
    const row = get['/tasks-board'].find(x => x.source_ref === b.source); if (!row) return null
    if (b.patch.dismissed) { get['/tasks-board'] = get['/tasks-board'].filter(x => x !== row); return { ok: true } }
    Object.assign(row, b.patch, { revision: b.revision + 1 }); if (row.sourceRevision !== undefined) row.sourceRevision = b.revision + 1
    return { ok: true }
  }
  function reminders(b) {
    const list = get['/reminders'].items, item = list.find(r => r.id === b.id)
    if (b.action === 'done') {
      if (b.done === false) { const old = ticked.get(b.id); if (old) { list.push(old.item); cal.reminders.push(...old.days) } }
      else if (item) {
        ticked.set(b.id, { item, days: cal.reminders.filter(r => r.id === b.id && (item.repeat === 'none' || r.day <= item.due_date)) })
        cal.reminders = cal.reminders.filter(r => !ticked.get(b.id).days.includes(r)); item.revision++
        if (item.repeat === 'none') get['/reminders'].items = list.filter(r => r !== item)
        else item.due_date = item.repeat === 'monthly' ? day(item.due_date, 30) : day(item.due_date, item.repeat === 'weekly' ? 7 : 1)
      }
      get['/reminders'].items.sort((a, b) => a.due_date.localeCompare(b.due_date))
    }
    if (b.action === 'edit' && item && b.due_date < item.due_date && ticked.has(b.id)) { cal.reminders.push(...ticked.get(b.id).days); ticked.delete(b.id) }
    if (b.action === 'remove') { get['/reminders'].items = list.filter(r => r !== item); cal.reminders = cal.reminders.filter(r => r.id !== b.id) }
    if (b.action === 'edit' && item) { const { action, id, confirm, ...rest } = b; Object.assign(item, rest); for (const r of cal.reminders) if (r.id === id) Object.assign(r, { title: item.title, time: item.time }) }
    if (b.action === 'add') { const { action, confirm, ...rest } = b, made = { id: T.uid(), kind: 'errand', time: null, deadline: false, alert1: null, alert2: null, repeat: 'none', status: 'open', note: '', source: null, sent: '[]', revision: 1, created_at: now(), updated_at: now(), ...rest }; list.push(made); cal.reminders.push({ day: made.due_date, id: made.id, title: made.title, kind: made.kind, icon: '🔔', time: made.time, deadline: !!made.deadline, repeat: made.repeat }) }
    return get['/reminders']
  }
  function grocery(b) {
    const g = get['/grocery'], list = b.place === 'stock' ? 'stock' : 'shopping'
    if (b.action === 'check') g.shopping.find(x => x.id === b.item).checked = b.checked
    else if (b.action === 'remove') g[list] = g[list].filter(x => x.id !== b.item)
    else if (b.action === 'put') { const old = g[list].find(x => x.id === b.item); if (old) Object.assign(old, b.draft); else g[list].push({ category: 'other', quantity: '', note: '', expiry: null, checked: false, ...(list === 'stock' && { location: 'fridge', status: 'stocked' }), ...b.draft, id: T.uid() }) }
    else if (b.action === 'checkout') { for (const x of g.shopping.filter(x => b.items.includes(x.id))) g.stock.push({ ...x, location: 'pantry', status: 'stocked' }); g.shopping = g.shopping.filter(x => !b.items.includes(x.id)) }
    else return null
    return { ok: true }
  }
  function ask(b) {
    const hit = Object.entries(V.runs).find(([q]) => T.plain(q) === T.plain(b.input)), base = structuredClone(hit?.[1] ?? Object.values(V.runs)[0])
    const run = { ...base, id: T.uid(), input: b.input, state: 'accepted', created_at: now(), updated_at: now(), approvals: [] }
    if (!hit) Object.assign(run, { result: { tasks: [], questions: [] }, local: { title: 'Vorführung', lines: T.free, more: T.more } })
    state.runs.unshift(run); return run
  }
  function post(path, b) {
    const task = /^\/tasks\/([^/]+)\/edit$/.exec(path)
    if (task) return changeTask(task[1], b.patch)
    switch (path) {
      case '/session': return { ok: true }
      case '/inbox/feed': return feed
      case '/inbox/decision': get['/inbox'] = get['/inbox'].filter(x => x.id !== b.proposal); return { ok: true }
      case '/inbox/label': feed.messages.find(m => m.id === b.message).label = b.label; return { ok: true }
      case '/inbox/trash': feed.messages = feed.messages.filter(m => m.id !== b.message); return { ok: true }
      case '/news/refresh': return get['/news']
      case '/google/check': return get['/google/status']
      case '/reminders': return reminders(b)
      case '/projects': return project(b)
      case '/tasks-board': return board(b)
      case '/grocery/change': return grocery(b)
      case '/runs': return ask(b)
      case '/tasks': { const t = newTask(b.title, b.date, b.kind === 'appointment' ? 'appointment' : 'task', b.category, b.detail); if (b.date) entry(t, null, null, b.date); if (t.kind === 'task') get['/tasks-board'].push({ source_ref: 'task:' + t.id, source_type: 'manual', title: t.title, taskId: t.id, revision: 1, area: areas[t.category] || 'privat', kind: 'deadline', priority: 'medium', due_date: t.due_date, completed: false, completed_at: null, notes: '', sourceRevision: 0 }); return t }
      case '/appointments': { const t = newTask(b.title, b.date, 'appointment', b.category, b.note), iso = time => new Date(b.date + 'T' + time + ':00').toISOString(); entry(t, b.allDay ? null : iso(b.start), b.allDay ? null : iso(b.end), b.date); return { ...t, ok: true } }
    }
    if (/^\/runs\/[^/]+\/followup$/.test(path)) return ask(b)
    return null
  }
  const real = window.fetch.bind(window)
  window.fetch = async (input, options = {}) => {
    const url = new URL(String(input.url || input), location.href)
    if (!url.pathname.startsWith('/api')) return real(input, options)
    const path = url.pathname.slice(4), full = path + url.search
    await T.wait(60)
    if ((options.method || 'GET') === 'GET') {
      if (path === '/state') return T.json(state)
      if (path === '/calendar-grid') {
        const start = url.searchParams.get('start'), end = day(start, Number(url.searchParams.get('days')) - 1), within = d => d >= start && d <= end
        return T.json({ start, end, entries: cal.entries.filter(e => within(e.day)), holidays: cal.holidays.filter(h => within(h.date)), reminders: cal.reminders.filter(r => within(r.day)), external: [], calendarIncomplete: false })
      }
      const single = /^\/tasks\/([^/]+)$/.exec(path), task = single && state.tasks.find(t => t.id === single[1])
      const hit = task ? { history: [], ...get[path], task } : get[full] ?? get[path]
      if (hit !== undefined) return T.json(hit)
      T.missing.push(full); return T.json({ error: T.note }, 404)
    }
    let body = {}; try { body = JSON.parse(options.body) } catch { /* Datei */ }
    const answer = post(path, body)
    if (answer) return T.json(answer)
    T.missing.push('POST ' + path); return T.json({ error: T.note }, 423)
  }
  // Bilder liegen als Dateien neben der Seite.
  const file = src => { const u = String(src); if (!u.startsWith('/api/')) return src; const p = new URL(u, location.href); p.searchParams.delete('v'); p.searchParams.delete('original'); const hit = V.images[p.pathname.slice(4) + p.search]; if (!hit) T.missing.push('Bild ' + u); return hit || 'data:,' }
  const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), set = Element.prototype.setAttribute
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...own, set(v) { own.set.call(this, file(v)) } })
  Element.prototype.setAttribute = function (name, value) { return set.call(this, name, this instanceof HTMLImageElement && name === 'src' ? file(value) : value) }
})()
