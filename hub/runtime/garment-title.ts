import type { WardrobeDraft } from './outfit-types.ts'

type Named = Partial<Pick<WardrobeDraft,'name'|'color'|'garmentType'|'material'|'category'>>
/** So schreiben Shops: Artikelnummern, Klammern, Zielgruppe, Passform, Farbe am Ende. Eigene Namen sehen anders aus und bleiben stehen. */
const shopStyle = /\s\|\s|[()–]|\b[A-Z]{0,2}\d{4,}|\b(?:DESIGN|Fit|Mid Waist)\b|\bfür (?:Herren|Damen|Erwachsene|Männer|Frauen)\b|\b(?:for men|for women|pants|shirt long sleeve)\b|\sin\s+(?:\S+\s)?\S*(?:[Ss]chwarz|[Ww]eiß|[Gg]rau|[Bb]raun|[Bb]lau|[Rr]ot|[Gg]elb|[Gg]rün|[Ee]cru|[Bb]eige|[Cc]reme)$|\s-\s\S+$|^Eine?\s|\sWei(?:ss|ß)$|,\s*[A-ZÄÖÜ]{4,}|\b[A-Z]{2,}\.\s?[A-Z]{2,}|\b(?:Suit Pants|T Shirt)\b/u
const clean = (value: string) => value.replace(/\s+\|\s.*$/u,'').replace(/#[\da-f]{6}\b/giu,'').replace(/\s{2,}/gu,' ').trim()

type Gender = 'f'|'m'|'n'|'p'
function noun(text: string): [string,Gender]|undefined {
  const has = (pattern: RegExp) => pattern.test(text)
  const warm = has(/daunen|\bdown\b/iu) ? 'Daunen' : has(/woll/iu) ? 'Woll' : has(/stepp/iu) ? 'Stepp' : ''
  if (has(/parka/iu)) return [warm==='Daunen' ? 'Daunenparka' : 'Parka','m']
  if (has(/mantel|\bcoat\b/iu)) return [warm ? warm+'mantel' : 'Mantel','m']
  if (has(/jacke|\bjacket\b/iu)) return has(/lederoptik|kunstleder/iu) ? ['Jacke in Lederoptik','f'] : [has(/\bleder/iu) ? 'Lederjacke' : warm ? warm+'jacke' : has(/karier/iu) ? 'Karojacke' : 'Jacke','f']
  if (has(/henley/iu)) return ['Henley-Shirt','n']
  if (has(/hoodie|kapuzenpullover/iu)) return ['Hoodie','m']
  if (has(/sweatshirt/iu)) return ['Sweatshirt','n']
  if (has(/pullover|sweater/iu)) return [has(/rollkragen/iu) ? 'Rollkragenpullover' : has(/polo/iu) ? 'Polopullover' : has(/strick/iu) ? 'Strickpullover' : 'Pullover','m']
  if (has(/t-?\s?shirt/iu)) return ['T-Shirt','n']
  if (has(/langarmshirt|long\s?sleeve/iu)) return ['Langarmshirt','n']
  if (has(/hemd/iu)) return ['Hemd','n']
  if (has(/jeans/iu)) return [has(/baggy/iu) ? 'Baggy-Jeans' : has(/loose|wide|weit/iu) ? 'Weite Jeans' : 'Jeans','f']
  if (has(/hose|pants|trousers|chino/iu)) return [has(/bund\s?e?falten/iu) ? 'Bundfaltenhose' : has(/anzug|suit/iu) ? (has(/baggy/iu) ? 'Baggy-Anzughose' : 'Anzughose') : has(/baggy/iu) ? 'Baggy-Hose' : has(/chino/iu) ? 'Chino' : 'Hose','f']
  if (has(/loafer/iu)) return [has(/tassel/iu) ? 'Tassel-Loafer' : 'Loafer','p']
  return undefined
}
const shades: [RegExp,string][] = [[/anthrazit/iu,'anthrazitfarben'],[/marine|navy/iu,'marineblau'],[/dunkelbraun/iu,'dunkelbraun'],[/dunkelblau/iu,'dunkelblau'],[/hellblau/iu,'hellblau'],[/hellgrau/iu,'hellgrau'],[/weinrot|bordeaux/iu,'weinrot'],
  [/oliv/iu,'olivgrün'],[/schwarz|black/iu,'schwarz'],[/wei(?:ß|ss)|white/iu,'weiß'],[/grau|gr[ae]y/iu,'grau'],[/braun|brown/iu,'braun'],[/blau|blue/iu,'blau'],[/gelb/iu,'gelb'],[/grün/iu,'grün'],[/rot\b/iu,'rot']]
const endings: Record<Gender,string> = { f:'e', m:'er', n:'es', p:'e' }

/** Kurzer Anzeigename wie „Weinroter Rollkragenpullover“. Der vollständige Produktname bleibt gespeichert und dient weiter der Suche. */
export function garmentTitle(item: Named) {
  const name = clean(item.name ?? '')
  if (!name) return 'Kleidungsstück'
  if (!shopStyle.test(item.name ?? '') && name.length<=40) return name
  if (/sneaker/iu.test(name)) return name.replace(/^Sneakers?\s+/iu,'').replace(/\s+-\s+[\w-]+$/u,'').replace(/\s*"([^"]+)"/gu,' „$1“')
  const kind = noun(name) ?? noun([item.garmentType,item.material].join(' '))
  if (!kind) return name.replace(/\s*\b[A-Z]{0,2}\d{5,}\b/gu,'').trim() || name
  const shade = shades.find(([pattern]) => pattern.test(item.color ?? ''))?.[1]
  const plain = /beige|creme|ecru|camel|rosa|khaki/iu.exec(item.color ?? '')?.[0]
  if (shade && !/^Weite /u.test(kind[0])) { const word = shade+endings[kind[1]]; return word[0].toUpperCase()+word.slice(1)+' '+kind[0] }
  const tone = shade ?? plain
  return kind[0]+(tone ? ' in '+tone[0].toUpperCase()+tone.slice(1) : '')
}
