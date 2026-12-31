import { OutfitStudio } from './outfits.ts'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { data,origin,port,root } from './settings.ts'
import { Store } from './store.ts'
import { GoogleConnector } from '../connectors/google.ts'
import { Mobile } from './mobile.ts'

process.umask(0o077)
export const manifest = JSON.parse(readFileSync(join(root, 'agents/lifepilot/manifest.json'), 'utf8'))
export const google = new GoogleConnector(data, origin)
// Eigener Port je Profil; im persönlichen Profil 45188. Startet nur, wenn der iPhone-Zugriff eingerichtet ist.
export const mobile = new Mobile(data, root, port + 51, () => store)
export const outfits = new OutfitStudio()
export const tripCalendarJobs = new Set<string>()
export let subscriptionReviewRunning = false
export let store: Store
export let active: { id: string, controller: AbortController } | undefined
/** Fortschritt laufender Reiseguides (nur Zähler, keine Inhalte). */
export const guideProgress=new Map<string,{done:number,total:number,started:number}>()
export let stopping = false
export let readingChatDocument = false
export let scanningInbox = false
export const offlineMetrics = { wallMs: 0, model: null, usage: null, cost: null }
export let backupFailed = false
export const setSubscriptionReviewRunning = (value: typeof subscriptionReviewRunning) => subscriptionReviewRunning = value
export const setScanningInbox = (value: typeof scanningInbox) => scanningInbox = value
export const setReadingChatDocument = (value: typeof readingChatDocument) => readingChatDocument = value
export const setBackupFailed = (value: typeof backupFailed) => backupFailed = value
export const setStopping = (value: typeof stopping) => stopping = value
export const setStore = (value: typeof store) => store = value
export const setActive = (value: typeof active) => active = value
/** Beendet den Dienst geordnet; server.ts trägt den Weg beim Start ein. */
export const service = { stop: () => {} }
