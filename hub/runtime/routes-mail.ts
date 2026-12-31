import { approveLectureCancellation,inboxWithLectureTargets,removeReplacedLecture,replacementTarget } from './university-calendar.ts'
import { bookOrderFinance,clothingOrders,changeClothingOrder,scanClothingOrders } from './clothing-orders.ts'
import { decideMailFinance,decidePayPal,paypalOverview,pendingMailFinances } from './mail-finance.ts'
import { confirmedMailAccount,enableMailCategorization,mailAccountKey } from './mail-sync.ts'
import { financeMonth } from './finance.ts'
import { planningSettings } from './planning-settings.ts'
import { acceptance,audit,cloudModel,nightbot,Problem } from './settings.ts'
import { googleService } from '../connectors/google.ts'
import { setAreaModel,setModelProvider } from '../adapters/model-choice.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { dateInBerlin,shiftDay } from './values.ts'
import { listReplies,replyById,decideReply,saveSuggestions,replyContract,replyPrompt } from './reply-mail.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { finishAppointmentChange,pendingTripBlocks,queueAppointmentChange,syncApprovedAppointment } from './google-appointment.ts'
import { refreshInbox,planRefreshedInbox,readInboxFeed } from './refresh-inbox.ts'
import { scanInbox,decideInbox,inboxProposal,inboxWindows,clothingDemoMail,mailDemoFixtures,readGmailPage } from './inbox.ts'
import { classifyMail,inboxLabelNames,mailCategoryNames,type MailClassificationCategory } from '../../agents/lifepilot/tools/classify-mail.ts'
import { availability,validateFreeQuery } from './availability.ts'
import { body,confirmLocalChange,field,id,localInstant,next,reply,type Call } from './http-input.ts'
import { google,scanningInbox,setScanningInbox,store } from './live.ts'
import { queueOrderPhotos,refreshAttentionFeed,refreshReturnDeadlines,runAutomaticMailSync,setSuggestingReply,suggestingReply } from './service-mail.ts'
import { loadClothingPhotos } from './service-outfits.ts'
import { googleConflicts,macCalendar } from './service-calendar.ts'

