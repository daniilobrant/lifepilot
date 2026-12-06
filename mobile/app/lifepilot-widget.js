// LifePilot-Widget v5 · „Heute“ für die kostenlose App „Scriptable“.
// Holt nur die Daten von heute von deinem Mac (über Tailscale), zeigt sie im LifePilot-Design und merkt sich den letzten Stand.
// Die Widget-Adresse mit Schlüssel steht NICHT in diesem Skript, sondern im iPhone-Schlüsselbund (Keychain).
// Neue Fassungen dieses Skripts holt es sich selbst von deinem Mac (gleiche Adresse, ohne Schlüssel); du musst es nur einmal einfügen.
// Einrichten: Widget-Adresse in der LifePilot-App kopieren (Einstellungen → Widget), dann dieses Skript einmal in Scriptable starten.

const VERSION = 5
const KEY = "lifepilot-widget-url"
const fm = FileManager.local()
const cacheFile = fm.joinPath(fm.libraryDirectory(), "lifepilot-widget.json")
const updateFile = fm.joinPath(fm.libraryDirectory(), "lifepilot-widget-update.txt")

// ——— Farben wie in der LifePilot-App (hell/dunkel folgt dem iPhone) ———
const c = (light, dark) => Color.dynamic(new Color(light), new Color(dark))
const C = {
  bg: c("#f5f3ee", "#161719"), card: c("#fcfbf8", "#1F2022"), line: c("#e4e0d8", "#393B3E"),
  ink: c("#1e2421", "#EFF0F2"), muted: c("#656e68", "#B0B3B6"), mint: c("#2f5d46", "#5EBB80"),
  soft: c("#d7e9da", "#173C27"), softInk: c("#244934", "#9DE8B7"), red: c("#ca3c56", "#FF8F80"),
  work: c("#ca3c56", "#FF8F80"), uni: c("#b98512", "#E8C25A"), free: c("#30935a", "#5EBB80"), holiday: c("#7b6243", "#C9A66B"), rem: c("#6a4bc4", "#B9A4FF"),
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
    const ok = new Alert(); ok.title = "LifePilot-Widget eingerichtet"; ok.message = "Die Adresse liegt jetzt sicher im Schlüsselbund. Füge das Widget auf dem Home-Bildschirm oder in der Heute-Ansicht hinzu und wähle dieses Skript."; ok.addAction("OK"); await ok.present()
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

// Neue Fassung vom eigenen Mac holen (höchstens alle sechs Stunden). Übernommen wird nur ein LifePilot-Widget mit höherer Nummer.
async function selfUpdate(url) {
  try {
    if (!url || typeof module === "undefined" || !module.filename) return
    const last = fm.fileExists(updateFile) ? Number(fm.readString(updateFile)) : 0
    if (Date.now() - last < 6 * 3600 * 1000) return
    fm.writeString(updateFile, String(Date.now()))
    const req = new Request(url.replace(/\/widget\?.*$/, "/lifepilot-widget.js")); req.timeoutInterval = 8
    const code = await req.loadString()
    const next = Number((/^\/\/ LifePilot-Widget v(\d+)/.exec(code) || [])[1])
    if (req.response && req.response.statusCode === 200 && next > VERSION && code.includes("Keychain") && !/widget\?t=[A-Za-z0-9_-]{20,}/.test(code)) {
      const files = module.filename.includes("/Mobile Documents/") ? FileManager.iCloud() : FileManager.local()
      files.writeString(module.filename, code)
    }
  } catch (e) { /* bleibt bei der jetzigen Fassung */ }
}

// ——— Bausteine ———
const weekdays = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"], short = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."]
const months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
const longDate = iso => { const d = new Date(iso + "T12:00:00"); return `${weekdays[d.getDay()]}, ${d.getDate()}. ${months[d.getMonth()]}` }
const greeting = (hour, name) => (hour < 5 ? "Gute Nacht" : hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend") + (name ? ", " + name : "")
const dayLabel = (iso, today) => iso === today ? "heute" : iso < today ? "überfällig" : "morgen"
function text(stack, value, font, color, lines = 1) { const t = stack.addText(value); t.font = font; t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = 0.85; return t }
function symbol(stack, name, size, color) { try { const s = SFSymbol.named(name); const img = stack.addImage(s.image); img.imageSize = new Size(size, size); img.tintColor = color } catch (e) { /* ohne Symbol */ } }
const weatherSymbol = (w, hour) => !w ? "cloud" : w.snow ? "snowflake" : (w.rain || 0) >= 50 ? "cloud.rain" : (w.rain || 0) >= 25 ? "cloud.drizzle" : hour >= 17 || hour < 7 ? "moon.stars" : "cloud.sun"

function sectionHead(w, title, count) {
  const row = w.addStack(); row.centerAlignContent()
  text(row, title.toUpperCase(), sans(9.5, "bold"), C.muted)
  if (count) { row.addSpacer(5); text(row, String(count), sans(9.5, "bold"), C.mint) }
  row.addSpacer()
}
// Eine Zeile pro Termin: Uhrzeit · Farbstreifen · Titel.
function eventRow(w, e, size = 13) {
  const row = w.addStack(); row.centerAlignContent(); row.spacing = 7
  const time = row.addStack(); time.size = new Size(e.now ? 66 : 40, 0)
  text(time, e.now ? "jetzt–" + e.end : e.start, mono(10.5), e.now ? C.mint : C.muted)
  const bar = row.addStack(); bar.size = new Size(3, 14); bar.cornerRadius = 1.5; bar.backgroundColor = categoryColor(e.category)
  text(row, e.title, sans(size, e.now ? "bold" : "medium"), C.ink)
  row.addSpacer()
}
function deadlineRow(w, f, today) {
  const row = w.addStack(); row.centerAlignContent(); row.spacing = 7
  const dot = row.addStack(); dot.size = new Size(6, 6); dot.cornerRadius = 3; dot.backgroundColor = f.overdue || f.today ? C.red : C.uni
  text(row, f.title, sans(12.5, "medium"), C.ink); row.addSpacer()
  text(row, dayLabel(f.day, today), sans(10, "bold"), f.overdue ? C.red : C.muted)
}
function empty(w, value) { text(w, value, sans(12), C.muted) }
// Erinnerung („Nicht vergessen“): Glocke, Uhrzeit, Titel – violett wie in der App.
function reminderRow(w, r, size = 12.5) {
  const row = w.addStack(); row.centerAlignContent(); row.spacing = 6
  text(row, "🔔", sans(size - 2), C.rem)
  if (r.time) text(row, r.time, mono(size - 2.5), r.overdue ? C.red : C.rem)
  text(row, r.title, sans(size, "medium"), C.ink); row.addSpacer()
}

// Hervorgehobene Zeile: Los um … / läuft gerade / als Nächstes / nichts mehr heute.
function highlight(w, d, events) {
  let main = "", sub = "", icon = "calendar"
  if (d.leave) { main = "Los um " + d.leave.at; sub = [d.leave.to ? "→ " + d.leave.to : "", d.leave.title ? d.leave.start + " " + d.leave.title : ""].filter(Boolean).join(" · "); icon = "figure.walk" }
  else if (events[0] && events[0].now) { main = "Jetzt"; sub = events[0].title + " bis " + events[0].end; icon = "clock" }
  else if (events[0]) { main = "Als Nächstes " + events[0].start; sub = events[0].title }
  else if (d.tomorrow && d.tomorrow.wake) { main = "Heute nichts mehr"; sub = "Morgen aufstehen um " + d.tomorrow.wake; icon = "moon.zzz" }
  else { main = "Heute nichts mehr"; sub = "Freier Rest des Tages"; icon = "moon.zzz" }
  // Zwei Zeilen, damit „Los um …“ nie abgeschnitten wird.
  const box = w.addStack(); box.backgroundColor = C.soft; box.cornerRadius = 12; box.setPadding(7, 10, 7, 10); box.centerAlignContent(); box.spacing = 9
  symbol(box, icon, 17, C.softInk)
  const lines = box.addStack(); lines.layoutVertically(); lines.spacing = 1
  text(lines, main, sans(14, "bold"), C.softInk)
  if (sub) text(lines, sub, sans(11.5, "medium"), C.softInk)
  box.addSpacer()
}

function header(w, d, offline, big) {
  const row = w.addStack(); row.topAlignContent()
  const left = row.addStack(); left.layoutVertically(); left.spacing = 1
  text(left, d ? greeting(d.hour ?? new Date().getHours(), d.name) : "LifePilot", serif(big ? 19 : 15), C.ink)
  text(left, d ? longDate(d.day) + (offline ? " · Stand " + d.updated : "") : "", sans(11.5, "medium"), offline ? C.red : C.muted)
  if (d && d.holiday) text(left, "Feiertag · " + d.holiday, sans(11, "bold"), C.holiday)
  row.addSpacer()
  if (d && d.weather) {
    const right = row.addStack(); right.layoutVertically(); right.spacing = 0
    const top = right.addStack(); top.centerAlignContent(); top.spacing = 4
    symbol(top, weatherSymbol(d.weather, d.hour ?? 12), big ? 17 : 14, C.ink)
    text(top, (d.weather.now ?? d.weather.max) + "°", sans(big ? 19 : 15, "bold"), C.ink)
    text(right, `H ${d.weather.max}° · T ${d.weather.min}°${d.weather.rain ? " · " + d.weather.rain + " %" : ""}`, sans(10), C.muted)
  }
}

async function build(family) {
  const w = new ListWidget(); w.backgroundColor = C.bg
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000)
  const url = await address()
  // Antippen öffnet LifePilot auf deinem Mac-Server (dieselbe Adresse ohne Schlüssel).
  if (url) w.url = url.replace(/\/widget\?.*$/, "/")
  const { data: d, offline, denied } = await load(url)
  const big = family === "large" || family === "extraLarge"
  w.setPadding(big ? 16 : 13, big ? 16 : 14, big ? 14 : 12, big ? 16 : 14)
  header(w, d, offline, big)
  w.addSpacer(big ? 10 : 7)
  if (!d) {
    empty(w, denied ? "Am Mac ist das Widget ausgeschaltet oder neu gekoppelt." : url ? "Mac gerade nicht erreichbar." : "Skript einmal in Scriptable starten, um es einzurichten.")
    w.addSpacer(); return w
  }
  const events = d.events || [], deadlines = d.deadlines || [], allDay = d.allDay || [], tomorrow = (d.tomorrow && d.tomorrow.events) || [], reminders = d.reminders || []
  if (family === "small") {
    highlight(w, d, events)
    w.addSpacer(6)
    events.slice(events[0] && events[0].now ? 1 : 0, 3).forEach(e => eventRow(w, e, 12))
    const due = deadlines.filter(x => x.overdue || x.today).length
    w.addSpacer()
    if (deadlines.length) text(w, due ? `${due} ${due === 1 ? "Frist" : "Fristen"} heute` : `${deadlines.length} Frist${deadlines.length === 1 ? "" : "en"} bis morgen`, sans(10, "bold"), due ? C.red : C.muted)
    if (reminders.length) text(w, `🔔 ${reminders.length === 1 ? reminders[0].title : reminders.length + " Erinnerungen"}`, sans(10, "bold"), C.rem)
    return w
  }
  highlight(w, d, events)
  w.addSpacer(big ? 10 : 7)
  if (allDay.length && big) { text(w, "Ganztägig · " + allDay.join(" · "), sans(11, "medium"), C.mint); w.addSpacer(6) }

  // Zeilenbudget, damit alles lesbar bleibt und die Fläche gefüllt wird.
  // Großes Widget: höchstens 7 Zeilen für Termine und Fristen zusammen (6 mit Ganztägigem), damit „Morgen“ sichtbar bleibt.
  const remCount = Math.min(reminders.length, big ? 2 : 0)
  const budget = big ? 7 - (allDay.length ? 1 : 0) - remCount - (remCount ? 1 : 0) : 5
  const eventCount = Math.min(events.length, big ? Math.max(2, budget - Math.min(deadlines.length, 3)) : 3)
  const deadlineCount = Math.min(deadlines.length, big ? Math.max(2, budget - Math.max(eventCount, 1)) : 2)

  if (!big) {
    // Mittel: links Termine, rechts Fristen.
    const cols = w.addStack(); cols.topAlignContent(); cols.spacing = 12
    const left = cols.addStack(); left.layoutVertically(); left.spacing = 5
    sectionHead(left, "Termine", events.length)
    if (events.length) events.slice(0, eventCount).forEach(e => eventRow(left, e, 12))
    else empty(left, "Keine mehr heute")
    const right = cols.addStack(); right.layoutVertically(); right.spacing = 5
    sectionHead(right, "Fristen", deadlines.length + (d.more ? d.more.deadlines : 0))
    if (deadlines.length) deadlines.slice(0, reminders.length ? 1 : deadlineCount).forEach(f => deadlineRow(right, f, d.day))
    else if (!reminders.length) empty(right, "Nichts fällig")
    // Erinnerungen von heute unter den Fristen (höchstens zwei).
    reminders.slice(0, deadlines.length ? 1 : 2).forEach(r => reminderRow(right, r, 12))
    w.addSpacer(); return w
  }

  const list = w.addStack(); list.layoutVertically(); list.spacing = 5
  sectionHead(list, "Termine heute", events.length)
  if (events.length) events.slice(0, eventCount).forEach(e => eventRow(list, e))
  else empty(list, "Keine Termine mehr heute")
  if (events.length > eventCount) text(list, `+ ${events.length - eventCount} weitere`, sans(10), C.muted)
  if (remCount) {
    w.addSpacer(9)
    const rem = w.addStack(); rem.layoutVertically(); rem.spacing = 5
    sectionHead(rem, "Nicht vergessen", reminders.length + (d.more ? d.more.reminders || 0 : 0))
    reminders.slice(0, remCount).forEach(r => reminderRow(rem, r))
  }
  w.addSpacer(9)
  const due = w.addStack(); due.layoutVertically(); due.spacing = 5
  sectionHead(due, "Fristen bis morgen", deadlines.length + (d.more ? d.more.deadlines : 0))
  if (deadlines.length) deadlines.slice(0, deadlineCount).forEach(f => deadlineRow(due, f, d.day))
  else empty(due, "Nichts fällig")
  const rest = deadlines.length - deadlineCount + (d.more ? d.more.deadlines : 0)
  if (rest > 0) text(due, `+ ${rest} weitere`, sans(10), C.muted)
  if (tomorrow.length || (d.tomorrow && d.tomorrow.wake)) {
    w.addSpacer(10)
    const next = w.addStack(); next.layoutVertically(); next.spacing = 4
    sectionHead(next, "Morgen" + (d.tomorrow.wake ? " · aufstehen " + d.tomorrow.wake : ""), 0)
    const line = next.addStack(); line.spacing = 12
    tomorrow.slice(0, 2).forEach(e => { const item = line.addStack(); item.centerAlignContent(); item.spacing = 5
      text(item, e.start, mono(10), C.muted); text(item, e.title, sans(11.5, "medium"), C.ink) })
    if (!tomorrow.length) empty(next, "Noch keine Termine")
  }
  w.addSpacer()
  return w
}

let stop = false
if (!config.runsInWidget) { const choice = await maybeReset(); stop = choice === 1 || choice === -1 }
if (!stop) {
  const family = config.widgetFamily || "large"
  const widget = await build(family)
  if (config.runsInWidget) Script.setWidget(widget)
  else if (family === "small") await widget.presentSmall()
  else if (family === "medium") await widget.presentMedium()
  else await widget.presentLarge()
  if (Keychain.contains(KEY)) await selfUpdate(Keychain.get(KEY))
}
Script.complete()
