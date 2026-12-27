import type { IconName } from '../ui/icon.tsx'
import type { SightKind } from './trip-extra-types.ts'
import type { tipTopics } from './trip-types.ts'

/** Feste Zeichen des Urlaubsplaners. Mac und iPhone nutzen dieselbe Zuordnung. */
type Topic = typeof tipTopics[number]
export const topicOrder: readonly Topic[] = ['Sehenswürdigkeiten','Lokales Essen','Nützliche Sätze','Kultur','Apps & Transport','Sicherheit','Gesundheit','Häufige Betrugsmaschen']
export type Tone = 'red'|'amber'|'green'|'orange'|'yellow'|'purple'|'blue'|'teal'|'plain'
export const topicSymbols: Record<Topic, { icon: IconName, label: string, tone: Tone }> = {
  'Sehenswürdigkeiten': { icon:'landmark', label:'Sehenswürdigkeiten', tone:'green' }, 'Lokales Essen': { icon:'food', label:'Lokales Essen', tone:'orange' },
  'Nützliche Sätze': { icon:'translate', label:'Nützliche Sätze', tone:'purple' }, 'Kultur': { icon:'people', label:'Kultur', tone:'yellow' }, 'Apps & Transport': { icon:'train', label:'Apps & Transport', tone:'blue' },
  'Sicherheit': { icon:'shield', label:'Sicherheit', tone:'red' }, 'Gesundheit': { icon:'heart', label:'Gesundheit', tone:'teal' }, 'Häufige Betrugsmaschen': { icon:'alert', label:'Betrugsmaschen', tone:'amber' } }
export const sightSymbols: Record<SightKind, IconName> = { Wahrzeichen:'landmark', Museum:'museum', Natur:'tree', Aussicht:'eye', Viertel:'home', Markt:'basket', 'Kirche & Tempel':'star', Baden:'wave', Erlebnis:'wand' }
export const phraseSymbols: Record<string, IconName> = { Grundlagen:'chat', 'Übersetzt':'translate', Kennenlernen:'people', Restaurant:'food', Unterwegs:'train', Einkaufen:'basket', Unterkunft:'bed', Notfall:'alert' }
export const taskSymbols: Record<string, IconName> = { entry:'document', accommodation:'bed', health:'pill', connectivity:'device', banking:'card', insurance:'shield' }
export const packSymbols: Record<string, IconName> = { Kleidung:'shirt', Toilettenartikel:'drop', Hygiene:'wand', Dokumente:'document', Technik:'chip', Gesundheit:'pill', 'Zubehör':'briefcase' }
export const periodSymbols = { Vormittag:'sun', Nachmittag:'clock', Abend:'moon' } as const
export const periodTones: Record<string, Tone> = { Vormittag:'yellow', Nachmittag:'orange', Abend:'purple' }
export const bookingTones: Record<string, Tone> = { stay:'purple', transport:'blue', activity:'orange' }
export const taskTones: Record<string, Tone> = { entry:'blue', accommodation:'purple', health:'teal', connectivity:'green', banking:'yellow', insurance:'red' }
export const packTones: Record<string, Tone> = { Kleidung:'blue', Toilettenartikel:'teal', Hygiene:'green', Dokumente:'amber', Technik:'purple', Gesundheit:'red', 'Zubehör':'orange' }
export const sightTones: Record<SightKind, Tone> = { Wahrzeichen:'green', Museum:'purple', Natur:'teal', Aussicht:'blue', Viertel:'orange', Markt:'yellow', 'Kirche & Tempel':'amber', Baden:'blue', Erlebnis:'purple' }
export const phraseTones: Record<string, Tone> = { Notfall:'red' }
export const bookingSymbols = { stay:'bed', transport:'plane', activity:'ticket' } as const

