import type { TripBooking } from './trip-types.ts'

export const sightKinds = ['Wahrzeichen','Museum','Natur','Aussicht','Viertel','Markt','Kirche & Tempel','Baden','Erlebnis'] as const
export type SightKind = typeof sightKinds[number]
export type Sight = { name:string, text:string, kind:SightKind, minutes:number, area:string, top:boolean, wiki?:string }
export type PictureCredit = { id:string, title:string, page:string, author:string, license:string, licenseUrl:string }
export type TripSight = Sight & { picture?:PictureCredit }
/** Kategorien, zu denen sich im Bereich „Nützliche Sätze“ weitere Sätze holen lassen. */
export const phraseCategories = ['Kennenlernen','Restaurant','Unterwegs','Einkaufen','Unterkunft','Notfall'] as const
export const translatedCategory = 'Übersetzt'
export type TripPhrase = { id:string, category:string, german:string, original:string, pronunciation:string }
export type TripDocument = { id:string, booking:string, name:string, type:string, size:number }
export type MailBooking = Omit<TripBooking,'id'|'timezone'|'status'>
export type OpenMailBooking = MailBooking & { id:string }
export type TripExtras = { state:'ready'|'loading'|'missing', complete:boolean, city?:PictureCredit, sights:TripSight[], dishes:Record<string,PictureCredit>,
  phrases:TripPhrase[], documents:TripDocument[], open:OpenMailBooking[], mail:boolean, model:boolean }

const normal=(value:string)=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('de-DE').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
/** Steht eine Sehenswürdigkeit schon im Tagesplan? Es zählt der Name im Text oder Ort eines Tagespunkts. */
export function plannedOn(days:{date:string,activities:{text:string,place?:string}[]}[],name:string) {
  const wanted=normal(name.replace(/\(.*?\)/gu,''))
  if (wanted.length<4) return undefined
  return days.find(day=>day.activities.some(entry=>(' '+normal(entry.text+' '+(entry.place??''))+' ').includes(' '+wanted+' ')))?.date
}

/** Sätze aus einer Pilot-Antwort: je Zeile „Deutsch | Übersetzung | Aussprache“. */
export const phraseLines = (brief: unknown) => typeof brief !== 'string' ? [] : brief.split('\n').slice(0, 12)
  .map(line => { const [german = '', original = '', pronunciation = ''] = line.split('|').map(part => part.trim()); return { german, original, pronunciation: pronunciation.replace(/^\[|\]$/gu, '') } }).filter(entry => entry.german && entry.original)