/** Posteingang, Bestellungen, Mac- und Google-Kalender. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function mailRoutes({ path, method, url, req, res, client }: Call) {
  if (path==='/api/inbox/finance' && method==='GET') {
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    return reply(res,200,account ? pendingMailFinances(store,acceptance ? account : mailAccountKey(account),false) : [])
  }
  if (path==='/api/inbox/paypal' && method==='GET') {
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    return reply(res,200,account ? paypalOverview(store,acceptance ? account : mailAccountKey(account),financeMonth(url.searchParams.get('month'))) : [])
  }
  if (path==='/api/inbox/paypal' && method==='POST') {
    const {entry,assign,confirm}=await body(req,['entry','assign','confirm'])
    confirmLocalChange(confirm)
    if(typeof assign!=='boolean') throw new Problem(400,'Wähle Zuordnen oder Nicht beachten.')
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    if(!account) throw new Problem(409,'Gmail ist nicht verbunden.')
    return reply(res,200,decidePayPal(store,acceptance ? account : mailAccountKey(account),id(entry),assign))
  }
  if (path==='/api/inbox/finance/bulk' && method==='POST') {
    const {proposals,confirm}=await body(req,['proposals','confirm'],180_000)
    confirmLocalChange(confirm)
    if(!Array.isArray(proposals)||proposals.length<1||proposals.length>100)throw new Problem(400,'Wähle bis zu 100 offene Finanzvorschläge.')
    const selected=new Map(proposals.map(value=>{
      if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.expected!=='string')throw new Problem(400,'Ungültiger Finanzvorschlag.')
      return [id(value.id),value.expected] as const
    }))
    if(selected.size!==proposals.length)throw new Problem(400,'Ein Finanzvorschlag wurde doppelt ausgewählt.')
    const address=acceptance?'fixture':await confirmedMailAccount(google)
    if(!address)throw new Problem(409,'Gmail ist nicht verbunden.')
    const account=acceptance?address:mailAccountKey(address)
    const current=new Map(pendingMailFinances(store,account,false).map(({id,...draft})=>[id,draft]))
    const accepted:string[]=[]
    const failed:{id:string,reason:string}[]=[]
    for(const [id,expected] of selected){
      const draft=current.get(id)
      if(!draft||JSON.stringify(draft)!==expected){
        failed.push({id,reason:'Der Vorschlag hat sich geändert. Prüfe ihn erneut.'})
        continue
      }
      try{
        decideMailFinance(store,account,id,true,draft)
        accepted.push(id)
      }catch(cause){
        failed.push({id,reason:cause instanceof Problem?cause.message:'Übernahme fehlgeschlagen.'})
      }
    }
    return reply(res,200,{accepted,failed})
  }
  if (path==='/api/inbox/finance' && method==='POST') {
    const {proposal,approved,draft,confirm}=await body(req,['proposal','approved','draft','confirm'])
    confirmLocalChange(confirm)
    if(typeof approved!=='boolean') throw new Problem(400,'Wähle Ja oder Nein.')
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    if(!account) throw new Problem(409,'Gmail ist nicht verbunden.')
    return reply(res,200,decideMailFinance(store,acceptance ? account : mailAccountKey(account),id(proposal),approved,draft))
  }
  if (path==='/api/inbox/categorization' && method==='GET') {
    const row=store.db.prepare('SELECT before_epoch FROM gmail_categorization WHERE singleton=1').get()
    return reply(res,200,{enabled:!acceptance && Boolean(row),backlog:Boolean(row?.before_epoch)})
  }
  if (path==='/api/inbox/categorization' && method==='POST') {
    if(acceptance) throw new Problem(403,'Gmail steht im Testprofil nicht zur Verfügung.')
    const {address,afterEpoch,confirm}=await body(req,['address','afterEpoch','confirm'])
    confirmLocalChange(confirm)
    await enableMailCategorization(store,google,field(address,320),afterEpoch)
    void runAutomaticMailSync()
    return reply(res,200,{enabled:true})
  }
  if (path === '/api/inbox/trash' && method === 'POST') {
    const { message, account, confirm } = await body(req, ['message','account','confirm'])
    confirmLocalChange(confirm)
    if (acceptance) throw new Problem(403, 'Der Gmail-Papierkorb ist im Testprofil gesperrt.')
    const address = await confirmedMailAccount(google)
    if (!address || mailAccountKey(address) !== account) throw new Problem(409, 'Das Gmail-Konto hat sich geändert. Aktualisiere den Posteingang.')
    await google.trashInboxMessage(mailAccountKey(address), message)
    return reply(res, 200, { ok:true })
  }
  if (path === '/api/inbox/label' && method === 'POST') {
    const { message, account, label, confirm } = await body(req, ['message','account','label','confirm'])
    confirmLocalChange(confirm)
    if (typeof message !== 'string' || !/^[\w.-]{1,128}$/u.test(message)) throw new Problem(400, 'Ungültige Mail.')
    if (label !== '' && (typeof label !== 'string' || !Object.hasOwn(inboxLabelNames, label))) throw new Problem(400, 'Unbekannte Kategorie.')
    let key = 'fixture'
    if (!acceptance) {
      const address = await confirmedMailAccount(google)
      if (!address || mailAccountKey(address) !== account) throw new Problem(409, 'Das Gmail-Konto hat sich geändert. Aktualisiere den Posteingang.')
      key = mailAccountKey(address)
    }
    if (label === '') store.db.prepare('DELETE FROM mail_label_overrides WHERE account=? AND message_id=?').run(key, message)
    else store.db.prepare('INSERT INTO mail_label_overrides (account,message_id,label,changed_at) VALUES (?,?,?,?) ON CONFLICT(account,message_id) DO UPDATE SET label=excluded.label,changed_at=excluded.changed_at')
      .run(key, message, label, new Date().toISOString())
    return reply(res, 200, { ok: true })
  }
  if (path==='/api/inbox/feed' && method==='GET') return reply(res,200,await readInboxFeed(google,acceptance,store,false))
  if (path==='/api/inbox/feed' && method==='POST') {
    const {confirm}=await body(req,['confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,await refreshAttentionFeed())
  }
  if (path==='/api/clothing-orders/refresh' && method==='POST') {
    const {confirm,month}=await body(req,['confirm','month'])
    confirmLocalChange(confirm)
    if(scanningInbox) throw new Problem(409,'Ein Mail-Abgleich läuft bereits. Versuche es gleich erneut.')
    const selected=month===undefined ? dateInBerlin().slice(0,7) : financeMonth(month)
    const start=selected+'-01'
    const end=shiftDay(selected+'-28',4).slice(0,7)+'-01'
    const from=Math.floor(Date.parse(berlinInstant(start+'T00:00'))/1000)-1
    const through=Math.min(Math.ceil(Date.now()/1000),Math.floor(Date.parse(berlinInstant(end+'T00:00'))/1000))
    setScanningInbox(true)
    try {
      const row=store.db.prepare('SELECT account FROM gmail_categorization WHERE singleton=1').get()
      const result=acceptance ? {account:'fixture',mails:clothingDemoMail,limited:false} :
        await google.searchOrderMails(from,through,typeof row?.account==='string' ? row.account : undefined)
      const changed=scanClothingOrders(store,result.mails,result.account)
      refreshReturnDeadlines()
      queueOrderPhotos()
      return reply(res,200,{checked:result.mails.length,changed,limited:result.limited})
    } finally {setScanningInbox(false)}
  }
  if (path==='/api/clothing-orders/finance' && method==='POST') {
    const {order,kind,date,cents,confirm}=await body(req,['order','kind','date','cents','confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,bookOrderFinance(store,id(order),kind,date,cents))
  }
  if (path==='/api/clothing-orders' && method==='GET') {
    const month=url.searchParams.get('month'), focus=url.searchParams.get('focus')
    refreshReturnDeadlines()
    return reply(res,200,clothingOrders(store,month===null?undefined:financeMonth(month),focus===null?undefined:id(focus)))
  }
  if (path==='/api/model-provider' && method==='POST') {
    const {provider,confirm}=await body(req,['provider','confirm'])
    confirmLocalChange(confirm)
    if(acceptance)throw new Problem(403,'Im Testprofil bleibt der Modellanbieter fest.')
    try{return reply(res,200,{provider:setModelProvider(provider)})}catch{throw new Problem(400,'Wähle ChatGPT oder Claude.')}
  }
  if (path==='/api/model-area' && method==='POST') {
    const {area,model,confirm}=await body(req,['area','model','confirm'])
    confirmLocalChange(confirm)
    if(acceptance)throw new Problem(403,'Im Testprofil bleibt der Modellanbieter fest.')
    try{return reply(res,200,{choice:setAreaModel(area,model)})}catch{throw new Problem(400,'Wähle einen Bereich und ein Modell aus der Liste.')}
  }
  if (path==='/api/clothing-orders/change' && method==='POST') {
    const {order,item,action,value,confirm}=await body(req,['order','item','action','value','confirm'])
    confirmLocalChange(confirm)
    const result=changeClothingOrder(store,id(order),action,item===undefined?undefined:id(item),value)
    if(action==='kept') queueOrderPhotos(result.id)
    return reply(res,200,result)
  }
  if (path==='/api/clothing-orders/photos' && method==='POST') {
    const {order,confirm}=await body(req,['order','confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,await loadClothingPhotos(id(order)))
  }
  if (path === '/api/replies' && method === 'GET') return reply(res, 200, { items: listReplies(store), model: Boolean(cloudModel) && !acceptance })
  if (path === '/api/replies/decision' && method === 'POST') {
    const input = await body(req, ['id', 'decision', 'confirm'])
    confirmLocalChange(input.confirm)
    return reply(res, 200, decideReply(store, input.id, input.decision))
  }
  if (path === '/api/replies/suggest' && method === 'POST') {
    if (req.headers['x-lifepilot-confirm'] !== 'reply-model') throw new Problem(403, 'Bestätige die Antwortvorschläge.')
    if (!cloudModel || acceptance) throw new Problem(423, 'Dafür braucht LifePilot den freigegebenen privaten Chat.')
    const input = await body(req, ['id'])
    const item = replyById(store, input.id)
    if (suggestingReply) throw new Problem(409, 'Antwortvorschläge werden bereits erstellt.')
    setSuggestingReply(true)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 90_000)
    try {
      const outcome = await runStructuredCodex(replyPrompt(item), replyContract, controller.signal, raw => raw, undefined, { area: 'feed' })
      if (!outcome.result) throw new Problem(502, outcome.error ?? 'Das Modell hat nicht geantwortet.')
      return reply(res, 200, { id: item.id, suggestions: saveSuggestions(store, item.id, outcome.result) })
    } finally { clearTimeout(timer); setSuggestingReply(false) }
  }
  if (path === '/api/inbox' && method === 'GET') return reply(res, 200, await inboxWithLectureTargets(store,acceptance?undefined:google))
  if (path === '/api/inbox/refresh' && method === 'POST') {
    const { confirm, restart, deep } = await body(req, ['confirm','restart','deep'])
    confirmLocalChange(confirm)
    if (restart !== undefined && typeof restart !== 'boolean') throw new Problem(400, 'Ungültiger Synchronisierungsmodus.')
    if (scanningInbox) throw new Problem(409, 'Ein Mail-Durchlauf läuft bereits.')
    setScanningInbox(true)
    try {
      const result = await refreshInbox(store, google, acceptance, restart === true, deep === true)
      return reply(res, 200, { ...result, ...await planRefreshedInbox(store, google, acceptance) })
    } finally { setScanningInbox(false) }
  }
  if (path === '/api/inbox/scan' && method === 'POST') {
    const { confirm, restart } = await body(req, ['confirm', 'restart'])
    confirmLocalChange(confirm)
    if (restart !== undefined && typeof restart !== 'boolean') throw new Problem(400, 'Ungültiger Synchronisierungsmodus.')
    if (scanningInbox) throw new Problem(409, 'Ein Mail-Durchlauf läuft bereits.')
    setScanningInbox(true)
    try {
      if (acceptance) return reply(res, 200, { ...scanInbox(store, mailDemoFixtures), limited: false, classified: mailDemoFixtures.map(classifyMail) })
      const gmail = await google.recentInbox(account => readGmailPage(store, account), restart === true)
      return reply(res, 200, { ...scanInbox(store, gmail.mails, gmail), limited: Boolean(gmail.next), classified: gmail.mails.map(classifyMail) })
    } finally { setScanningInbox(false) }
  }
  if (path === '/api/inbox/decision' && method === 'POST') {
    const values = await body(req, ['proposal', 'decision', 'confirm', 'slot', 'lectureTarget', 'overlapToken', 'replaceLecture'])
    confirmLocalChange(values.confirm)
    if (values.decision !== 'accept' && values.decision !== 'deny') throw new Problem(400, 'Ungültige Entscheidung.')
    const proposal = id(values.proposal)
    const existing=inboxProposal(store,proposal)
    if(values.decision==='accept'&&existing?.lectureCancellation){
      await approveLectureCancellation(store,acceptance?undefined:google,existing,values.lectureTarget,client)
      return reply(res,200,{id:proposal,state:'accepted'})
    }
    if (values.decision === 'deny') {
      if (values.slot !== undefined || values.replaceLecture !== undefined) throw new Problem(400, 'Ungültiger Zeitblock.')
      return reply(res, 200, decideInbox(store, proposal, 'deny', client))
    }
    let slot: Awaited<ReturnType<typeof planRefreshedInbox>>['plans'][number] | undefined
    if (values.slot !== undefined) {
      if (typeof values.slot !== 'string') throw new Problem(400, 'Ungültiger Zeitblock.')
      const { plans } = await planRefreshedInbox(store, google, acceptance)
      slot = plans.find(plan => plan.id === proposal && plan.at === values.slot)
      if (!slot) throw new Problem(409, 'Zeitfenster inzwischen nicht verfügbar. Aktualisiere die Übersicht.')
    }
    // „Vorlesung ersetzen“: der angezeigte reguläre Termin zählt nicht als Überschneidung und wird entfernt.
    if (values.replaceLecture !== undefined && !existing) throw new Problem(404, 'Der Terminvorschlag ist nicht vorhanden.')
    const lectureGoogle = acceptance ? undefined : google
    const replaced = values.replaceLecture === undefined ? undefined : await replacementTarget(store, lectureGoogle, existing!, values.replaceLecture)
    const windows = inboxWindows(store, proposal, slot).map(window => ({ ...window, exclude: replaced?.local?.slot ?? undefined }))
    if (windows.some(window => window.at <= new Date().toISOString())) throw new Problem(409, 'Dieser Termin liegt bereits in der Vergangenheit.')
    const checked = await googleConflicts(windows)
    const external = checked && { ...checked, windows: checked.windows.filter(window => window.id !== replaced?.google?.id) }
    const confirmationKey = JSON.stringify(['inbox', proposal, client, windows, replaced ?? null])
    const calendarConfirmation = store.calendarConfirmations.check(confirmationKey, windows, values.overlapToken, external)
    if (calendarConfirmation) return reply(res, 200, { calendarConfirmation })
    if (replaced) await removeReplacedLecture(store, lectureGoogle, replaced, existing!.event!.date, client)
    const decided = decideInbox(store, proposal, 'accept', client, slot, windows.length > 0)
    store.calendarConfirmations.finish(confirmationKey)
    return reply(res, 200, decided)
  }
  if (path.startsWith('/api/mac-calendar/')) {
    if (acceptance || method !== 'POST') throw new Problem(403, 'Der Mac-Kalender ist nur im Hauptprofil verfügbar.')
    if (path === '/api/mac-calendar/list') {
      const { confirm } = await body(req, ['confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await macCalendar.calendars())
    }
    if (path === '/api/mac-calendar/free-windows') {
      const { confirm, date, days, start, end, minutes } = await body(req, ['confirm', 'date', 'days', 'start', 'end', 'minutes'])
      confirmLocalChange(confirm)
      const query = validateFreeQuery({ date: field(date, 10), start: field(start, 5), end: field(end, 5),
        days: typeof days === 'number' ? days : 0, minutes: typeof minutes === 'number' ? minutes : 0 })
      const busy = nightbot || audit ? [] : await macCalendar.occupied(berlinInstant(query.date + 'T00:00'),
        berlinInstant(shiftDay(query.date, query.days) + 'T00:00'))
      return reply(res, 200, availability(store.workspace, query, Date.now(), busy, planningSettings(store)))
    }
    if (path === '/api/mac-calendar/preview') {
      const { slot, calendar } = await body(req, ['slot', 'calendar'])
      return reply(res, 200, macCalendar.preview(store, id(slot), calendar === undefined ? undefined : field(calendar, 256)))
    }
    if (path === '/api/mac-calendar/approve') {
      const { approval, confirm } = await body(req, ['approval', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await macCalendar.approve(store, id(approval)))
    }
    throw new Problem(403, 'Diese Kalenderaktion ist nicht verfügbar.')
  }
  if (path.startsWith('/api/google/')) {
    if (acceptance) throw new Problem(403, 'Google ist nur im Hauptprofil verfügbar.')
    if (method === 'GET' && path === '/api/google/account') return reply(res, 200, { gmail: await google.mailboxAddress() })
    if (method === 'GET' && path === '/api/google/status') return reply(res, 200, google.status())
    if (method === 'GET' && path === '/api/google/trips') return reply(res, 200, pendingTripBlocks(store))
    if (method === 'POST' && path === '/api/google/sync-appointment') {
      const { run, confirm } = await body(req, ['run', 'confirm'])
      confirmLocalChange(confirm)
      const key = id(run)
      if (!await finishAppointmentChange(store, google, key)) await syncApprovedAppointment(store, google, key)
      return reply(res, 200, store.present(store.run(key)))
    }
    if (method === 'POST' && path === '/api/google/appointment-change') {
      const { run, operation, title, start, minutes, confirm } = await body(req, ['run', 'operation', 'title', 'start', 'minutes', 'confirm'])
      confirmLocalChange(confirm)
      if (!google.status().some(item => item.service === 'calendar-test' && item.connected)) throw new Problem(409,'Verbinde zuerst Google Kalender.')
      const key = id(run)
      if (operation === 'remove') queueAppointmentChange(store,key,client,null)
      else if (operation === 'update' && typeof start === 'string' && typeof minutes === 'number' && Number.isInteger(minutes) && minutes>=5 && minutes<=480) {
        const at=localInstant(start)
        if (Date.parse(at)<=Date.now()) throw new Problem(400,'Wähle einen zukünftigen Termin.')
        queueAppointmentChange(store,key,client,{title:field(title,120),start:at,end:new Date(Date.parse(at)+minutes*60000).toISOString(),day:start.slice(0,10)})
      } else throw new Problem(400,'Ungültige Terminänderung.')
      try { await finishAppointmentChange(store,google,key) } catch { /* The confirmed change stays queued for a retry. */ }
      return reply(res,200,store.present(store.run(key)))
    }
    if (method === 'POST' && path === '/api/google/calendar-test') {
      const { start, confirm } = await body(req, ['start', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof start !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) throw new Problem(400, 'Gib eine Berliner Ortszeit an.')
      let instant: string
      try { instant = berlinInstant(start) } catch { throw new Problem(400, 'Ungültige Berliner Ortszeit.') }
      const at = Date.parse(instant)
      if (at <= Date.now() || at > Date.now() + 30 * 86400_000) throw new Problem(400, 'Wähle einen Zeitpunkt in den nächsten 30 Tagen.')
      return reply(res, 200, await google.calendarTest(instant, new Date(at + 15 * 60_000).toISOString(),
        () => store.db.prepare('SELECT calendar_id FROM google_calendar_test WHERE singleton=1').get()?.calendar_id as string | undefined,
        calendar => { store.db.prepare('INSERT OR REPLACE INTO google_calendar_test VALUES (1,?)').run(calendar) }))
    }
    if (method === 'POST' && path === '/api/google/gmail-label') {
      const { message, category, confirm } = await body(req, ['message', 'category', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof category !== 'string' || !Object.hasOwn(mailCategoryNames, category)) throw new Problem(400, 'Ungültige Mailkategorie.')
      return reply(res, 200, await google.gmailSortTest(message, category as MailClassificationCategory))
    }
    if (method === 'POST' && path === '/api/google/gmail-sort-test') {
      const { message, confirm } = await body(req, ['message', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await google.gmailSortTest(message))
    }
    if (method === 'POST' && path === '/api/google/calendar') {
      const { days, confirm } = await body(req, ['days', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof days !== 'number') throw new Problem(400, 'Gib eine Anzahl von Tagen an.')
      return reply(res, 200, await google.calendar(days))
    }
    if (method === 'POST' && path === '/api/google/gmail') {
      const { limit, confirm } = await body(req, ['limit', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof limit !== 'number') throw new Problem(400, 'Gib eine Anzahl von Nachrichten an.')
      return reply(res, 200, await google.gmail(limit))
    }
    if (method === 'POST' && path === '/api/google/mail-search') {
      const { category, confirm } = await body(req, ['category', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await google.gmail(10, field(category, 16)))
    }
    if (method === 'POST' && path === '/api/google/mail-content') {
      const { message, confirm } = await body(req, ['message', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await google.mailContent(message))
    }
    if (method === 'POST' && path === '/api/google/check') {
      await body(req, [])
      return reply(res, 200, await google.check())
    }
    if (method === 'POST' && path === '/api/google/configure') {
      const { service, credentials, confirm } = await body(req, ['service', 'credentials', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, google.configure(googleService(service), credentials))
    }
    if (method === 'POST' && (path === '/api/google/connect' || path === '/api/google/disconnect')) {
      const { service, confirm } = await body(req, ['service', 'confirm'])
      confirmLocalChange(confirm)
      const selected=googleService(service)
      if(path.endsWith('/disconnect'))return reply(res,200,google.disconnect(selected))
      const account=selected==='calendar-write'?await google.mailboxAddress():undefined
      if(selected==='calendar-write'&&!account)throw new Problem(409,'Verbinde zuerst das Gmail-Hauptkonto.')
      return reply(res,200,google.begin(selected,account))
    }
    throw new Problem(403, 'Diese Google-Aktion ist nicht verfügbar.')
  }
  return next
}
