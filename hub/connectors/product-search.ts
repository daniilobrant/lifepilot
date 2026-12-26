import { outfitGarment } from '../runtime/outfit-fields.ts'
import { importProductPhoto, inspectProduct, searchProductImages } from './outfit-import.ts'
import { largerImage } from './garment-finder.ts'
import { analyzeOutfitPhoto, printDistance } from './outfit-vision.ts'

export type Found = { rank: number, branded: boolean, name: string, source: string, photo: Buffer, mirror: number, color: string, product?: Awaited<ReturnType<typeof inspectProduct>> }
type Hit = Awaited<ReturnType<typeof searchProductImages>>[number]
const unusable = /image may contain|stock(?:foto|photo|bild)|lizenzfrei|depositphotos|dreamstime|istock|freepik|royalty|shutterstock|vektor|vector|mockup|vorlage|clipart/iu

/** Bildbeschreibungen wie „Das Model trägt ein …“ sind kein Produktname: Dann stehen Art und Shop da. */
export function hitTitle(hit: Hit) {
  if (!/^(?:eine?|das|der|die|diese[rsn]?)\s|\b(?:model|trägt|getragen|zu sehen|abgebildet)\b/iu.test(hit.name)) return hit.name
  return (outfitGarment(hit.name)?.garmentType ?? 'Teil')+' von '+new URL(hit.source).hostname.replace(/^www\d?\./u,'')
}

const plain = (value: string) => value.toLocaleLowerCase('de-DE').replace(/\bt[- ]?shirt/gu,'t-shirt').replace(/['’]/gu,'')
const joined = (value: string) => plain(value).normalize('NFD').replace(/[^a-z0-9]/gu,'')
/** Gehört der Treffer zur Marke? Sie steht im Titel oder ist der Shop selbst. */
export function ofBrand(hit: Hit, brand: string) {
  const wanted = joined(brand)
  if (wanted.length < 2) return false
  const words = ' '+plain(hit.name).normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/gu,' ')+' ', spaced = plain(brand).normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/gu,' ').trim()
  return words.includes(' '+spaced+' ') || new URL(hit.source).hostname.split('.').slice(0,-1).some(part => joined(part) === wanted)
}

/** Treffer nach Übereinstimmung ordnen; höchstens drei je Shop, damit nicht ein langsamer Händler die Suche füllt. */
export function rankHits(text: string, hits: readonly Hit[], unwanted?: RegExp, brand = '') {
  const terms = plain(text).match(/[\p{L}\p{N}-]{3,}/gu) ?? [], expected = outfitGarment(text)
  const hosts = new Map<string,number>()
  return hits.map(hit => {
    const garment = outfitGarment(hit.name), title = plain(hit.name)
    if (unusable.test(hit.name+' '+hit.source) || unwanted?.test(hit.name) || unwanted?.test(hit.source)) return { hit, score:0 }
    const matched = terms.filter(term => title.includes(term)).length
    // Modellnamen wie „Levi’s 501“ nennen oft keine Art; dann müssen alle Suchwörter vorkommen.
    if (expected ? garment?.category !== expected.category : !garment && matched < terms.length) return { hit, score:0 }
    return { hit, score:matched ? matched+Number(Boolean(expected) && garment?.garmentType === expected?.garmentType)+(brand && ofBrand(hit,brand) ? 100 : 0) : 0 }
  }).filter(entry => entry.score > 0).sort((a,b) => b.score-a.score).filter(({hit,score}) => {
    const host = new URL(hit.source).hostname.replace(/^www\./u,''), count = hosts.get(host) ?? 0
    hosts.set(host,count+1)
    // Von der gesuchten Marke dürfen mehr Treffer aus demselben Shop kommen, meist ist es ihr eigener.
    return count < (score > 100 ? 8 : 3)
  }).map(entry => entry.hit)
}

/**
 * Schnelle Suche nach Name: eine Anfrage an die Bildersuche, Bilder sofort parallel laden und lokal prüfen. Produktseiten
 * bremsen nicht: Sie werden nur für fertige Treffer gelesen und dürfen höchstens kurz nachlaufen. Genügend gute Bilder beenden die Suche.
 */
export async function quickProducts(name: string, unwanted?: RegExp, brand = '', wanted = 8, limit = 9000) {
  const text = brand && !joined(name).includes(joined(brand)) ? brand+' '+name : name
  const start = Date.now(), found: Found[] = [], pages: Promise<unknown>[] = [], prints: string[] = [], tried = new Set<string>(), order = new Map<string,number>()
  const category = outfitGarment(text)?.category, straight = category === 'top' ? .95 : category === 'bottom' ? .92 : 0
  // Nach vier Sekunden reichen vier gute Bilder, danach zählt Tempo mehr als Auswahl.
  const enough = () => found.length >= wanted || Date.now()-start > limit || Date.now()-start > 4000 && found.length >= 4
  const load = async (hits: Hit[]) => {
    const queue = hits.filter(hit => !tried.has(hit.image))
    for (const hit of queue) order.set(hit.image,order.size)
    await Promise.all(Array.from({ length:6 },async () => {
      for (let hit = queue.shift(); hit && !enough(); hit = queue.shift()) {
        tried.add(hit.image)
        try {
          const seen = await analyzeOutfitPhoto(await importProductPhoto(largerImage(hit.image),true))
          // Schiefe Umrisse bei Oberteilen und Hosen sind meist Schattenreste.
          if (!seen.clean || seen.pixels < 60_000 || seen.mirror < straight || prints.some(print => printDistance(print,seen.print) < .1)) continue
          prints.push(seen.print)
          const entry: Found = { rank:order.get(hit.image) ?? 99, branded:Boolean(brand) && ofBrand(hit,brand), name:hitTitle(hit), source:hit.source, photo:seen.photo, mirror:seen.mirror, color:seen.draft.color ?? '' }
          found.push(entry)
          pages.push(inspectProduct(hit.source,undefined,true,false).then(product => { entry.product = product },() => undefined))
        } catch { /* Nächster Treffer */ }
      }
    }))
  }
  await load(rankHits(text,await searchProductImages(text),unwanted,brand))
  if (found.length < 2 && !enough()) await load(rankHits(text,await searchProductImages(text+' product flat lay').catch(() => []),unwanted,brand))
  await Promise.race([Promise.all(pages),new Promise(resolve => setTimeout(resolve,900).unref())])
  return found.sort((a,b) => Number(b.branded)-Number(a.branded) || a.rank-b.rank).slice(0,wanted)
}
