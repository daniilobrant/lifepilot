import { homeRegion } from './holiday-rule.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { researchPantryRecipes } from '../connectors/recipe-web.ts'
import { localRecipePreference,recipeRequest } from './recipe-preferences.ts'
import { taskBoardFromChat } from './tasks-board-chat.ts'
import { addReminder,reminderAlerts,reminderDialog,type ReminderDraft,reminderKinds,reminderRepeats } from './reminders.ts'
import { projectFromChat } from './project-chat.ts'
import { honorSeriesPeriod,seriesFromChat } from './calendar-series-chat.ts'
import { validRecipeServings } from './recipe-portions.ts'
import { groceryOverview } from './grocery.ts'
import { personalProfile } from './personal-profile.ts'
import { planningSettings } from './planning-settings.ts'
import { searchPlanningPlaces } from '../connectors/place-search.ts'
import { knownPlaces } from './event-places.ts'
import { answerWay,planWays,type WayState,type WayTools } from './chat-ways.ts'
import { fallbackTitles,refreshDays } from './trip-titles.ts'
import { refreshNews } from './news.ts'
import { newsCard,newsStale,newsWish,waitingForNews } from './chat-news.ts'
import { decideTripChange } from './trip-chat-change.ts'
import { trips,trip,changeTrip } from './trips.ts'
import { chatWhen } from './chat-when.ts'
import { forModel,lookup,type LookupTools } from './chat-lookup.ts'
import { presetOf } from './chat-presets.ts'
import type { LocalReply } from './chat-local.ts'
import { cityOf,weatherFromChat } from './weather-chat.ts'
import { outfitLocation,weekForecast } from '../connectors/outfit-weather.ts'
import { dayPlan,withTransit } from './day-plan.ts'
import { fetchTransit } from '../connectors/transit.ts'
import { acceptance,chatMode,cloudModel,Problem } from './settings.ts'
import { partCommand,type Channel } from './store.ts'
import { runCodex } from '../adapters/codex.ts'
import { agentDirectory,type DirectoryEvent,type GoogleStatus } from './agent-directory.ts'
import { analyseMessage,severalRequests } from './message-analysis.ts'
import { dateInBerlin,isDate } from './values.ts'
import { syncApprovedAppointment } from './google-appointment.ts'
import { readInboxFeed } from './refresh-inbox.ts'
import { explicitCategory,suggestCategory } from './categories.ts'
import { chatGoogleEvents,googleConflicts,googleWritable,planEntries } from './service-calendar.ts'
import { active,google,manifest,offlineMetrics,setActive,stopping,store } from './live.ts'
import { uuidPattern } from './http-input.ts'
import { notifyPhoneChat } from './service-phone.ts'

