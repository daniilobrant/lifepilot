// LifePilot · Heute – Widget für die kostenlose App „Scriptable“.
// Holt nur die Daten von heute von deinem Mac (über Tailscale), zeigt sie im LifePilot-Design und merkt sich den letzten Stand.
// Die Widget-Adresse mit Schlüssel steht NICHT in diesem Skript, sondern im iPhone-Schlüsselbund (Keychain).
// Einrichten: Widget-Adresse in der LifePilot-App kopieren (Einstellungen → Widget), dann dieses Skript einmal in Scriptable starten.

const KEY = "lifepilot-widget-url"
const fm = FileManager.local()
const cacheFile = fm.joinPath(fm.libraryDirectory(), "lifepilot-widget.json")

// ——— Farben wie in der LifePilot-App (hell/dunkel folgt dem iPhone) ———
const c = (light, dark) => Color.dynamic(new Color(light), new Color(dark))
const C = {
  bg: c("#f5f3ee", "#161719"), card: c("#fcfbf8", "#1F2022"), line: c("#e4e0d8", "#393B3E"),
  ink: c("#1e2421", "#EFF0F2"), muted: c("#656e68", "#B0B3B6"), mint: c("#2f5d46", "#5EBB80"),
  soft: c("#d7e9da", "#173C27"), softInk: c("#244934", "#9DE8B7"), red: c("#ca3c56", "#FF8F80"),
  work: c("#ca3c56", "#FF8F80"), uni: c("#b98512", "#E8C25A"), free: c("#30935a", "#5EBB80"),
}
const serif = size => new Font("Georgia-Bold", size)
const sans = (size, weight = "regular") => weight === "bold" ? Font.semiboldSystemFont(size) : weight === "medium" ? Font.mediumSystemFont(size) : Font.systemFont(size)
const mono = size => Font.semiboldMonospacedSystemFont(size)
const categoryColor = cat => cat === "work" ? C.work : cat === "uni" ? C.uni : cat === "leisure" || cat === "free" ? C.free : C.mint

// ——— Adresse einrichten (nur beim Start in der App) ———
async function address() {
  if (Keychain.contains(KEY)) return Keychain.get(KEY)
  if (config.runsInWidget) return null
  const copied = (Pasteboard.paste() || "").trim()
  if (/^https:\/\/[^\s/]+\/widget\?t=[A-Za-z0-9_-]{20,}$/.test(copied)) {
    Keychain.set(KEY, copied)
    Pasteboard.copy("")
    const ok = new Alert(); ok.title = "LifePilot-Widget eingerichtet"; ok.message = "Die Adresse liegt jetzt sicher im Schlüsselbund. Füge das Widget auf dem Home-Bildschirm hinzu und wähle dieses Skript."; ok.addAction("OK"); await ok.present()
    return copied
  }
  const ask = new Alert(); ask.title = "Widget-Adresse fehlt"
  ask.message = "Öffne LifePilot → Einstellungen → Widget, tippe „Widget-Adresse kopieren“ und starte dieses Skript dann noch einmal."
  ask.addAction("OK"); await ask.present()
  return null
}
// Zurücksetzen (etwa nach neuem Koppeln): Skript in der App starten und „Adresse löschen“ wählen.
async function maybeReset() {
  if (config.runsInWidget || !Keychain.contains(KEY)) return
  const menu = new Alert(); menu.title = "LifePilot-Widget"; menu.addAction("Vorschau anzeigen"); menu.addDestructiveAction("Adresse löschen"); menu.addCancelAction("Abbrechen")
  const choice = await menu.present()
  if (choice === 1) { Keychain.remove(KEY); if (fm.fileExists(cacheFile)) fm.remove(cacheFile) }
  return choice
}

