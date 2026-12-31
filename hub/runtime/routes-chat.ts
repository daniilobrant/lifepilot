import { reminderKinds,remindersBetween,syncLinkedReminders } from './reminders.ts'
import { holidayRegion } from './calendar-series.ts'
import { publicHoliday,travelDays } from './trip-windows.ts'
import { MAX_CHAT_BODY_BYTES,MAX_CHAT_INPUT } from './model-payload.ts'
import { updateClothingTask } from './clothing-orders.ts'
import { personalProfile } from './personal-profile.ts'
import { planningSettings } from './planning-settings.ts'
import { backupState } from './backups.ts'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { acceptance,audit,chatMode,cloudModel,data,fixtures,MAX_INPUT,nightbot,origin,Problem,version } from './settings.ts'
import { connectors } from '../connectors/catalog.ts'
import { type GoogleEvent } from '../connectors/google.ts'
import { codexInstalled } from '../adapters/codex.ts'
import { claudeAvailable } from '../adapters/claude.ts'
import { modelChoice,modelFor,modelProvider } from '../adapters/model-choice.ts'
import { providerNames } from './model-areas.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { dateInBerlin,isDate,mondayOf,shiftDay } from './values.ts'
import { googleLifePilotCalendar } from './google-appointment.ts'
import { isCategory } from './categories.ts'
import { availability } from './availability.ts'
import { body,confirmLocalChange,expiration,field,id,localInstant,next,prune,reply,scope,taskDetail,taskPatch,tickets,token,type Call } from './http-input.ts'
import { backupFailed,google,manifest,stopping,store, service } from './live.ts'
import { addMacEvents,calendarSources,googleConflicts,macCalendar,runCalendarImport,sameEvent } from './service-calendar.ts'
import { decideRun,syncWorker } from './service-chat.ts'