/** Freigabe eines Chat-Auftrags; gleicher Weg für Mac und iPhone, samt Überschneidungsprüfung und Google-Kalender. */
export async function decideRun(key: string, approvalId: string, decision: 'approve' | 'deny', googleSync: boolean, overlapToken: unknown, client: Channel) {
  const external=decision==='approve'?await googleConflicts(store.calendarWindows(key,approvalId)):undefined
  if (googleSync) {
    if (!googleWritable()) throw new Problem(409, 'Verbinde zuerst den Google-Schreibzugriff für den LifePilot-Kalender.')
    const result=store.decide(key,approvalId,decision,client,true,overlapToken,external)
    if('calendarConfirmation' in result)return result
    try { await syncApprovedAppointment(store, google, key) } catch { /* Local approval remains recorded and can be retried. */ }
    return store.present(store.run(key))
  }
  return store.decide(key,approvalId,decision,client,false,overlapToken,external)
}
export function syncWorker() {
  if (active && store.run(active.id).state === 'cancelled') active.controller.abort()
}
export function advisedPriority(input:string){
  const level=/\b(?:mit\s+)?(hoh(?:er|e)|mittler(?:er|e)|niedrig(?:er|e))\s+priorität\b|\bpriorität\s*[:=]?\s*(hoch|mittel|niedrig)\b/iu.exec(input)
  const value=(level?.[1]??level?.[2])?.toLowerCase()
  return value?.startsWith('ho')?'high' as const:value?.startsWith('niedrig')?'low' as const:value?'normal' as const:undefined
}
/** Reiseziel, solange eine Reise läuft; bei mehreren zählt die zuletzt begonnene. */
export const tripPlace = () => { const now = trips(store).filter(trip => trip.status === 'ongoing').at(-1)?.destination.split(',')[0]!.trim(); return outfitLocation(now) ? now : '' }
/** Ort für jedes Wetter in LifePilot: Wohnort, unterwegs das Reiseziel. */
export const weatherPlace = () => tripPlace() || newsPlace()
/** Vorhersage für die Startseite. Findet der Wetterdienst das Reiseziel nicht, gilt der Wohnort. */
export async function homeForecast() {
  const trip = tripPlace(), away = trip ? await weekForecast(trip) : null
  return away ? { ...away, away: true } : weekForecast(newsPlace())
}
export const newsPlace = () => { const place = personalProfile(store).fields.location; return outfitLocation(place) ? String(place).trim() : '' }
export const newsTried = new Map<string, { text: string, error: string }>()
/** News-Fragen: Bei altem Stand erst neue Meldungen holen und den Auftrag danach fortsetzen; andere Nachrichten laufen solange weiter. Je Nachricht höchstens ein Abruf. */
export function newsHandled(id: string, latest: string): boolean {
  const key = id + ':' + store.spoken(id).length, tried = newsTried.get(key), text = tried?.text ?? latest, wish = newsWish(text)
  if (!wish) return false
  if (!tried && cloudModel && !acceptance && (wish === 'refresh' || newsStale(store))) {
    if (newsTried.size > 200) newsTried.clear()
    waitingForNews.add(id)
    void refreshNews(store, newsPlace()).catch(cause => cause instanceof Error ? cause.message : 'Bitte versuche es später noch einmal.').then(error => {
      newsTried.set(key, { text, error }); waitingForNews.delete(id)
      if (!stopping) store.requeue(id)
    })
    return true
  }
  if (wish === 'ask') return false
  store.finishLookup(id, newsCard(store, text, tried?.error))
  return true
}
export async function work() {
  if (chatMode === 'disabled' || stopping || active) return
  const next = store.next()
  if (!next) return
  if (next.agent !== manifest.id || next.version !== manifest.version || next.synthetic !== Number(chatMode === 'synthetic') || !isDate(next.reference_day) ||
    next.memory.some(entry => entry.synthetic !== 1 || !uuidPattern.test(entry.id) ||
      !['Bestätigt über Oberfläche', 'Bestätigt über CLI'].includes(entry.source))) {
    store.finish(next.id, null, 'Der Vorgang passt nicht zum freigegebenen Chatprofil.',
      { wallMs: 0, model: null, usage: null, cost: null })
    return
  }
  const controller = new AbortController()
  setActive({ id: next.id, controller })
  try {
    const latest=store.spoken(next.id).at(-1)??''
    // Erinnerungen im Chat: „Erinner mich morgen um 9 an …“ lokal anlegen, ohne Modell. Fehlt etwas, fragt Pilot gezielt mit Antwort-Knöpfen nach.
    const dialog = reminderDialog(store.spoken(next.id), next.payload.messages.at(-1)?.referenceDay ?? dateInBerlin())
    const source = dialog ? 'chat:' + next.id + ':' + dialog.start : ''
    if (dialog && !store.db.prepare('SELECT 1 FROM reminders WHERE source=?').get(source)) {
      if ('ask' in dialog) {
        if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, { result: { tasks: [], questions: [dialog.ask], ...(dialog.choices.length && { choices: dialog.choices }) }, local: { private: true } })
        return
      }
      if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, reminderMade(dialog.draft, source))
      return
    }
    if (!stopping && !controller.signal.aborted && newsHandled(next.id, latest)) return
    if (!acceptance && !severalRequests(latest)) {
      const weather = await weatherFromChat(latest, weatherPlace(),
        next.payload.messages.at(-1)?.referenceDay ?? dateInBerlin(), undefined, cityOf(planningSettings(store).home.label))
      if (weather) {
        if (!stopping && !controller.signal.aborted) store.finish(next.id, weather, null, offlineMetrics)
        return
      }
    }
    const answers: LookupTools = { store, now: new Date(), ways: { planning: planningSettings(store), context: [], known: knownPlaces(store), search: acceptance ? null : searchPlanningPlaces, transit: acceptance ? null : fetchTransit },
      entries: planEntries, plan: (entries, day) => { const settings = planningSettings(store), base = dayPlan(settings, settings.routine, entries, day, homeRegion(store)); return acceptance ? Promise.resolve(base) : withTransit(base, settings, settings.routine, fetchTransit, new Date(), entries) },
      mails: async () => (await readInboxFeed(google, acceptance, store, false)).messages.map(mail => ({ from: mail.from, subject: mail.subject, at: mail.at })) }
    const filled = presetOf(latest) ? null : store.composed(next.id), later = filled ? reminderDialog([filled]) : null
    if (later && 'draft' in later) {
      if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, reminderMade(later.draft, 'chat:' + next.id + ':antwort'))
      return
    }
    const looked = filled ? await lookup(filled, answers) ?? await lookup(latest, answers) : forModel(latest) ? null : await lookup(latest, answers)
    if (looked) {
      if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, looked)
      return
    }
    // Ort und Weg: Antworten auf „Welchen Ort?“ und „Wie kommst du hin?“ brauchen kein Modell.
    const wayTools: WayTools = { planning: planningSettings(store), context: next.payload.context, known: knownPlaces(store),
      search: acceptance ? null : searchPlanningPlaces, transit: acceptance ? null : fetchTransit }
    const answered = await answerWay(store.openWay(next.id), latest, wayTools)
    if (answered) {
      if (!stopping && !controller.signal.aborted) store.finish(next.id, answered.result, null, offlineMetrics, [], new Map([[answered.result, answered.state]]))
      return
    }
    const previous=store.previousRecipePlan(next.id)
    const stated=localRecipePreference(latest)
    const refinement=previous&&Boolean(stated.include?.length||stated.side||stated.mode||stated.excluded.length)&&
      !/\b(?:plane|termin|kalender|kauf|bestell)\b/iu.test(latest)
    const wantsIdeas=recipeRequest(latest)||refinement
    const portions=Number(/\b(\d{1,2})\s+portion(?:en)?\b/iu.exec(latest)?.[1])
    const fallback:Result|null=wantsIdeas?{
      skill:'grocery' as const,tasks:[],questions:[],
      skillData:{groceryIntent:'ideas' as const,title:null,items:[],steps:[],totalCents:null,
        servings:validRecipeServings(portions)?portions:previous?.servings??1},
    }:null
    const recurring=projectFromChat(store,next.payload)??seriesFromChat(next.payload)??taskBoardFromChat(next.payload)
    const calendarInfo=!recurring&&cloudModel ? await chatGoogleEvents().catch(():{events:DirectoryEvent[],status:GoogleStatus}=>({events:[],status:'unvollständig'})) : {events:[],status:'nicht verbunden' as GoogleStatus}
    const model=recurring ? {result:recurring,error:null,metrics:offlineMetrics} : cloudModel && !(presetOf(latest)==='recipes'&&fallback) ?
      await runCodex({...next.payload,directory:agentDirectory(store,latest,dateInBerlin(),next.payload.messages.map(message=>message.input),calendarInfo.events,calendarInfo.status),analyse:analyseMessage(latest,next.payload.messages.at(-1)?.referenceDay??dateInBerlin())},controller.signal) : {result:fallback,error:null,metrics:offlineMetrics}
    const command=!recurring&&model.result&&!model.result.tasks.length&&!model.result.actions?.length&&!model.result.skillData&&!model.result.parts?.length?model.result.correctedInput?.trim():undefined
    if(command&&command.length<=200&&!stopping&&!controller.signal.aborted){
      const known=store.translated(next.id,command)??await lookup(command,answers)
      if(known){store.finishLookup(next.id,known);return}
      if(newsHandled(next.id,command))return
    }
    // Nie eine leere Antwort zeigen.
    if(model.result&&!stopping&&!recurring){const r=model.result;if(!r.tasks.length&&!r.actions?.length&&!r.skill&&!r.skillData&&!r.parts?.length&&!r.questions.length&&!r.summary&&!r.advice?.length)r.summary='Das habe ich nicht sicher verstanden. Sag es bitte noch einmal mit dem Namen des Eintrags, zum Beispiel „Verschieb den Zahnarzt auf Freitag“.'}
    const result=model.result??fallback
    const {error,metrics}=model
    if (!stopping) {
      const explicit=explicitCategory(latest)
      function categorize(proposal:NonNullable<typeof result>, part=false):NonNullable<typeof result> {
        if (proposal.parts?.length) return {...proposal,parts:proposal.parts.map(child=>categorize(child,true))}
        const tasks=proposal.tasks.map(task=>({...task,
          priority:task.priority??(proposal.tasks.length===1?advisedPriority(latest):undefined),
          category:explicitCategory(task.evidence) ?? (!part&&proposal.tasks.length===1?explicit:null) ?? suggestCategory(task.title,task.evidence) ??
            (/\bb2b\b/iu.test(task.title+' '+task.evidence) ? null : task.category ?? null)}))
        const unknown=tasks.find(task=>!task.category)
        return unknown ? {...proposal,tasks:[],actions:[],advice:[],summary:null,choices:['Arbeit','Uni','Freizeit'],
          questions:[`Gehört „${unknown.title}“ zu Arbeit, Uni oder Freizeit?`,...proposal.questions].slice(0,8)}:
          {...proposal,tasks}
      }
      let categorized=result?categorize(recurring?result:honorSeriesPeriod(result,next.payload)):null
      const plan=categorized?.skillData
      let webRecipes:Awaited<ReturnType<typeof researchPantryRecipes>>=[]
      if(categorized?.skill==='grocery'&&plan&&'groceryIntent' in plan&&!categorized.questions.length&&
        (plan.groceryIntent==='ideas'||wantsIdeas&&plan.groceryIntent==='recipe')){
        const modelPreferences=plan.preferences
        const inherited=refinement?previous?.preferences:undefined
        const preference={
          ...inherited,...modelPreferences,
          excluded:[...new Set([...(inherited?.excluded??[]),...(modelPreferences?.excluded??[]),...stated.excluded])].slice(0,12),
          include:[...new Set([
            ...(/\b(?:statt|ersetz\w*)\b/iu.test(latest)?[]:inherited?.include??[]),
            ...(stated.include??modelPreferences?.include??[]),
          ])].slice(0,6),
          side:stated.side??modelPreferences?.side??inherited?.side,
          mode:stated.mode??modelPreferences?.mode??inherited?.mode,
          allergy:stated.allergy||modelPreferences?.allergy||inherited?.allergy||false,
        }
        if(preference.allergy&&!preference.excluded.length)
          categorized={...categorized,skillData:null,questions:['Welche Zutaten soll ich wegen der Allergie ausschließen?']}
        else{
          const sharePlan={...plan,groceryIntent:'ideas' as const,preferences:preference,
            servings:validRecipeServings(portions)?portions:plan.servings??1}
          categorized={...categorized,skillData:sharePlan}
          if(cloudModel)webRecipes=await researchPantryRecipes(groceryOverview(store).stock,preference,controller.signal)
        }
      }
      const ways=new Map<Result,WayState>(),ready=new Map<Result,LocalReply>()
      const withWays=async(entry:Result)=>{const planned=await planWays(entry,wayTools);if(planned.state)ways.set(planned.result,planned.state);return planned.result}
      if(categorized?.parts?.length){const parts:Result[]=[];for(const [n,part] of categorized.parts.entries()){
        const command=partCommand(part)
        const own=command&&!controller.signal.aborted?await partReply(next.id,n,command,answers):null
        const entry=own?part:await withWays(part)
        if(own)ready.set(entry,own)
        parts.push(entry)
      }categorized={...categorized,parts}}
      else if(categorized)categorized=await withWays(categorized)
      if(!controller.signal.aborted)store.finish(next.id,categorized,categorized?null:error??(cloudModel?'Für diesen Auftrag ist kein Entwurf verfügbar.':'Im Testprofil sind externe Modelle gesperrt. Für diesen Auftrag ist kein lokaler Entwurf verfügbar.'),metrics,webRecipes,ways,ready)
    }
  } catch {
    if (!stopping) store.finish(next.id, null, 'Der Modelladapter konnte nicht gestartet werden.', { wallMs: 0, model: null, usage: null, cost: null })
  } finally {
    setActive(undefined)
    if (!stopping) void notifyPhoneChat(next.id)
  }
}
/** Reiseänderung aus dem Chat übernehmen oder ablehnen (Mac und iPhone). Betroffene Tage bekommen passende Titel;
 * schlägt das fehl, bleibt die Änderung trotzdem bestehen. */