async function load(url) {
  if (url) {
    try {
      const req = new Request(url); req.timeoutInterval = 12
      const data = await req.loadJSON()
      if (req.response && req.response.statusCode === 200 && data && data.v === 1) { fm.writeString(cacheFile, JSON.stringify(data)); return { data, offline: false } }
      if (req.response && req.response.statusCode === 403) return { data: null, offline: false, denied: true }
    } catch (e) { /* Mac nicht erreichbar: letzter Stand */ }
  }
  return fm.fileExists(cacheFile) ? { data: JSON.parse(fm.readString(cacheFile)), offline: true } : { data: null, offline: true }
}

// ——— Bausteine ———
const days = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."], months = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."]
const dateLabel = iso => { const d = new Date(iso + "T12:00:00"); return `${days[d.getDay()]} ${d.getDate()}. ${months[d.getMonth()]}` }
const shortDay = (iso, today) => iso === today ? "heute" : iso < today ? "überfällig" : "morgen"
function text(stack, value, font, color, lines = 1) { const t = stack.addText(value); t.font = font; t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = 0.8; return t }
function header(w, d, offline, compact) {
  const row = w.addStack(); row.centerAlignContent()
  text(row, "Heute", serif(compact ? 15 : 17), C.ink)
  row.addSpacer(6)
  text(row, d ? dateLabel(d.day) : "", sans(compact ? 11 : 12, "medium"), C.muted)
  row.addSpacer()
  if (d && d.weather) text(row, `${d.weather.now !== null ? d.weather.now + "° · " : ""}${d.weather.max}°/${d.weather.min}°${d.weather.rain ? " · " + d.weather.rain + "%" : ""}`, sans(11, "medium"), C.muted)
  if (offline && d) { row.addSpacer(6); text(row, "Stand " + d.updated, sans(10), C.red) }
}
function pill(w, value) {
  const p = w.addStack(); p.backgroundColor = C.soft; p.cornerRadius = 9; p.setPadding(4, 8, 4, 8)
  text(p, value, sans(11, "bold"), C.softInk)
}
function event(w, e, size) {
  const row = w.addStack(); row.centerAlignContent(); row.spacing = 7
  const bar = row.addStack(); bar.size = new Size(3, size === "small" ? 26 : 22); bar.cornerRadius = 1.5; bar.backgroundColor = categoryColor(e.category)
  const col = row.addStack(); col.layoutVertically()
  text(col, e.now ? "jetzt · bis " + e.end : e.start + (e.end && size !== "small" ? "–" + e.end : ""), mono(10), e.now ? C.mint : C.muted)
  text(col, e.title, sans(size === "large" ? 13 : 12, "medium"), C.ink)
}
function deadline(w, f, today) {
  const row = w.addStack(); row.centerAlignContent(); row.spacing = 6
  const dot = row.addStack(); dot.size = new Size(6, 6); dot.cornerRadius = 3; dot.backgroundColor = f.overdue || f.today ? C.red : C.uni
  text(row, f.title, sans(12, "medium"), C.ink); row.addSpacer()
  text(row, shortDay(f.day, today), sans(10, "bold"), f.overdue ? C.red : C.muted)
}
function section(w, title) { text(w, title.toUpperCase(), sans(9, "bold"), C.muted) }