/** Zustand, Chat-Aufträge und Aufgaben. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function chatRoutes({ path, method, url, req, res, client, principal }: Call) {
  if (method === 'GET') {
    if (path === '/api/status') return reply(res, 200, { version, acceptance, ready: !stopping })
    if (path === '/api/state') {
      store.expire()
      const target = acceptance ? undefined : macCalendar.preferred(store)
      return reply(res, 200, { version, acceptance, nightbot, backup: { ...backupState(join(data, 'backups')), failed: backupFailed }, chatMode,directTestChat:audit, modelName: cloudModel ? providerNames[modelFor('chat').provider] : 'LifePilot (lokal)', modelProvider: modelProvider(), modelChoice: modelChoice(), codexInstalled: codexInstalled(), claudeInstalled: await claudeAvailable(), cloudModel,
        googleAppointmentWrite: !acceptance && google.status().some(item => item.service === 'calendar-test' && item.connected), calendarTarget: target ? { name: target.name, account: target.account } : null,
        agents: [manifest], connectors, runs: store.list(), tasks: store.workspace.list(), schedule: store.workspace.schedule(), fixtures: acceptance ? fixtures : null })
    }
    if (path === '/api/tasks') return reply(res, 200, store.workspace.list())
    if (path === '/api/schedule') return reply(res, 200, store.workspace.schedule())
    if (path === '/api/calendar-grid') {
      await runCalendarImport()
      const start = url.searchParams.get('start')
      const days = Number(url.searchParams.get('days'))
      if (!isDate(start) || !Number.isInteger(days) || days < 1 || days > 56) throw new Problem(400, 'Ungültiger Kalenderzeitraum.')
      const from = berlinInstant(start + 'T00:00')
      const through = berlinInstant(shiftDay(start, days) + 'T00:00')
      const local = store.workspace.week(start, from, through, days)
      const region=holidayRegion(personalProfile(store).fields.location)
      const holidays=region?travelDays(start,shiftDay(start,days-1)).flatMap(date=>{
        const name=publicHoliday(date,region)
        return name?[{date,name}]:[]
      }):[]
      const target = googleLifePilotCalendar(store)
      const statuses = acceptance ? [] : google.status()
      const sources = [
        ...(statuses.some(item => item.service === 'calendar' && item.connected) ? [undefined] : []),
        ...(target && target !== 'pending' && statuses.some(item => item.service === 'calendar-test' && item.connected) ? [target] : []),
      ]
      const external = await Promise.allSettled([...sources, ...(acceptance ? [] : calendarSources().filter(source => source?.startsWith('read:')))].map(calendar => google.calendarRange(from, through, calendar)))
      const sent = new Set((store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL AND slot_id IN
        (SELECT id FROM schedule WHERE state='pending' AND at>=? AND at<?)`).all(from, through)).map(row => row.event_id))
      for (const row of store.db.prepare('SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL').all()) sent.add(row.event_id)
      // Google (Haupt- und weitere Kalender) plus Mac-Kalender, jeder Termin nur einmal.
      const merged = new Map<string, GoogleEvent>(), seen = new Set<string>()
      for (const item of external) if (item.status === 'fulfilled') for (const event of item.value.events) {
        const key = event.allDay ? event.title.toLocaleLowerCase('de-DE') + '|' + event.start : sameEvent(event.title, event.start)
        if (!sent.has(event.id) && !seen.has(key)) { seen.add(key); merged.set(event.id, event) }
      }
      if (!acceptance) await addMacEvents(merged, from, through)
      syncLinkedReminders(store)
      const reminders = remindersBetween(store, start, shiftDay(start, days - 1)).map(({ day, item }) => ({ day, id: item.id, title: item.title, kind: item.kind,
        icon: reminderKinds[item.kind][1], time: item.time, deadline: item.deadline, repeat: item.repeat }))
      return reply(res, 200, { ...local, holidays, reminders, external: [...merged.values()],
        calendarIncomplete: external.some(item => item.status === 'rejected' || item.value.limited) })
    }
    if (path === '/api/free-windows') return reply(res, 200, availability(store.workspace, {
      date: url.searchParams.get('date') ?? dateInBerlin(), days: Number(url.searchParams.get('days') ?? '7'),
      start: url.searchParams.get('start') ?? '09:00', end: url.searchParams.get('end') ?? '20:00',
      minutes: Number(url.searchParams.get('minutes') ?? '60'),
    }, Date.now(), [], planningSettings(store)))
    if (path === '/api/week') {
      const day = url.searchParams.get('date') ?? dateInBerlin()
      if (!isDate(day) || day < '2000-01-03' || day > '9998-12-31') throw new Problem(400, 'Wähle ein gültiges Datum ab dem Jahr 2000.')
      const start = mondayOf(day)
      return reply(res, 200, store.workspace.week(start, berlinInstant(start + 'T00:00'), berlinInstant(shiftDay(start, 7) + 'T00:00')))
    }
    const taskRoute = /^\/api\/tasks\/([\w-]+)$/.exec(path)
    if (taskRoute) {
      const key = id(taskRoute[1])
      return reply(res, 200, { task: store.workspace.get(key), history: store.workspace.history(key) })
    }
    if (path === '/api/memory') return reply(res, 200, store.memory(scope(url.searchParams.get('scope') ?? 'lifepilot'), (url.searchParams.get('q') ?? '').slice(0, MAX_INPUT), principal))
    const preview = /^\/api\/runs\/([\w-]+)\/model-preview$/.exec(path)
    if (preview) return reply(res, 200, store.previewModel(id(preview[1]), id(url.searchParams.get('approval'))))
    const one = /^\/api\/runs\/([\w-]+)$/.exec(path)
    if (one) {
      store.expire()
      return reply(res, 200, store.present(store.run(id(one[1]))))
    }
  }

  if (method === 'POST') {
    if (path === '/api/ticket' && client === 'cli') {
      await body(req, [])
      prune(tickets)
      const ticket = token()
      tickets.set(ticket, { expires: Date.now() + 60_000, principal })
      return reply(res, 200, { url: `${origin}/#${ticket}` })
    }
    if (path === '/api/stop' && client === 'cli') {
      await body(req, [])
      reply(res, 200, { ok: true })
      service.stop()
      return
    }
    if (path === '/api/runs') {
      const values = await body(req, ['input', 'agent', 'key', 'synthetic', 'sourceNote','sendNow','previous'],MAX_CHAT_BODY_BYTES)
      return reply(res, 201, store.create(field(values.input, MAX_CHAT_INPUT), field(values.agent, 60), id(values.key), client,
        values.synthetic === true, values.sourceNote,audit && values.synthetic===true && values.sendNow===true,values.previous===undefined?null:id(values.previous)))
    }
    const action = /^\/api\/runs\/([\w-]+)\/(decision|cancel|revise|followup)$/.exec(path)
    if (action) {
      if (chatMode === 'disabled') throw new Problem(423, 'Der persönliche KI-Chat wartet auf seine Trinity-Freigabe.')
      if (action[2] === 'cancel') {
        await body(req, [])
        const result = store.cancel(id(action[1]), client)
        syncWorker()
        return reply(res, 200, result)
      }
      if (action[2] === 'followup') {
        const { input, key, turn, synthetic,sendNow } = await body(req, ['input', 'key', 'turn', 'synthetic','sendNow'],MAX_CHAT_BODY_BYTES)
        if (typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0) throw new Problem(400, 'Ungültiger Dialogstand.')
        return reply(res, 201, store.followup(id(action[1]), field(input, MAX_CHAT_INPUT), id(key), turn, client, synthetic === true,audit && synthetic===true && sendNow===true))
      }
      if (action[2] === 'revise') {
        const { result, confirm } = await body(req, ['result', 'confirm'])
        confirmLocalChange(confirm)
        return reply(res, 200, store.revise(id(action[1]), result, client))
      }
      const { approval, decision, googleSync, overlapToken } = await body(req, ['approval', 'decision', 'googleSync', 'overlapToken'])
      if (decision !== 'approve' && decision !== 'deny') throw new Problem(403, 'Diese Entscheidung ist nicht erlaubt.')
      return reply(res, 200, await decideRun(id(action[1]), id(approval), decision, googleSync === true, overlapToken, client))
    }
    if (path === '/api/tasks') {
      const { title, detail, date, kind, confirm, category, project, priority } = await body(req, ['title', 'detail', 'date', 'kind', 'confirm', 'category', 'project', 'priority'])
      confirmLocalChange(confirm)
      if ((kind !== 'task' && kind !== 'appointment') || (date !== null && !isDate(date)) || (kind === 'appointment' && date === null)) {
        throw new Problem(400, 'Ungültiger Aufgabentyp oder Termin.')
      }
      if (category !== undefined && category !== null && !isCategory(category)) throw new Problem(400, 'Ungültige Kategorie.')
      // Jede Aufgabe hat eine Frist: ohne Angabe in einer Woche.
      return reply(res, 201, store.transaction(() => store.workspace.add(null, {
        title: field(title, 120), detail: taskDetail(detail), date: kind === 'task' && date === null ? shiftDay(dateInBerlin(), 7) : date, kind, projectId:project==null?null:id(project),priority:taskPatch(priority===undefined?{}:{priority}).priority,
        category: category === null || isCategory(category) ? category : undefined,
      }, client)))
    }
    const edit = /^\/api\/tasks\/([\w-]+)\/(edit|schedule)$/.exec(path)
    if (edit) {
      const key = id(edit[1])
      if (edit[2] === 'edit') {
        const { patch, revision, confirm } = await body(req, ['patch', 'revision', 'confirm'])
        confirmLocalChange(confirm)
        if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) throw new Problem(400, 'Ungültiger Aufgabenstand.')
        return reply(res,200,updateClothingTask(store,key,revision,taskPatch(patch),client))
      }
      const { kind, at, minutes, confirm, overlapToken } = await body(req, ['kind', 'at', 'minutes', 'confirm', 'overlapToken'])
      confirmLocalChange(confirm)
      if (kind !== 'reminder' && kind !== 'slot') throw new Problem(400, 'Ungültige Terminart.')
      const starts = localInstant(at)
      let ends = null
      if (kind === 'slot') {
        if (typeof minutes !== 'number' || !Number.isSafeInteger(minutes) || minutes < 5 || minutes > 480) throw new Problem(400, 'Ungültige Dauer.')
        ends = new Date(Date.parse(starts) + minutes * 60000).toISOString()
      }
      const external=ends?await googleConflicts([{title:store.workspace.get(key).title,at:starts,endsAt:ends}]):undefined
      const result=store.transaction(()=>{
        const task=store.workspace.get(key)
        const windows=ends?[{title:task.title,at:starts,endsAt:ends}]:[]
        const confirmationKey=JSON.stringify([key,client,kind,starts,ends])
        const calendarConfirmation=store.calendarConfirmations.check(confirmationKey,windows,overlapToken,external)
        if(calendarConfirmation)return {calendarConfirmation}
        const saved=store.workspace.addSchedule(key,kind,starts,ends,client,windows.length>0)
        store.calendarConfirmations.finish(confirmationKey)
        return saved
      })
      return reply(res,'calendarConfirmation' in result?200:201,result)
    }
    const dismiss = /^\/api\/schedule\/([\w-]+)\/dismiss$/.exec(path)
    if (dismiss) {
      const { confirm } = await body(req, ['confirm'])
      confirmLocalChange(confirm)
      store.transaction(() => store.workspace.dismiss(id(dismiss[1]), client))
      return reply(res, 200, { ok: true })
    }
    if (path === '/api/memory') {
      const values = await body(req, ['content', 'scope', 'expires', 'replaces', 'confirm', 'synthetic'])
      if (values.confirm !== true) throw new Problem(403, 'Bestätige den genauen Memory-Inhalt.')
      const record = store.addMemory(field(values.content, 1200), scope(values.scope), client, expiration(values.expires),
        values.replaces == null ? null : id(values.replaces), values.synthetic === true)
      syncWorker()
      return reply(res, 201, record)
    }
    const forget = /^\/api\/memory\/([\w-]+)\/(revoke|erase)$/.exec(path)
    if (forget) {
      const { confirm } = await body(req, ['confirm'])
      if (confirm !== true) throw new Problem(403, 'Bestätige diese Memory-Aktion.')
      store.forget(id(forget[1]), forget[2] === 'erase')
      syncWorker()
      return reply(res, 200, { ok: true })
    }
    if (path === '/api/improvements') {
      const { content } = await body(req, ['content'])
      const request = randomUUID()
      store.db.prepare('INSERT INTO improvements VALUES (?,?,?,?)')
        .run(request, field(content, 1200), client, new Date().toISOString())
      return reply(res, 202, { id: request, status: 'gesperrt', reason: 'Builder, Isolationsnachweis und unabhängige Prüfungen fehlen.' })
    }
    if (path === '/api/backup' && client === 'cli') {
      const { confirm } = await body(req, ['confirm'])
      if (confirm !== true) throw new Problem(403, 'Bestätige die Sicherung.')
      return reply(res, 201, store.backup())
    }
    throw new Problem(403, 'Diese Aktion ist für LifePilot gesperrt.')
  }
  return next
}
