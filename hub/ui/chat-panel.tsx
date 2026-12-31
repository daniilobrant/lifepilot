import type { BatchResult } from './bulk-approval.tsx'
import type { RefObject, Dispatch, SetStateAction, JSX } from 'react'
import { ChatPhrases } from './travel-extras.tsx'
import { Icon } from './icon.tsx'
import { PartsCard,type ChatCardActions,type Part } from './chat-card.tsx'
import { type ProjectPlan,type ProjectWork } from '../runtime/project-types.ts'
import type { CalendarConfirmation } from '../runtime/calendar-conflicts.ts'
import { pageQuestions,starterGroups } from './chat-suggestions.ts'
import { money } from '../runtime/finance-types.ts'
import type { TripChangeResult } from '../runtime/trip-types.ts'
import { type FormEvent } from 'react'
import { Dictation } from './dictation.tsx'
import { TaskList,displayTime } from './workspace.tsx'
import type { TaskRow } from '../runtime/workspace.ts'
import type { InboxRefresh } from '../runtime/refresh-inbox.ts'
import type { FreePlan } from '../runtime/availability.ts'
import { type SourceNote } from '../runtime/source-note.ts'
import { api } from './server-api.ts'
import { type Page } from './pages.ts'
import { type Run,type Snapshot } from './app-types.ts'
import { Loading,clockFormat,formatDate } from './common.tsx'
import { RunDetail } from './run-detail.tsx'

