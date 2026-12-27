/**
 * Reisebilder kommen immer aus derselben freien Quelle: Wikipedia und Wikimedia Commons. Beide sind kostenlos, brauchen kein Konto
 * und nennen Urheber und Lizenz. Übertragen werden nur Namen von Orten und Gerichten, nie Reisedaten oder Angaben zur Person.
 */
export type PictureWish = { id: string, kind: 'city' | 'sight' | 'food', name: string, place: string, wiki?: string, known?: boolean, local?: string }
export type TravelPicture = { title: string, page: string, author: string, license: string, licenseUrl: string, photo: Buffer }
type Point = { lat: number, lon: number }
type Page = { title: string, index?: number, missing?: boolean, pageimage?: string, coordinates?: Point[], pageprops?: { disambiguation?: string } }
type Hit = { wish: PictureWish, file: string }
type Fetch = typeof fetch

const agent = { 'User-Agent': 'LifePilot/1.11 (private local app)', Accept: 'application/json' }
const pause = (ms: number) => new Promise(done => setTimeout(done, ms))
const fold = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/gu, 'ss').toLocaleLowerCase('de-DE')
const small = new Set(['und', 'the', 'der', 'die', 'das', 'mit', 'con', 'von', 'and', 'del', 'des', 'les', 'los', 'las', 'in', 'im', 'am', 'zum', 'zur', 'bei', 'aus', 'nach', 'art'])
export const nameWords = (value: string) => [...new Set(fold(value).split(/[^\p{L}\p{N}]+/u).filter(word => word.length > 2 && !small.has(word)))]
/** Anteil der Wörter des gesuchten Namens, die im Fund stehen (Wortanfänge zählen: „Gulasch“ und „Gulaschsuppe“). */
export function overlap(wanted: string, found: string) {
  const left = nameWords(wanted), right = nameWords(found)
  if (!left.length || !right.length) return 0
  const same = (a: string, b: string) => a === b || Math.min(a.length, b.length) >= 5 && (a.startsWith(b) || b.startsWith(a))
  return left.filter(word => right.some(other => same(word, other))).length / left.length
}
export function kilometers(a: Point, b: Point) {
  const rad = Math.PI / 180, x = Math.sin((b.lat - a.lat) * rad / 2), y = Math.sin((b.lon - a.lon) * rad / 2)
  return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * y * y))
}
const useless = /\.(?:svg|gif|tiff?|webm|ogv|pdf)$|(?:^|[_\s-])(?:logo|locator|map|karte|flag|coat[_\s]of[_\s]arms|wappen|plan)(?:[_\s.-]|$)/iu
const plain = (value: unknown, limit: number) => typeof value === 'string' ? value.replace(/<[^>]*>/gu, ' ').replace(/&amp;/gu, '&').replace(/&(?:#\d+|\w+);/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, limit) : ''
const https = (value: unknown) => { try { const url = new URL(String(value).replace(/^\/\//u, 'https://').replace(/^http:/u, 'https:')); return url.protocol === 'https:' && !url.username && !url.port ? url.href.slice(0, 500) : '' } catch { return '' } }

/** Alle Anfragen laufen nacheinander mit Abstand; bittet Wikimedia um eine Pause, wird sie eingehalten. */
let line: Promise<unknown> = Promise.resolve()
function queued<T>(job: () => Promise<T>, gap: number): Promise<T> {
  const next = line.then(job, job)
  line = next.then(() => pause(gap), () => pause(gap))
  return next
}
async function request(url: URL, signal: AbortSignal, load: Fetch, gap: number, headers: Record<string, string> = agent) {
  return queued(async () => {
    for (let round = 0; ; round++) {
      const response = await load(url, { headers, redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]) })
      if (response.status !== 429 && response.status !== 503 || round === 3) return response
      await response.body?.cancel().catch(() => {})
      const wait = Number(response.headers.get('retry-after'))
      await pause(Math.min(65_000, Math.max(gap, (Number.isFinite(wait) && wait > 0 ? wait : 4 * (round + 1)) * 1000)))
    }
  }, gap)
}
async function bytes(response: Response, limit: number) {
  if (!response.ok || !response.body) throw new Error('Wikimedia antwortet gerade nicht.')
  const parts: Uint8Array[] = []
  let size = 0
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength
    if (size > limit) throw new Error('Die Antwort ist zu groß.')
    parts.push(chunk)
  }
  return Buffer.concat(parts)
}

export async function findTravelPictures(wishes: PictureWish[], signal: AbortSignal, found: (id: string, picture: TravelPicture | null) => void, load: Fetch = fetch, gap = 700) {
  const ask = async (host: `${string}.wikipedia.org` | 'commons.wikimedia.org', params: Record<string, string>) => {
    const url = new URL(`https://${host}/w/api.php`)
    url.search = new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', ...params }).toString()
    const data = JSON.parse((await bytes(await request(url, signal, load, gap), 1_500_000)).toString('utf8')) as { error?: unknown, query?: { categorymembers?: { title: string }[], pages?: Page[], redirects?: { from: string, to: string }[], normalized?: { from: string, to: string }[] } }
    // Eine überlastete Suche antwortet mit Status 200 und einem Fehler. Das heißt nicht, dass es kein Bild gibt.
    if (data.error) throw new Error('Wikimedia ist gerade beschäftigt.')
    return data.query ?? {}
  }
  const details = { prop: 'pageimages|coordinates|pageprops', piprop: 'name', pilicense: 'free', pilimit: '50', colimit: '50', ppprop: 'disambiguation' }
  const hits: Hit[] = []
  let open = [...wishes], centre: Point | undefined
  const placed = new Set<PictureWish>(), distant = new Set<PictureWish>()
  const cities = [...new Set(wishes.flatMap(wish => [wish.place.split(',')[0]!, ...(wish.kind === 'city' && wish.wiki ? [wish.wiki] : [])]).map(fold))]
  const fits = (wish: PictureWish, page: Page) => {
    if (page.missing || !page.pageimage || useless.test(page.pageimage) || page.pageprops?.disambiguation !== undefined) return false
    const point = page.coordinates?.[0]
    if (wish.kind === 'food') return !point
    // Sehenswürdigkeiten müssen auf der Karte in der Nähe des Ziels liegen, sonst ist es ein gleichnamiger Ort oder eine Person.
    return Boolean(point) && (wish.kind === 'city' || !centre || kilometers(centre, point!) <= 160)
  }
  const take = (wish: PictureWish, page: Page) => { if (!wish.known) hits.push({ wish, file: page.pageimage! }); open = open.filter(entry => entry !== wish) }

  // Urheber und Lizenz gesammelt lesen, dann das verkleinerte Foto laden. Läuft nach jeder Stufe, damit fertige Treffer nicht auf langsame Suchen warten.
  const deliver = async (hits: Hit[]) => {
    for (const [width, group] of [['960', hits.filter(hit => hit.wish.kind === 'city')], ['500', hits.filter(hit => hit.wish.kind !== 'city')]] as const) {
      for (let start = 0; start < group.length; start += 40) {
        const part = group.slice(start, start + 40), clean = (name: string) => name.replaceAll('_', ' ')
        const result = await ask('en.wikipedia.org', { titles: [...new Set(part.map(hit => 'File:' + clean(hit.file)))].join('|'), prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: width, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl' })
        const infos = new Map((result.pages ?? []).map(page => [clean(page.title.replace(/^[^:]+:/u, '')), (page as Page & { imageinfo?: Record<string, any>[] }).imageinfo?.[0]]))
        for (const hit of part) {
          const info = infos.get(clean(hit.file)) ?? infos.get(clean(hit.file).replace(/^./u, letter => letter.toUpperCase()))
          const address = info && https(info.thumburl), meta = info?.extmetadata ?? {}, license = plain(meta.LicenseShortName?.value, 60)
          if (!address || !/^(?:upload|thumb)\.wikimedia\.org$/u.test(new URL(address).hostname) || !license || !/^image\/(?:jpeg|png|webp)$/u.test(String(info.mime))) { found(hit.wish.id, null); continue }
          try {
            const response = await request(new URL(address), signal, load, Math.min(gap, 200), { 'User-Agent': agent['User-Agent'] })
            const photo = await bytes(response, 3_000_000)
            if (!imageType(photo)) throw new Error('Kein Bild.')
            found(hit.wish.id, { title: clean(hit.file).slice(0, 200), page: https(info.descriptionurl), author: plain(meta.Artist?.value, 120), license, licenseUrl: https(meta.LicenseUrl?.value), photo })
          } catch (error) { if (signal.aborted) throw error /* sonst beim nächsten Öffnen erneut versuchen */ }
        }
      }
    }
  }

  // 1. Genannte Artikel gesammelt nachschlagen: ein Aufruf für bis zu 40 Orte. „hu:Somlói galuska“ meint die ungarische Wikipedia.
  const articles = open.flatMap(wish => {
    const match = /^(?:([a-z]{2,3}):)?([^|#<>[\]{}]+)$/u.exec(wish.wiki ?? '')
    return match ? [{ wish, language: match[1] ?? 'en', title: match[2]!.trim() }] : []
  }).sort((a, b) => Number(b.wish.kind === 'city') - Number(a.wish.kind === 'city'))
  for (const language of [...new Set(articles.map(entry => entry.language))]) {
    const named = articles.filter(entry => entry.language === language)
    for (let start = 0; start < named.length; start += 40) {
      const part = named.slice(start, start + 40)
      const result = await ask(`${language}.wikipedia.org`, { titles: [...new Set(part.map(entry => entry.title))].join('|'), redirects: '1', ...details }).catch(error => { if (signal.aborted || language === 'en') throw error; return {} as Awaited<ReturnType<typeof ask>> })
      const pages = new Map((result.pages ?? []).map(page => [page.title, page]))
      const steps = new Map([...(result.normalized ?? []), ...(result.redirects ?? [])].map(step => [step.from, step.to]))
      const resolve = (title: string) => { for (let i = 0; i < 4 && steps.has(title); i++) title = steps.get(title)!; return pages.get(title) }
      for (const { wish, title } of part) {
        const page = resolve(title)
        if (wish.kind === 'city' && page?.coordinates?.[0]) centre = page.coordinates[0]
        if (page?.coordinates?.[0] && centre && kilometers(centre, page.coordinates[0]) > 160) distant.add(wish)
        if (page && fits(wish, page)) take(wish, page)
        else if (centre && page?.coordinates?.[0] && kilometers(centre, page.coordinates[0]) <= 160) placed.add(wish)
      }
    }
  }
  await deliver(hits.splice(0))
  // Regionale Gerichte und Orte stehen oft nur in der Wikipedia des Landes. Auch das geht gesammelt und ohne Suche.
  const local = wishes.find(wish => /^[a-z]{2}$/u.test(wish.local ?? ''))?.local
  const regional = open.filter(wish => wish.kind !== 'city' && !/[|#<>[\]{}]/u.test(wish.name))
  if (local && (local !== 'en' || regional.some(wish => !wish.wiki))) for (let start = 0; start < regional.length; start += 40) {
    const part = regional.slice(start, start + 40)
    const result = await ask(`${local}.wikipedia.org`, { titles: [...new Set(part.map(wish => wish.name))].join('|'), redirects: '1', ...details }).catch(error => { if (signal.aborted) throw error; return {} as Awaited<ReturnType<typeof ask>> })
    const pages = new Map((result.pages ?? []).map(page => [page.title, page])), steps = new Map([...(result.normalized ?? []), ...(result.redirects ?? [])].map(step => [step.from, step.to]))
    for (const wish of part) {
      let title = wish.name
      for (let i = 0; i < 4 && steps.has(title); i++) title = steps.get(title)!
      const page = pages.get(title)
      if (page && (wish.kind === 'food' || centre) && fits(wish, page)) take(wish, page)
    }
  }
  await deliver(hits.splice(0))
  // 2. Artikel ohne Titelbild und Gerichte: direkt in der gleichnamigen Commons-Kategorie nachsehen, ganz ohne Suche.
  // Ist die Lage nicht bestätigt, muss der Dateiname auch die Stadt nennen.
  for (const wish of open.filter(entry => entry.kind === 'food' || entry.kind === 'sight' && !distant.has(entry))) {
    const names = [...new Set([wish.wiki?.replace(/^[a-z]{2,3}:/u, ''), wish.name])].filter((name): name is string => !!name && !/[|#<>[\]{}]/u.test(name))
    for (const name of names) {
      const words = nameWords(name)
      const files = (await ask('commons.wikimedia.org', { list: 'categorymembers', cmtype: 'file', cmlimit: '500', cmtitle: 'Category:' + name })).categorymembers ?? []
      const file = words.length ? files.map(entry => entry.title.replace(/^File:/u, '')).filter(title => /\.jpe?g$/iu.test(title) && !useless.test(title) && overlap(name, title) === 1 && (wish.kind === 'food' || placed.has(wish) || cities.some(city => fold(title).includes(city))))
        .sort((a, b) => nameWords(a).length - nameWords(b).length)[0] : undefined
      if (file) { hits.push({ wish, file }); open = open.filter(entry => entry !== wish); break }
    }
  }
  await deliver(hits.splice(0))
  // 3. Was fehlt, einzeln suchen, mit großem Abstand. Ist Wikimedia beschäftigt, kommt das nächste Bild dran; der Rest folgt beim nächsten Durchlauf.
  const searched: PictureWish[] = []
  let busy = 0, failure: unknown
  const slow = async (host: 'de.wikipedia.org' | 'commons.wikimedia.org', params: Record<string, string>) => { const result = await ask(host, params); await pause(gap * 4); return result }
  for (const wish of [...open].sort((a, b) => Number(b.kind === 'city') - Number(a.kind === 'city'))) {
    if (busy >= 3) break
    try {
      const city = wish.place.split(',')[0]
      const result = await slow('de.wikipedia.org', { generator: 'search', gsrsearch: wish.kind === 'sight' ? wish.name + ' ' + city : wish.name, gsrlimit: '4', gsrnamespace: '0', ...details })
      const pages = (result.pages ?? []).sort((a, b) => (a.index ?? 9) - (b.index ?? 9))
      const page = pages.find(entry => fits(wish, entry) && fold(entry.title) !== fold(wish.kind === 'sight' ? city : '') && Math.max(overlap(wish.name, entry.title), overlap(entry.title.replace(/\(.*\)/u, ''), wish.name)) >= .6)
      if (wish.kind === 'city' && page?.coordinates?.[0]) centre = page.coordinates[0]
      if (page) take(wish, page)
      else if (wish.kind !== 'city' && nameWords(wish.name).length) {
        // Regionale Gerichte und kleine Orte haben oft keinen Artikel, aber Fotos bei Commons.
        const more = await slow('commons.wikimedia.org', { generator: 'search', gsrsearch: wish.name + (wish.kind === 'sight' ? ' ' + city : '') + ' filetype:bitmap', gsrnamespace: '6', gsrlimit: '6' })
        const file = (more.pages ?? []).sort((a, b) => (a.index ?? 9) - (b.index ?? 9)).map(entry => entry.title.replace(/^File:/u, '')).find(title => !useless.test(title) && overlap(wish.name, title) === 1)
        if (file) { hits.push({ wish, file }); open = open.filter(entry => entry !== wish) }
      }
      searched.push(wish)
      await deliver(hits.splice(0))
      busy = 0
    } catch (error) { if (signal.aborted) throw error; failure = error; busy++; await pause(gap * 8) }
  }
  for (const wish of searched) if (open.includes(wish) && !wish.known) found(wish.id, null)
  if (failure) throw failure
}
export function imageType(photo: Uint8Array) {
  const bytes = Buffer.from(photo.buffer, photo.byteOffset, Math.min(photo.byteLength, 12))
  return bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : bytes.subarray(0, 4).toString('hex') === '89504e47' ? 'image/png'
    : bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP' ? 'image/webp' : ''
}
