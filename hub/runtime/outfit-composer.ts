import { colorRelation, isPatterned, paletteScore } from './outfit-palette.ts'
import { outfitSlot, type OutfitSlot, type OutfitStyle, type WardrobeItem } from './outfit-types.ts'

/** Helligkeit (0 schwarz bis 1 weiß) und Wärme eines Farbnamens. Reihenfolge zählt: genaue Namen stehen vor allgemeinen. */
const shades: [RegExp,number,number][] = [
  [/anthrazit|charcoal|dunkelgrau|dark gr[ae]y/iu,.27,0], [/hellgrau|light gr[ae]y|silber|silver/iu,.76,0],
  [/off.?white|ecru|écru|creme|cream|elfenbein|ivory/iu,.92,1], [/marine|navy|dunkelblau|dark blue|indigo/iu,.18,-1],
  [/hellblau|light blue|babyblau|himmelblau/iu,.76,-1], [/dunkelbraun|dark brown|schoko|espresso|mokka/iu,.18,1],
  [/weinrot|bordeaux|burgund/iu,.24,1], [/dunkelgr(?:ü|ue)n|tannengr|flaschengr/iu,.22,-1], [/oliv|khaki/iu,.38,1],
  [/camel|cognac|sand|beige|stone|taupe/iu,.68,1], [/schwarz|black/iu,.06,0], [/wei(?:ß|ss)|white/iu,.97,0],
  [/grau|gr[ae]y/iu,.52,0], [/braun|brown/iu,.32,1], [/denim|blau|blue|türkis|petrol/iu,.42,-1], [/gelb|yellow|senf/iu,.8,1],
  [/orange|rost|terra/iu,.55,1], [/rosa|flieder/iu,.78,1], [/rot|red|pink/iu,.42,1], [/grün|green|mint/iu,.45,-1], [/lila|violett/iu,.4,-1],
]
export function shade(color: string) {
  const label = color.replace(/#[0-9a-f]{6}\b/giu,'').trim()
  const match = shades.find(([pattern]) => pattern.test(label))
  const hex = /#([0-9a-f]{6})\b/iu.exec(color)?.[1]
  if (hex) {
    const [red,green,blue] = [0,2,4].map(start => parseInt(hex.slice(start,start+2),16)/255)
    return { light:.3*red+.59*green+.11*blue, warm:match?.[2] ?? Math.sign(Math.round((red-blue)*6)) }
  }
  return match ? { light:match[1], warm:match[2] } : undefined
}

const words = (item: WardrobeItem) => [item.name,item.garmentType,item.material,item.fit,item.tags].filter(Boolean).join(' ').toLowerCase()
/** 0 sportlich, 1 lässig, 2 gepflegt, 3 elegant */
export function formality(item: WardrobeItem) {
  const text = words(item)
  if (/trikot|training|jogg|sport(?!schuh)/u.test(text)) return 0
  if (/anzug|blazer|sakko|oxford|derby|loafer|bundfalte|suit|wollmantel|trench/u.test(text)) return 3
  if (/mantel|coat|hemd|bluse|merino|kaschmir|rollkragen|polokragen|chelsea|chino|stiefelette|leder/u.test(text)) return 2
  return 1
}
const volume = (item: WardrobeItem) => {
  const text = words(item)
  return /oversize|weit|baggy|loose|wide|boxy|kastig|relaxed|locker/u.test(text) ? 1 : /slim|schmal|skinny|muscle|tailliert|fitted|rib|ripp/u.test(text) ? -1 : 0
}
const texture = (item: WardrobeItem) => {
  const text = words(item)
  return /leder|leather/u.test(text) ? 'Leder' : /denim|jeans/u.test(text) ? 'Denim' : /wolle|wool|merino|kaschmir|strick|filz/u.test(text) ? 'Wolle' :
    /daunen|stepp|puffer|nylon/u.test(text) ? 'Technisch' : /wildleder|suede|velours/u.test(text) ? 'Wildleder' : 'Glatt'
}
const chromatic = (item: WardrobeItem) => Boolean(item.color) && colorRelation(item.color,item.color)==='tone'
const visible = (items: WardrobeItem[]) => {
  // Die Basisschicht verschwindet unter dem Strick, sie bestimmt das Farbbild nur am Rand.
  const knit = items.some(item => outfitSlot(item)==='knit')
  return items.filter(item => !(knit && outfitSlot(item)==='base'))
}

export type LookIdea = 'echo'|'tonal'|'contrast'|'accent'|'texture'|'volume'
/** Bewertet einen ganzen Look nach Regeln aus dem Styling: Farbbild, Hell-Dunkel-Verlauf, Farbecho, Silhouette, Material, Förmlichkeit. */
export function lookScore(items: WardrobeItem[], style: OutfitStyle) {
  let score = 0
  const ideas: [LookIdea,number][] = []
  const add = (idea: LookIdea, value: number) => { score += value; ideas.push([idea,value]) }
  items.forEach((item,index) => { score += paletteScore(item,items.slice(0,index),style)*.8 })
  const seen = visible(items), part = (slot: OutfitSlot) => items.find(item => outfitSlot(item)===slot)
  const upper = part('knit') ?? part('base'), bottom = part('bottom'), outer = part('outer'), shoes = part('shoes')
  const tone = new Map(seen.map(item => [item,shade(item.color)] as const))
  const lights = [...tone.values()].flatMap(value => value ? [value.light] : [])
  const colorful = seen.filter(chromatic)

  const top = upper && tone.get(upper), low = bottom && tone.get(bottom)
  if (top && low) {
    const gap = Math.abs(top.light-low.light)
    if (gap>=.3) add('contrast',4)
    else if (gap<.06 && top.light>.12) score -= 2
  }
  if (lights.length>=3) {
    const range = Math.max(...lights)-Math.min(...lights)
    const warm = new Set([...tone.values()].flatMap(value => value?.warm ? [value.warm] : []))
    if (!colorful.length && range<.4 && warm.size<=1) add('tonal',lights.every(value => value<.12) ? style==='Auffällig' ? 0 : 3 : 6)
    // Drei Stufen (dunkel, mittel, hell) wirken geplanter als zwei Blöcke.
    if (range>=.45 && lights.some(value => Math.abs(value-(Math.max(...lights)+Math.min(...lights))/2)<.2)) score += 3
  }
  if (colorful.length===1) add('accent',5)
  if (colorful.length>=3 && style!=='Auffällig') score -= 7
  // Farbecho: Schuhe oder Jacke greifen den Ton eines anderen, nicht direkt anliegenden Teils auf.
  for (const [left,right] of [[shoes,upper],[shoes,outer],[outer,bottom]] as const) {
    const a = left && tone.get(left), b = right && tone.get(right)
    if (a && b && a.warm===b.warm && Math.abs(a.light-b.light)<.12) { add('echo',4); break }
  }
  const foot = shoes && tone.get(shoes)
  if (foot && low && foot.warm===1 && foot.light<.45 && low.light<.12) score -= 4

  if (bottom && (upper || outer)) {
    const above = volume(outer ?? upper!), below = volume(bottom)
    if (above && below && above!==below) add('volume',4)
    else if (above===1 && below===1) score += style==='Streetwear' || style==='Auffällig' ? 4 : 0
    else if (above===-1 && below===-1) score -= 2
  }
  const textures = new Set(seen.map(texture))
  if (textures.size>=3) add('texture',4)
  else if (textures.size===2) score += 2
  const level = seen.map(formality), spread = Math.max(...level)-Math.min(...level)
  score += spread===0 ? 3 : spread===1 ? 4 : spread===2 ? -1 : -9
  if (style==='Eleganz') score += level.reduce<number>((sum,value) => sum+value-1.5,0)*2
  if (style==='Streetwear') score -= level.filter(value => value===3).length*3
  if (items.filter(item => isPatterned(item.color,item.name)).length>1) score -= 8
  const clash = seen.some((item,index) => seen.slice(index+1).some(other => colorRelation(item.color,other.color)==='distant'))
  return { score, clash, idea:ideas.sort((a,b) => b[1]-a[1])[0]?.[0] }
}

export const colorLabel = (color: string) => {
  const label = color.replace(/#[0-9a-f]{6}\b/giu,'').split(/[,/]/u)[0].trim().toLocaleLowerCase('de-DE')
  return label && label[0].toLocaleUpperCase('de-DE')+label.slice(1)
}
/** Ein Satz zur Idee des Looks, nur aus dem, was wirklich darin steckt. */
export function lookIdea(items: WardrobeItem[], style: OutfitStyle) {
  const seen = visible(items), colorful = seen.filter(chromatic), { idea } = lookScore(items,style)
  const names = [...new Set(seen.map(item => colorLabel(item.color)).filter(Boolean))]
  if (names.length<2) return names.length ? `Durchgehend ${names[0]}, das wirkt klar und ruhig.` : ''
  if (idea==='accent' && colorful[0]) return `${colorLabel(colorful[0].color)} ist der Akzent, der Rest hält sich zurück.`
  if (idea==='tonal') return `Ton in Ton: ${names.slice(0,3).join(', ')}.`
  if (idea==='echo') {
    const shoes = seen.find(item => outfitSlot(item)==='shoes')
    if (shoes?.color) return `Die Schuhe greifen das ${colorLabel(shoes.color)} von oben wieder auf.`
  }
  if (idea==='texture') return 'Unterschiedliche Materialien geben den ruhigen Farben Tiefe.'
  if (idea==='volume') return 'Weit trifft schmal, das gibt eine klare Silhouette.'
  return `${names.slice(0,3).join(', ')} bilden einen klaren Hell-Dunkel-Kontrast.`
}

type Ranked = { item: WardrobeItem, score: number }
export type Combination = { items: WardrobeItem[], score: number, clash: boolean }
/** Sucht über alle Plätze gleichzeitig (Strahlsuche), statt Teil für Teil festzulegen. */
export function combine(fixed: WardrobeItem[], pools: Ranked[][], style: OutfitStyle, freshness: (item: WardrobeItem) => number): Combination[] {
  let beam: { items: WardrobeItem[], own: number, score: number }[] = [{ items:fixed, own:0, score:0 }]
  for (const pool of pools.filter(entry => entry.length)) {
    const best = pool[0].score
    beam = beam.flatMap(entry => pool.filter(option => option.score>=best-14).slice(0,9).map(({item,score}) => {
      const items = [...entry.items,item], own = entry.own+score-freshness(item)
      return { items, own, score:own+lookScore(items,style).score }
    })).sort((a,b) => b.score-a.score).slice(0,90)
  }
  return beam.map(({items,score}) => ({ items, score, clash:lookScore(items,style).clash }))
}

/** Wählt aus den besten Kombinationen solche, die sich sichtbar unterscheiden. */
export function diverse(combinations: Combination[], limit: number) {
  const calm = combinations.filter(entry => !entry.clash)
  const ranked = (calm.length ? calm : combinations).sort((a,b) => b.score-a.score)
  const picked: Combination[] = [], best = ranked[0]?.score ?? 0
  const shared = (a: Combination, b: Combination) => a.items.reduce((sum,item) => sum+(b.items.includes(item) ? item.category==='outer' || outfitSlot(item)==='knit' ? 2 : item.category==='accessory' ? 0 : 1 : 0),0)
  while (picked.length<limit) {
    const next = ranked.filter(entry => !picked.includes(entry) && entry.score>=best-26)
      .map(entry => ({ entry, value:entry.score-picked.reduce((sum,other) => sum+shared(entry,other)*5,0)/Math.max(1,picked.length) }))
      .sort((a,b) => b.value-a.value)[0]
    if (!next) break
    picked.push(next.entry)
  }
  return picked
}