type Props = {
  activeReply: { id: string; turn: number; } | null
  answerPart: (run: Run, text: string) => Promise<void>
  answerTripChange: (run: Run, offer: string, approved: boolean) => Promise<boolean>
  approvePilotProposals: (items: readonly { id: string; title: string; approval: string; }[]) => Promise<BatchResult>
  askPilot: (text: string) => void
  askTripChange: (run: Run, tripId?: string) => Promise<void>
  attachmentInput: RefObject<HTMLInputElement | null>
  busy: boolean
  canChat: boolean
  cardActions: ChatCardActions
  chatAppointment: TaskRow | undefined
  chooseReply: (run: Run) => void
  composer: RefObject<HTMLTextAreaElement | null>
  composerError: string | undefined
  currentTripChange: TripChangeResult | undefined
  dictationStop: number
  doc: SourceNote | undefined
  docError: string
  earlier: Run[]
  executeChatSkill: (run: Run) => Promise<void>
  focus: Run | undefined
  goProjectWork: (work: ProjectWork) => void
  groceryImageInput: RefObject<HTMLInputElement | null>
  group: Run[]
  inboxBatch: InboxRefresh | undefined
  inboxShortcut: boolean
  input: string
  mayReply: boolean | null | undefined
  mutate: <T>(path: string, payload: object) => Promise<(T & { calendarConfirmation?: CalendarConfirmation; }) | undefined>
  offline: string
  openFromPilot: (name: Page) => void
  openTask: (id: string, schedule?: boolean) => void
  page: Page
  partOf: (run: Run) => Pick<Part, "title" | "detail" | "state">
  pendingAdoptions: { id: string; title: string; approval: string; }[]
  projectReview: ProjectPlan | undefined
  readingFile: boolean
  readyAnswer: boolean
  refreshFeedback: JSX.Element
  refreshingInbox: boolean
  removeDocument: () => void
  resetConversation: () => void
  runError: string | undefined
  runInboxRefresh: (restart?: boolean, deep?: boolean) => Promise<void>
  selectDocument: (file: File) => Promise<void>
  selectGroceryImage: (file: File) => Promise<void>
  sessionExpired: boolean
  setInput: Dispatch<SetStateAction<string>>
  setNewConversation: Dispatch<SetStateAction<boolean>>
  setReplyTo: Dispatch<SetStateAction<{ id: string; turn: number; } | null>>
  setSynthetic: Dispatch<SetStateAction<boolean>>
  setTripChange: Dispatch<SetStateAction<{ run: string; turn: number; result: TripChangeResult; } | undefined>>
  show: (id: string) => void
  skillBusy: boolean
  skillResult: { run: string; turn: number; deadlines?: TaskRow[]; planning?: FreePlan & { calendar: boolean; }; orders?: { checked: number; changed: number; limited: boolean; }; error?: string; } | undefined
  snapshot: Snapshot | null
  submit: (event: FormEvent) => Promise<void>
  synthetic: boolean
  togglePilot: (open: boolean) => void
  useQuickReply: (text: string, send?: boolean) => void
  waitingForChat: boolean | undefined
}
/** Pilot-Chat am rechten Rand. */
export function ChatPanel({ activeReply, answerPart, answerTripChange, approvePilotProposals, askPilot, askTripChange, attachmentInput, busy, canChat, cardActions, chatAppointment, chooseReply, composer, composerError, currentTripChange, dictationStop, doc, docError, earlier, executeChatSkill, focus, goProjectWork, groceryImageInput, group, inboxBatch, inboxShortcut, input, mayReply, mutate, offline, openFromPilot, openTask, page, partOf, pendingAdoptions, projectReview, readingFile, readyAnswer, refreshFeedback, refreshingInbox, removeDocument, resetConversation, runError, runInboxRefresh, selectDocument, selectGroceryImage, sessionExpired, setInput, setNewConversation, setReplyTo, setSynthetic, setTripChange, show, skillBusy, skillResult, snapshot, submit, synthetic, togglePilot, useQuickReply, waitingForChat }: Props) {
  return <aside className="chat" id="agent-chat" tabIndex={-1} aria-label="LifePilot Chat">
      <header className="chat-head"><span className="mark pilot-mark" aria-hidden>P</span><div><strong>Pilot</strong><small>Dein Assistent</small></div>
          <a className="layout-jump" href="#main-content">Zum Inhalt</a>
          <button type="button" className="quiet" onClick={()=>{resetConversation();requestAnimationFrame(()=>composer.current?.focus())}}>Neuer Chat</button>
          <button type="button" className="icon-button close-button pilot-close" aria-label="Pilot einklappen" title="Pilot einklappen" onClick={()=>togglePilot(false)}><Icon name="panel"/></button>
      </header>
      <div className="conversation" aria-live="polite">
        {snapshot?.chatMode==='disabled' ? <div className="actions">
          <button type="button" disabled={refreshingInbox || !!offline} onClick={() => void runInboxRefresh()}>E-Mail-Verlauf prüfen</button>
          {inboxBatch ? <button type="button" onClick={() => { openFromPilot('Posteingang') }}>Vorschläge öffnen</button> : null}
        </div> : null}
        {refreshFeedback}
        {sessionExpired ? <div className="approval" role="status">Die Sitzung ist abgelaufen. Öffne LifePilot erneut mit dem Test-Starter oder prüfe die Verbindung auf Start.</div> : null}
        {earlier.length>0&&<details className="history-note"><summary>Vorherige Nachrichten in diesem Chat</summary>
          {earlier.map(run=><div key={run.id}><p>{run.input}</p>{run.result?.summary&&<p>{run.result.summary}</p>}</div>)}
        </details>}
        {projectReview?.step?<button type="button" onClick={()=>goProjectWork({title:projectReview.step!,date:projectReview.date??undefined})}>Freie Zeit finden</button>:null}
        {focus?.parent_run&&<button type="button" className="quiet" onClick={()=>show(focus.parent_run!)}>Alle Aufträge dieser Nachricht</button>}
        {focus ? <RunDetail key={focus.id+':'+focus.turn} compact auditDetails={false} cardActions={cardActions} grouped={false} onQuickReply={activeReply && canChat ? useQuickReply : undefined} onFollowUp={canChat&&mayReply&&focus.turn<24&&!activeReply?askPilot:undefined} onOtherReply={activeReply && canChat ? () => composer.current?.focus() : undefined} googleWrite={!!snapshot?.googleAppointmentWrite} modelName={snapshot?.modelName ?? 'Codex'} run={focus} busy={busy || !!offline} mutate={mutate}
          onRecipeRefine={canChat&&mayReply&&focus.turn<24?ingredient=>{
            chooseReply(focus)
            setInput('Verwende als Zutat: '+ingredient+'.')
          }:undefined} actionError={runError} onReply={
          canChat && mayReply && focus.turn < 24 && !activeReply ? () => chooseReply(focus) : undefined
        } /> :
          canChat ? <><p className="empty">Frag mich etwas oder gib mir eine Aufgabe.</p>
            <div className="chat-starters" role="group" aria-label="Startfragen"><div className="actions chat-quick-replies">{(pageQuestions[page]??pageQuestions.Start!).map(text=><button type="button" className="chat-starter" disabled={busy||!!offline} key={text} onClick={()=>askPilot(text)}>{text}</button>)}</div>
              <details className="chat-more"><summary>Mehr Fragen</summary>{starterGroups.map(group=><div key={group.title}><small>{group.title}</small><div className="actions chat-quick-replies">{group.items.map(text=><button type="button" className="chat-starter" disabled={busy||!!offline} key={text} onClick={()=>askPilot(text)}>{text}</button>)}</div></div>)}</details></div></> : null}
        {focus?.result?.skill==='outfit' && focus.result.skillData && 'fragrances' in focus.result.skillData &&
          !focus.result.questions.length && ['review','accepted'].includes(focus.state) ? <section className="approval" aria-label="Duftaufnahme">
            <ul>{focus.result.skillData.fragrances.map(name=><li key={name}>{name}</li>)}</ul>
            <button type="button" className="primary" disabled={skillBusy}
              onClick={()=>void executeChatSkill(focus)}>Duftsammlung ergänzen</button>
          </section>:null}
        {focus?.result?.skill === 'inbox_refresh' && focus.state === 'review' ? <button className="primary" type="button"
          disabled={refreshingInbox || !!offline} onClick={() => void runInboxRefresh()}>Vorgeschlagenen E-Mail-Durchlauf starten</button> : null}
        {group.length>0&&<PartsCard key={focus!.id} disabled={busy||!!offline} parts={group.map((run):Part=>({id:run.id,...partOf(run),
          body:<RunDetail key={run.id+':'+run.turn} grouped compact auditDetails={false} run={run} mutate={mutate} busy={busy||!!offline} cardActions={cardActions}
            onQuickReply={canChat&&run.state==='review'&&run.result?.questions.length&&run.turn<24?text=>void answerPart(run,text):undefined}
            onOtherReply={canChat?()=>chooseReply(run):undefined} modelName={snapshot?.modelName??'Claude'} googleWrite={!!snapshot?.googleAppointmentWrite}/>}))}
          adopt={()=>approvePilotProposals(pendingAdoptions.filter(item=>group.some(run=>run.id===item.id)))}/>}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'deadline_guardian' && (snapshot?.acceptance || skillResult?.error) ? <button type="button" className="primary"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Offene Fristen anzeigen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'smart_planning' && focus.result.skillData && (snapshot?.acceptance || skillResult?.error) ? <button type="button" className="primary"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Freie Zeitfenster berechnen</button> : null}
        {focus && !currentTripChange && !skillBusy && ['review','accepted'].includes(focus.state) && focus.result?.skill==='travel' && !focus.result.questions.length &&
          focus.result.skillData && 'intent' in focus.result.skillData && focus.result.skillData.intent==='change' ? <button type="button" className="primary"
          onClick={()=>void executeChatSkill(focus)}>Änderung anzeigen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill==='travel' && focus.result.skillData && 'intent' in focus.result.skillData && focus.result.skillData.intent==='phrases' && focus.result.skillData.brief
          ? <ChatPhrases key={'phrases:'+focus.id+':'+focus.turn} api={api} run={focus.id} plan={focus.result.skillData}/> : null}
        {focus && currentTripChange ? <div className="approval" aria-live="polite">
          {'offer' in currentTripChange ? <>
            {currentTripChange.offer.note ? <p className="hint">{currentTripChange.offer.note}</p> : null}
            {currentTripChange.offer.action==='remove' ? <>
              <p>{currentTripChange.offer.activities.length>1 ? 'Diese Tagespunkte' : 'Diesen Tagespunkt'} vom {formatDate(currentTripChange.offer.from)} löschen?</p>
              <ul className="trip-change-list">{currentTripChange.offer.activities.map(text=><li key={text}>{text}</li>)}</ul>
            </> : currentTripChange.offer.action==='edit' ? <>
              <p>Tagespunkt am {formatDate(currentTripChange.offer.from)} so ändern?</p>
              <ul className="trip-change-list trip-change-edit">{(currentTripChange.offer.changes ?? []).map(change=><li key={change.before}>
                <del>{change.before}</del><ins>{change.after}</ins></li>)}</ul>
            </> : currentTripChange.offer.title ? <p>Den Titel vom {formatDate(currentTripChange.offer.to)} in „{currentTripChange.offer.title}“ ändern? Bisher: „{currentTripChange.offer.activity}“</p> : <>
            <p>{(currentTripChange.offer.activities ?? [currentTripChange.offer.activity]).length>1 ? 'Diese Tagespunkte' : 'Diesen Tagespunkt'} in {currentTripChange.offer.destination} vom {formatDate(currentTripChange.offer.from)} auf {formatDate(currentTripChange.offer.to)}{currentTripChange.offer.period ? ' ('+currentTripChange.offer.period+')' : ''} legen?</p>
            <ul className="trip-change-list">{(currentTripChange.offer.activities ?? [currentTripChange.offer.activity]).map(text=><li key={text}>{text}</li>)}</ul>
            <p className="hint">Die Titel der betroffenen Tage passt Pilot danach an.</p></>}
            <div className="actions">
              <button type="button" className="primary" disabled={skillBusy} onClick={()=>void answerTripChange(focus,currentTripChange.offer.id,true)}>Ja</button>
              <button type="button" disabled={skillBusy} onClick={()=>void answerTripChange(focus,currentTripChange.offer.id,false)}>Nein</button>
            </div>
          </> : 'choices' in currentTripChange ? <>
            <p>Welche Reise meinst du?</p>
            <div className="actions">{currentTripChange.choices.map(entry=><button type="button" key={entry.id} disabled={skillBusy}
              onClick={()=>void askTripChange(focus,entry.id).catch(cause=>setTripChange({run:focus.id,turn:focus.turn,
                result:{message:cause instanceof Error ? cause.message : 'Die Reise konnte nicht geöffnet werden.'}}))}>
              {entry.destination} · {formatDate(entry.start)}</button>)}</div>
          </> : <p>{currentTripChange.message}</p>}
        </div> : null}
        {focus?.state==='accepted'&&focus.groceryChange?.write==='receipt'&&focus.groceryChange.totalCents ? <button className="quiet" type="button"
          onClick={()=>{setReplyTo(null);setNewConversation(true);setInput('Erfasse den bestätigten Bonbetrag '+money(focus.groceryChange!.totalCents!)+' als variable Ausgabe Supermarkteinkauf in Finanzen.')}}>Bonbetrag für Finanzen vorbereiten</button>:null}
        {focus?.result?.skill==='orders' && skillResult?.orders ? <p role="status">{skillResult.orders.checked} Bestellmails geprüft.
          {skillResult.orders.limited ? ' Der Abruf hat sein Limit erreicht.' : ''}</p> : null}
        {focus?.result?.skill==='orders' ? <button className="quiet" type="button" disabled={skillBusy}
          onClick={()=>skillResult?.orders||(focus.result?.skillData&&'orderIntent' in focus.result.skillData) ? openFromPilot('Bestellungstracker') : void executeChatSkill(focus)}>
          {skillResult?.orders||(focus.result?.skillData&&'orderIntent' in focus.result.skillData) ? 'Bestellungstracker öffnen' : 'Bestellungen prüfen'}</button> : null}
        {focus?.result?.skill==='finance' ? <button className="quiet" type="button" onClick={()=>{openFromPilot('Finanzen & Abos')}}>Finanzen &amp; Abos öffnen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill==='travel' && !focus.result.questions.length &&
          !(focus.result.skillData && 'intent' in focus.result.skillData && ['change','phrases'].includes(focus.result.skillData.intent)) ? <button type="button"
          disabled={skillBusy} onClick={()=>void executeChatSkill(focus)}>{focus.result.skillData && 'intent' in focus.result.skillData &&
            focus.result.skillData.intent==='draft' ? 'Reisevorschau öffnen' : 'Urlaubsplaner öffnen'}</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'outfit' &&
          !focus.result.questions.length && !(focus.result.skillData && 'fragrances' in focus.result.skillData) ? <button type="button"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Styling-Studio öffnen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'applications' ? <button type="button"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Bewerbungsmanager öffnen</button> : null}
        {waitingForChat || skillBusy ? <Loading label={focus?.waiting === 'news' ? 'Ich hole neue Meldungen. Das dauert etwa eine Minute …' : 'Pilot arbeitet …'} /> : null}
        {skillResult?.error ? <p role="alert">{skillResult.error}</p> : null}
        {skillResult?.deadlines ? <TaskList tasks={skillResult.deadlines} onSelect={openTask} /> : null}
        {skillResult?.planning ? <div className="note">
          <strong>{skillResult.planning.calendar ? 'Freie Zeiten mit Google-Kalender' : 'Freie Zeiten im lokalen Kalender'}</strong>
          {skillResult.planning.windows.length ? <div className="actions chat-quick-replies">{skillResult.planning.windows.slice(0,6).map(slot =>
            <button type="button" key={slot.at} disabled={busy || waitingForChat} onClick={() => {
              const duration = Math.round((Date.parse(slot.endsAt) - Date.parse(slot.at))/60000)
              useQuickReply(`Nimm für den Termin den ${slot.day} um ${clockFormat.format(new Date(slot.at))} Uhr für ${duration} Minuten.`)
            }}>{displayTime(slot.at)}–{clockFormat.format(new Date(slot.endsAt))}</button>)}</div> : <p>Keine passenden Zeitfenster gefunden.</p>}
        </div> : null}
        {chatAppointment && !snapshot?.acceptance ? <button type="button" onClick={() => {
          openTask(chatAppointment.id)
        }}>Zeitblock für Kalender öffnen</button> : null}
      </div>
      {snapshot ? <form className="composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="input">{activeReply ? 'Antwort im selben Vorgang' : 'Was steht an?'}</label>
        <textarea id="input" ref={composer} placeholder={!canChat ? 'E-Mail-Verlauf prüfen' : activeReply ? 'Schreib deine Antwort …' : 'Schreib Pilot eine Nachricht …'} value={input} onChange={event => { setInput(event.target.value); setSynthetic(false) }}
          onPaste={event => {
            const file = event.clipboardData.files[0]
            if (!file || !canChat || busy || waitingForChat || readingFile || offline) return
            event.preventDefault()
            void selectDocument(file)
          }}
          onKeyDown={event => {
            if ((snapshot.chatMode === 'private' || snapshot.directTestChat) && event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!waitingForChat && !busy && !offline && input.trim()) event.currentTarget.form?.requestSubmit()
            }
          }} required />
        {readingFile ? <Loading label="Anhang wird gelesen …" /> : null}
        {doc ? <div className="composer-attachment"><Icon name="paperclip" /><span>{doc.name}</span>
          <button type="button" className="quiet" aria-label="Anhang entfernen" onClick={removeDocument}>×</button></div> : null}
        {docError ? <p role="alert">{docError} <button type="button" className="quiet" onClick={removeDocument}>Zurücksetzen</button></p> : null}
        {!canChat ? <small>Der persönliche KI-Chat wartet auf seine Freigabe. Der E-Mail-Manager ist verfügbar.</small> :
          snapshot.directTestChat && !doc ? <small>Nur Beispieldaten verwenden.</small> :
          snapshot.acceptance ? <label className="data-check"><input type="checkbox" checked={synthetic} onChange={event => setSynthetic(event.target.checked)} />Nur synthetische Testdaten</label> : null}
        <div className="composer-actions">
          <input ref={attachmentInput} hidden type="file" accept=".txt,.md,.pdf,.png,.jpg,.jpeg" onChange={event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void selectDocument(file)
          }} />
          <button type="button" className="quiet composer-tool" aria-label="Datei oder Bild anhängen" title="Datei oder Bild anhängen"
            disabled={!canChat || busy || waitingForChat || readingFile || !!offline}
            onClick={() => attachmentInput.current?.click()}><Icon name="paperclip" /></button>
          <input ref={groceryImageInput} hidden type="file" accept="image/png,image/jpeg,image/webp,image/heic,.heic,.heif"
            onChange={event=>{
              const file=event.currentTarget.files?.[0]
              event.currentTarget.value=''
              if(file)void selectGroceryImage(file)
            }}/>
          <button type="button" className="quiet composer-tool" aria-label="Vorratsfoto oder Kassenbon scannen"
            title="Vorratsfoto oder Kassenbon scannen" disabled={!canChat || busy || waitingForChat || readingFile || !!offline}
            onClick={()=>groceryImageInput.current?.click()}><Icon name="camera"/></button>
          <Dictation disabled={!canChat || !!offline} stopSignal={dictationStop}
            focus={() => composer.current?.focus()} append={value => {
              setInput(text => (text.trimEnd() + (text.trim() ? ' ' : '') + value))
              setSynthetic(false)
            }} />
          <button className="primary composer-send" aria-label={inboxShortcut ? 'E-Mail-Manager starten' : 'Senden'}
            title={inboxShortcut ? 'E-Mail-Manager starten' : 'Senden'}
            disabled={!input.trim() || busy || waitingForChat || !!offline || readingFile || !!docError ||
              (inboxShortcut ? refreshingInbox : !canChat || snapshot.acceptance && !synthetic && (!snapshot.directTestChat || !!doc) && !readyAnswer)}>
            <span aria-hidden>↑</span>
          </button>
        </div>
        {composerError ? <p role="alert" className="error-text">{composerError}</p> : null}
      </form> : null}
    </aside>
}