const rules: [RegExp, IconName][] = [
  [/notruf|rettungsdienst|polizei|telefon/iu,'phone'], [/leitungswasser|trinkwasser/iu,'drop'], [/apothek|medikament|impf|krank/iu,'pill'], [/sonne|uv|hitze|strahlung/iu,'sun'], [/winter|kälte|kalt|nacht|dunkel/iu,'moon'],
  [/trinkgeld|geld|zahl|kurs|wechsel|bargeld|preis/iu,'coin'], [/taschendieb|diebstahl|wertsachen|tasche/iu,'wallet'], [/taxi|bolt|uber|mietwagen|auto|fahrangebot|parkautomat/iu,'car'],
  [/bus\b|busse|linie \d/iu,'bus'], [/flug|airport/iu,'plane'], [/metro|tram|zug|bahn|s-bahn|u-bahn|metrolink|schiene/iu,'train'], [/karte|ticket|pass\b/iu,'ticket'], [/\bapp\b|-app|móvil|mobile/iu,'device'],
  [/seilbahn|berg|wander|natur|lava|park\b|parks|gebirge/iu,'tree'], [/strand|baden|therm|bad\b|küste|meer|pool|boot/iu,'wave'], [/kirche|tempel|religi|gedenk/iu,'star'], [/foto|fotograf|aufnahme/iu,'camera'],
  [/gruß|grüß|begrüß|„hi|sprache|slawisch|danke/iu,'chat'], [/restaurant|essen|anstoß|bier|bar\b|tageskarte|café/iu,'food'], [/lärm|ruhig|laut/iu,'sound'], [/wohnung|schuhe|unterkunft|apartment/iu,'home'],
  [/link|qr|online|telefon/iu,'device'], [/meiden|vermeid|nicht\b|kein/iu,'ban'], [/viertel|bezirk|straße|platz|tér\b/iu,'pin'], [/warteschlange|menschen|personen|einladung/iu,'people'] ]
const fallback: Record<Topic, IconName> = { Sicherheit:'shield', Gesundheit:'heart', Kultur:'people', 'Lokales Essen':'food', 'Apps & Transport':'train', 'Sehenswürdigkeiten':'landmark', 'Häufige Betrugsmaschen':'alert', 'Nützliche Sätze':'chat' }
export const tipSymbol = (topic: Topic, title: string): IconName => rules.find(([pattern]) => pattern.test(title))?.[1] ?? fallback[topic]

const plans: [RegExp, IconName][] = [
  [/flug|abflug|landung|boarding/iu,'plane'], [/check-?in|einchecken|unterkunft|hotel|auscheck|apartment|gepäck/iu,'bed'], [/abendessen|mittagessen|frühstück|restaurant|café|essen|brunch|tapas|probier|bar\b|wein/iu,'food'],
  [/museum|galerie|ausstellung/iu,'museum'], [/therm|\bbad\b|heilbad|strand|baden|schwimm|boot|schiff|kreuzfahrt|meer/iu,'wave'], [/markt|shopping|einkauf|laden/iu,'basket'], [/aussicht|sonnenuntergang|blick|observator/iu,'eye'],
  [/wander|park\b|garten|natur|berg|wald|schlucht|vulkan/iu,'tree'], [/zug|bahn|metro|tram|rückfahrt|anreise|abreise/iu,'train'], [/mietwagen|auto|fahrt/iu,'car'], [/kirche|kathedrale|synagoge|basilika|tempel|kloster/iu,'star'],
  [/burg|schloss|parlament|altstadt|denkmal|palast|turm/iu,'landmark'], [/spazier|rundgang|bummel|viertel/iu,'walk'] ]
export const activitySymbol = (text: string): IconName => plans.map(([pattern, icon]) => ({ icon, at: text.search(pattern) })).filter(hit => hit.at >= 0).sort((a, b) => a.at - b.at)[0]?.icon ?? 'pin'