/** Erinnerung lokal anlegen und als Karte zeigen; `source` verhindert, dass dieselbe Nachricht sie zweimal anlegt. */
export function reminderMade(draft: ReminderDraft, source: string): LocalReply {
  const made = addReminder(store, { ...draft, source })
  const when = chatWhen(made.due_date + (made.time ? 'T' + made.time : '')) + (made.time ? '' : ' (Mitteilung um 9 Uhr)')
  const extra = [made.repeat !== 'none' ? reminderRepeats[made.repeat] : '', made.alert1 ? 'Hinweis ' + reminderAlerts.find(([m]) => m === made.alert1)?.[1] : ''].filter(Boolean).join(', ')
  return { result: { tasks: [], questions: [] }, local: { private: true, title: 'Erinnerung angelegt',
    lines: [`${reminderKinds[made.kind][1]} ${made.title}`, `${made.repeat === 'none' ? '' : 'ab '}${when}${extra ? ' · ' + extra : ''}`], open: { page: 'Kalender', tab: 'Erinnerungen', label: 'Erinnerung bearbeiten' } } }
}
/** Ein vom Modell abgetrennter Teilauftrag in klaren Worten: dieselben schnellen Wege wie bei einer einzelnen Nachricht. */
export async function partReply(id: string, n: number, command: string, answers: LookupTools): Promise<LocalReply | null> {
  const known = store.translated(id, command)
  if (known) return known
  const dialog = reminderDialog([command]), source = `chat:${id}:teil${n}`
  if (dialog && 'ask' in dialog) return { result: { tasks: [], questions: [dialog.ask], ...(dialog.choices.length && { choices: dialog.choices }) }, local: { private: true, compose: command.replace(/[.!?\s]+$/u, '') + ' {}' } }
  if (dialog) return store.db.prepare('SELECT 1 FROM reminders WHERE source=?').get(source) ? null : reminderMade(dialog.draft, source)
  const weather = acceptance ? null : await weatherFromChat(command, weatherPlace(), dateInBerlin(), undefined, cityOf(planningSettings(store).home.label))
  return weather ? { result: weather, local: {} } : lookup(command, answers)
}
export async function decideTripFromChat(offer: string, approved: boolean): Promise<{ message: string, tripId?: string }> {
  const decided = decideTripChange(store, offer, approved)
  if (!('retitle' in decided) || !decided.retitle || !decided.tripId) return decided
  const { retitle, ...answer } = decided
  try {
    const saved = trip(store, decided.tripId)
    const days = saved.days.filter(day => retitle.dates.includes(day.date))
    const { titles, texts } = cloudModel ? await refreshDays(saved.draft.destination, saved.draft.stay, days, retitle.target, retitle.keyword, retitle.moved) :
      { titles: fallbackTitles(days, retitle.target, retitle.keyword), texts: [] }
    const fresh = trip(store, decided.tripId)
    const renamed = titles.filter(entry => days.find(day => day.date === entry.date)?.title !== entry.title)
    if (fresh.revision === saved.revision && (renamed.length || texts.length)) {
      changeTrip(store, saved.id, saved.revision, { kind: 'texts', titles: renamed, items: texts })
      return { ...answer, message: answer.message.replace(/\.$/u, '') + (texts.length ? ', Texte und Tagestitel aktualisiert.' : ', Tagestitel aktualisiert.') }
    }
  } catch { /* Titel bleiben unverändert */ }
  return answer
}
