import type { Dispatch, SetStateAction } from 'react'
import { Icon } from './icon.tsx'
import type { AttentionMail } from '../runtime/refresh-inbox.ts'
import { mailCategoryNames } from '../../agents/lifepilot/tools/classify-mail.ts'
import { type Page } from './pages.ts'
import { type InboxFeed } from './app-types.ts'
import { Loading,clockFormat } from './common.tsx'
import { mailDate,mailLabelIcons,shipmentLabels,shownLabel,shownLabelName,shownLabels,type ShownLabel } from './live-inbox.tsx'
import { openGoogleSignIn } from './google-settings.tsx'

type Props = {
  account: string | undefined
  allMessages: AttentionMail[] | undefined
  compact: boolean
  editingMail: string | undefined
  filterLabels: { label: ShownLabel; count: number; }[]
  inboxFeed: InboxFeed | undefined
  inboxFeedError: string
  loadingInboxFeed: boolean
  mailFilter: string
  markSeen: (id: string) => void
  messages: AttentionMail[] | undefined
  navigate: (name: Page) => void
  relabelError: string
  relabelMail: (item: AttentionMail, label: ShownLabel) => Promise<void>
  seenMails: Set<string>
  setEditingMail: Dispatch<SetStateAction<string | undefined>>
  setMailFilter: Dispatch<SetStateAction<string>>
  setRelabelError: Dispatch<SetStateAction<string>>
  setTrashFeedback: Dispatch<SetStateAction<{ text: string; error?: boolean; } | undefined>>
  trashFeedback: { text: string; error?: boolean; } | undefined
  trashInboxMail: (item: AttentionMail, account: string) => Promise<void>
  trashingMail: boolean
}
/** Mailliste im Posteingang, gekürzt auch auf der Startseite. */
export function InboxFeedList({ account, allMessages, compact, editingMail, filterLabels, inboxFeed, inboxFeedError, loadingInboxFeed, mailFilter, markSeen, messages, navigate, relabelError, relabelMail, seenMails, setEditingMail, setMailFilter, setRelabelError, setTrashFeedback, trashFeedback, trashInboxMail, trashingMail }: Props) {
  return <>
      {!compact && trashFeedback ? <p role={trashFeedback.error?'alert':'status'}>{trashFeedback.text}</p> : null}
      {loadingInboxFeed && !inboxFeed ? <Loading label="Gmail wird geladen …" /> : null}
      {inboxFeedError && !inboxFeed && !compact ? <div className="empty-state" role="alert"><Icon name="inbox"/><h2>Gmail ist nicht verbunden</h2><p>{inboxFeedError}</p>
        <button type="button" className="primary" onClick={() => navigate('Einstellungen')}>Verbindung prüfen</button></div> : inboxFeedError ? <p role="alert">Gmail konnte nicht aktualisiert werden. {inboxFeedError}
        {' '}{/Anmeldung/u.test(inboxFeedError) ? <button className="quiet" onClick={() => void openGoogleSignIn('gmail-content').catch(() => navigate('Einstellungen'))}>Gmail neu anmelden</button> : null}
        {' '}<button className="quiet" onClick={() => navigate('Einstellungen')}>Verbindung prüfen</button></p> : null}
      {inboxFeed?.loadedAt ? <small>Zuletzt aktualisiert <time dateTime={inboxFeed.loadedAt}>{clockFormat.format(new Date(inboxFeed.loadedAt))} Uhr</time></small> : null}
      {!compact && inboxFeed?.incomplete ? <p role="status">{inboxFeed.rateLimited ? 'Gmail begrenzt gerade die Anfragen. LifePilot zeigt bereits geladene Mails und versucht es später erneut.' : 'Die letzten 7 Tage konnten noch nicht vollständig geprüft werden.'}</p> : null}
      {filterLabels.length>1 ? <div className="inbox-filter" role="group" aria-label="Nach Kategorie filtern">
        <button type="button" aria-pressed={!mailFilter} onClick={()=>setMailFilter('')}><Icon name="inbox"/><span>Alle</span><small>{allMessages?.length}</small></button>
        {filterLabels.map(({label,count})=><button type="button" key={label} aria-pressed={mailFilter===label} title={shownLabelName(label)}
          onClick={()=>setMailFilter(current=>current===label?'':label)}><Icon name={mailLabelIcons[label]}/><span>{shownLabelName(label)}</span><small>{count}</small></button>)}
      </div> : null}
      {messages?.length ? <ul className="inbox-feed-list">
        {messages.map(item => <li key={item.id} className="inbox-mail" data-label={shownLabel(item.label)} data-important={item.important && !seenMails.has(item.id) ? 'true' : undefined}>
          <details onToggle={event => { if (event.currentTarget.open) markSeen(item.id) }}>
            <summary>
              <span className="inbox-type"><Icon name={mailLabelIcons[item.label]}/></span><span className="inbox-mail-main"><strong>{item.subject}</strong><small className="inbox-sender">{item.from}{item.forwardedBy ? <em> · weitergeleitet</em> : null}</small>
                <span className="inbox-row-meta">
                  <small className="inbox-category" data-category={item.label}>{shownLabelName(item.label) || (item.category && mailCategoryNames[item.category])}</small>
                  {item.course ? <small>Vorlesung · {item.course}</small> : null}
                  {item.shipment && <small>{shipmentLabels[item.shipment]}</small>}
                </span></span>
              <span className="inbox-mail-side">
                {item.at ? <time dateTime={item.at}>{mailDate.format(new Date(item.at))}</time> : null}
                {!compact ? <button type="button" className="inbox-edit" aria-label={`Kategorie ändern: ${item.subject}`} title="Kategorie ändern"
                  onClick={event => { event.preventDefault(); event.stopPropagation(); event.currentTarget.closest('details')?.setAttribute('open', ''); markSeen(item.id); setRelabelError(''); setEditingMail(current => current === item.id ? undefined : item.id) }}><Icon name="pencil"/></button> : null}
              </span>
            </summary>
            <div className="inbox-mail-detail">
              {!compact && editingMail === item.id ? <div className="inbox-relabel" role="group" aria-label="Kategorie wählen">
                <b>Bereich ändern:</b>
                {shownLabels.map(label => <button type="button" key={label}
                  aria-pressed={shownLabel(item.label) === label} onClick={() => void relabelMail(item, label)}><Icon name={mailLabelIcons[label]}/><span>{shownLabelName(label)}</span></button>)}
                <button type="button" className="quiet" onClick={() => setEditingMail(undefined)}>Abbrechen</button>
                {relabelError ? <p role="alert" className="inbox-relabel-error">{relabelError}</p> : null}
              </div> : null}
              {item.reasons.length ? <p className="inbox-why"><b>Warum hier:</b> {item.reasons.join(' · ')}</p> : null}
              {item.preview ? <p className="inbox-preview">{item.preview}</p> : <p className="inbox-preview muted">Kein Textauszug verfügbar.</p>}
              <dl>
                <div><dt>{item.forwardedBy ? 'Ursprünglich von' : 'Von'}</dt><dd>{item.from}</dd></div>
                {item.forwardedBy ? <div><dt>Weitergeleitet über</dt><dd>{item.forwardedBy}</dd></div> : null}
                {item.reply ? <div><dt>Hinweis</dt><dd>Die Mail bittet um eine Antwort.</dd></div> : null}
                {item.at ? <div><dt>Eingang</dt><dd>{mailDate.format(new Date(item.at))}</dd></div> : null}
                <div><dt>Bereich</dt><dd>{shownLabelName(item.label) || (item.category && mailCategoryNames[item.category]) || 'Allgemein'}{!compact ? <button type="button" className="inbox-edit" aria-label="Bereich ändern" title="Bereich ändern" onClick={() => { setRelabelError(''); setEditingMail(item.id) }}><Icon name="pencil"/></button> : null}</dd></div>
              </dl>
              <div className="inbox-mail-footer">
              {account && <button type="button" className="danger" disabled={trashingMail} aria-label={`E-Mail löschen: ${item.subject}`} onClick={() => {setTrashFeedback(undefined);void trashInboxMail(item,account)}}>Löschen</button>}
              </div>
            </div>
          </details>
        </li>)}
      </ul> : inboxFeed ? compact ? <p className="empty">Nichts, was gerade auf dich wartet.</p> : <div className="empty-state"><Icon name="inbox"/><h2>Alles gelesen</h2><p>In den letzten 7 Tagen war keine wichtige Mail dabei.</p></div> : null}
    </>
}