/** „Leitungswasser: trinkbar“ und „Leitungswasser ist trinkbar“ werden zu Bezeichnung und Wert, damit der Wert groß stehen kann. */
export function tipFact(title: string): { label: string, value: string } | undefined {
  const match = /^(Notruf|Rettungsdienst|Leitungswasser|Trinkgeld)\s*(?::|ist\b)?\s*(.{2,60})$/iu.exec(title.trim())
  if (!match) return undefined
  const value = match[2]!.trim()
  return { label: match[1]!, value: value[0]!.toUpperCase() + value.slice(1) }
}
/** Notrufnummern stehen immer rot und groß. */
export const isEmergency = (label: string) => /^(?:notruf|rettungsdienst)$/iu.test(label)
/** Die landesweite Notrufnummer für den Reisekopf. */
export function emergencyNumber(tips: { topic: string, content: { sections: { items: { title: string }[] }[] } }[]) {
  const title = tips.find(tip => tip.topic === 'Sicherheit')?.content.sections.flatMap(section => section.items).find(item => /^notruf/iu.test(item.title))?.title
  return title ? /\d[\d ]{1,8}\d/u.exec(title)?.[0] ?? '' : ''
}
/** „Vermeiden: Lärm im Partyviertel“ steht schon unter „Vermeide“. */
export const shortTitle = (title: string) => title.replace(/^(?:vermeiden?|mach’?s)\s*:\s*/iu, '').replace(/^./u, letter => letter.toUpperCase())

const languages: [RegExp, string][] = [[/ungarn/iu,'hu-HU'],[/portugal|lissabon|porto|madeira|azoren/iu,'pt-PT'],[/brasilien/iu,'pt-BR'],[/spanien|kanar|mallorca|teneriffa|barcelona|madrid/iu,'es-ES'],[/mexiko|argentinien|kolumbien|chile|peru|kuba|costa rica/iu,'es-MX'],
  [/italien|rom\b|sizilien/iu,'it-IT'],[/frankreich|paris|monaco/iu,'fr-FR'],[/niederlande|amsterdam/iu,'nl-NL'],[/polen/iu,'pl-PL'],[/tschechien|prag/iu,'cs-CZ'],[/slowakei/iu,'sk-SK'],[/kroatien/iu,'hr-HR'],[/slowenien/iu,'sl-SI'],[/rumänien/iu,'ro-RO'],[/bulgarien/iu,'bg-BG'],
  [/griechenland|kreta|zypern/iu,'el-GR'],[/türkei|istanbul/iu,'tr-TR'],[/dänemark/iu,'da-DK'],[/schweden/iu,'sv-SE'],[/norwegen/iu,'nb-NO'],[/finnland/iu,'fi-FI'],[/japan/iu,'ja-JP'],[/südkorea/iu,'ko-KR'],[/china/iu,'zh-CN'],[/thailand/iu,'th-TH'],[/vietnam/iu,'vi-VN'],[/indonesien|bali/iu,'id-ID'],
  [/marokko|ägypten|tunesien|jordanien|emirate/iu,'ar-001'],[/israel/iu,'he-IL'],[/großbritannien|vereinigtes königreich|england|schottland|irland|malta/iu,'en-GB'],[/vereinigte staaten|usa|kanada|australien|neuseeland/iu,'en-US']]
export const tripLanguage = (destination: string) => languages.find(([pattern]) => pattern.test(destination))?.[1] ?? ''

/** Erster Satz eines Tagespunkts und der Rest zum Aufklappen. Abkürzungen und Uhrzeiten trennen nicht. */
export function splitActivity(text: string): [string, string] {
  const value = text.trim()
  if (value.length <= 110) return [value, '']
  const end = /[^\s.]{3,}[.!?](?=\s+[A-ZÄÖÜ„])/u.exec(value), stop = end ? end.index + end[0].length : -1
  if (stop >= 20 && stop <= 170) return [value.slice(0, stop), value.slice(stop).trim()]
  const colon = value.indexOf(': ')
  return colon >= 15 && colon <= 90 ? [value.slice(0, colon), value.slice(colon + 1).trim().replace(/^./u, letter => letter.toUpperCase())] : [value, '']
}
/** Kurzbeschreibung eines Gerichts: der erste vollständige Satz. */
export const firstSentence = (text: string) => /^.{20,}?[^\s.]{3,}[.!?](?=\s|$)/u.exec(text.trim())?.[0] ?? text