async function build(family) {
  const w = new ListWidget(); w.backgroundColor = C.bg
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000)
  const url = await address()
  // Antippen öffnet LifePilot auf deinem Mac-Server (dieselbe Adresse ohne Schlüssel).
  if (url) w.url = url.replace(/\/widget\?.*$/, "/")
  const { data: d, offline, denied } = await load(url)
  const pad = family === "small" ? 12 : 14; w.setPadding(pad, pad + 2, pad, pad + 2)
  header(w, d, offline, family === "small")
  w.addSpacer(family === "small" ? 6 : 8)
  if (!d) {
    text(w, denied ? "Am Mac ist das Widget ausgeschaltet oder neu gekoppelt." : url ? "Mac gerade nicht erreichbar." : "Skript einmal in Scriptable starten, um es einzurichten.", sans(12), C.muted, 3)
    return w
  }
  const events = d.events || [], deadlines = d.deadlines || []
  const limits = family === "small" ? { e: 2, f: 1 } : family === "large" ? { e: 6, f: 5 } : { e: 3, f: 2 }
  // Nächster Weg (Los um …) oder, wenn heute nichts mehr ansteht, Aufstehzeit morgen.
  if (d.leave) { pill(w, `Los um ${d.leave.at}${d.leave.to ? " · " + d.leave.to : ""}`); w.addSpacer(6) }
  else if (!events.length && d.tomorrow && d.tomorrow.wake && family !== "small") { pill(w, `Morgen aufstehen um ${d.tomorrow.wake}`); w.addSpacer(6) }
  if (family !== "small" && (d.allDay || []).length) { text(w, "Ganztägig: " + d.allDay.join(" · "), sans(11, "medium"), C.mint); w.addSpacer(4) }

  if (family === "medium") {
    // Zwei Spalten: links Termine, rechts Fristen.
    const cols = w.addStack(); cols.topAlignContent(); cols.spacing = 12
    const left = cols.addStack(); left.layoutVertically(); left.spacing = 5; left.size = new Size(150, 0)
    if (events.length) events.slice(0, limits.e).forEach(e => event(left, e, family))
    else text(left, "Keine Termine mehr", sans(12), C.muted)
    if (events.length > limits.e) text(left, `+${events.length - limits.e} weitere`, sans(10), C.muted)
    const right = cols.addStack(); right.layoutVertically(); right.spacing = 5
    section(right, "Fristen")
    if (deadlines.length) deadlines.slice(0, limits.f).forEach(f => deadline(right, f, d.day))
    else text(right, "Nichts fällig", sans(12), C.muted)
    const rest = deadlines.length - limits.f + (d.more ? d.more.deadlines : 0)
    if (rest > 0) text(right, `+${rest} weitere`, sans(10), C.muted)
  } else {
    const list = w.addStack(); list.layoutVertically(); list.spacing = family === "large" ? 7 : 5
    if (events.length) events.slice(0, limits.e).forEach(e => event(list, e, family))
    else text(list, "Keine Termine mehr heute", sans(12), C.muted)
    if (family === "large") {
      w.addSpacer(10)
      const f = w.addStack(); f.layoutVertically(); f.spacing = 6
      section(f, "Fristen")
      if (deadlines.length) deadlines.slice(0, limits.f).forEach(x => deadline(f, x, d.day))
      else text(f, "Nichts fällig heute und morgen", sans(12), C.muted)
      if (d.tomorrow && d.tomorrow.count) {
        w.addSpacer(10); section(w, "Morgen"); w.addSpacer(3)
        text(w, `${d.tomorrow.count} ${d.tomorrow.count === 1 ? "Termin" : "Termine"}${d.tomorrow.first ? " · ab " + d.tomorrow.first.start + " " + d.tomorrow.first.title : ""}${d.tomorrow.wake ? " · aufstehen " + d.tomorrow.wake : ""}`, sans(11), C.muted, 2)
      }
    } else if (deadlines.length) {
      w.addSpacer(5)
      const due = deadlines.filter(x => x.overdue || x.today).length
      text(w, due ? `${due} ${due === 1 ? "Frist" : "Fristen"} heute fällig` : `${deadlines.length} Frist${deadlines.length === 1 ? "" : "en"} bis morgen`, sans(10, "bold"), due ? C.red : C.muted)
    }
  }
  w.addSpacer()
  return w
}

let stop = false
if (!config.runsInWidget) { const choice = await maybeReset(); stop = choice === 1 || choice === -1 }
if (!stop) {
  const family = config.widgetFamily || "medium"
  const widget = await build(family)
  if (config.runsInWidget) Script.setWidget(widget)
  else if (family === "small") await widget.presentSmall()
  else if (family === "large") await widget.presentLarge()
  else await widget.presentMedium()
}
Script.complete()
