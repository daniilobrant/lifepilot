import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import { Problem, root } from '../runtime/settings.ts'
import { identifiedColor } from '../runtime/outfit-palette.ts'
import { outfitFields } from '../runtime/outfit-fields.ts'
import { gate, outfitUploadLimit, photoLimit, photoMime } from './outfit-import.ts'

const execute = promisify(execFile)
const tool = join(root,'dist/outfit-vision')
const turn = gate(4,'Die Bilderkennung ist beschäftigt. Versuche es gleich erneut.',40_000)

async function inFolder<T>(work: (directory: string) => Promise<T>) {
  const directory = await mkdtemp(join(tmpdir(),'lifepilot-outfit-vision-'))
  try { return await work(directory) } finally { await rm(directory,{force:true,recursive:true}).catch(()=>{}) }
}

export type WornKind = 'top'|'outer'|'coat'|'bottom'
async function processPhoto(image: Buffer, mode: 'full'|'cut'|`worn:${WornKind}`, outline?: string) {
  const fullPhoto = mode==='full'
  if (image.length > outfitUploadLimit) throw new Problem(413,'Das Foto darf höchstens 16 MB groß sein.')
  const format = photoMime(image,true).split('/')[1]
  return turn(() => inFolder(async directory => {
    try {
      const path = join(directory,'outfit.'+format)
      await writeFile(path,image,{mode:0o600,flag:'wx'})
      const formatted = join(directory,fullPhoto?'look.jpg':'prepared.png')
      const { stdout } = await execute(tool,[path,formatted,...(outline?['outline',outline]:mode==='cut'?[]:[mode])],{maxBuffer:64_000,timeout:20_000})
      const photo = await readFile(formatted)
      if (photo.length > photoLimit || photoMime(photo) !== (fullPhoto?'image/jpeg':'image/png')) throw Error()
      return {photo,stdout}
    } catch {
      throw new Problem(422,'Das Foto konnte nicht verarbeitet werden. Versuche ein anderes Bild.')
    }
  }))
}

export async function prepareFullOutfitPhoto(image: Buffer) {
  return (await processPhoto(image,'full')).photo
}

/** Ausschnitte aus einem aufrecht stehenden JPEG, mit etwas Rand. Angaben als Anteile der Bildgröße. */
export async function cropPhoto(image: Buffer, boxes: { left: number, top: number, width: number, height: number }[]) {
  return turn(() => inFolder(async directory => {
    const path = join(directory,'ganz.jpg')
    await writeFile(path,image,{mode:0o600,flag:'wx'})
    const { stdout } = await execute('/usr/bin/sips',['-g','pixelWidth','-g','pixelHeight',path],{timeout:8_000})
    const [width,height] = [/pixelWidth: (\d+)/u,/pixelHeight: (\d+)/u].map(side => Number(side.exec(stdout)?.[1]))
    if (!width || !height) throw new Problem(422,'Das Foto konnte nicht verarbeitet werden.')
    const crops: Buffer[] = []
    for (const [index,box] of boxes.entries()) {
      const edge = .03, left = Math.max(0,box.left-edge), top = Math.max(0,box.top-edge), right = Math.min(1,box.left+box.width+edge), bottom = Math.min(1,box.top+box.height+edge)
      const output = join(directory,index+'.jpg')
      await execute('/usr/bin/sips',['-c',String(Math.max(40,Math.floor((bottom-top)*height))),String(Math.max(40,Math.floor((right-left)*width))),
        '--cropOffset',String(Math.max(1,Math.floor(top*height))),String(Math.max(1,Math.floor(left*width))),path,'--out',output],{timeout:8_000})
      crops.push(await readFile(output))
    }
    return crops
  }))
}

/** Nummerierter Kontaktbogen (JPEG): zuerst die Vorlage, dann die Treffer 1, 2, 3 … */
export async function garmentSheet(images: Buffer[]) {
  return turn(() => inFolder(async directory => {
    const paths = await Promise.all(images.slice(0,16).map(async (image,index) => {
      const path = join(directory,index+'.png')
      await writeFile(path,image,{mode:0o600,flag:'wx'})
      return path
    }))
    const output = join(directory,'sheet.jpg')
    await execute(tool,['sheet',output,...paths],{timeout:20_000})
    return readFile(output)
  }))
}

/** Abstand zweier Bildmerkmale (0 = gleich). Ohne Merkmal gilt das Bild als unähnlich. */
export function printDistance(left: string, right: string) {
  const bytes = [left,right].map(value => Buffer.from(value,'base64'))
  if (!bytes[0].length || bytes[0].length !== bytes[1].length) return 9
  let sum = 0
  for (let i = 0; i + 4 <= bytes[0].length; i += 4) sum += (bytes[0].readFloatLE(i)-bytes[1].readFloatLE(i))**2
  return Math.sqrt(sum)
}

/** Umriss als Text für das Freistellwerkzeug: Anteile 0–1, erst das Teil, dann Punkte, die nicht dazugehören. */
export type Outline = { shape: [number,number][], other: [number,number][] }
const outlineText = ({shape,other}: Outline) => [shape,other].map(list => list.map(([x,y]) => x.toFixed(4)+','+y.toFixed(4)).join(';')).filter(Boolean).join('|')

export async function analyzeOutfitPhoto(image: Buffer, worn?: WornKind | Outline) {
  const {photo,stdout} = await processPhoto(image,typeof worn==='string' ? `worn:${worn}` : 'cut',typeof worn==='object' ? outlineText(worn) : undefined)
  const seen = JSON.parse(stdout)
  const { lines, labels, color, feature, containsPerson, checkedPeople } = seen
  if (!Array.isArray(lines) || !Array.isArray(labels)) throw new Problem(422,'Die Analyse lieferte kein lesbares Ergebnis.')
  const text = lines.filter(value=>typeof value==='string').join('\n').slice(0,3200)
  const draft = outfitFields(text, labels.filter(label=>typeof label === 'string').slice(0,20),
    typeof color === 'string' ? identifiedColor(color) : '')
  const personFree = checkedPeople===true && containsPerson===false
  const palette = (Array.isArray(seen.palette) ? seen.palette : []) as {hex:string,share:number}[]
  return {draft,photo,feature,recognizedText:text,personFree,palette,print:String(seen.print ?? ''),
    /** Nur das Teil, ohne Person, sauber freigestellt und an keiner Seite abgeschnitten. */
    clean: personFree && seen.cutout===true && Number(seen.cropped)<=.05 && Number(seen.fill)>=.25,
    /** Vom Modelfoto geschnitten: nur brauchbar, wenn ein vollständiges Stück ohne Lücken übrig bleibt. */
    wornClean: seen.method==='worn' && Number(seen.cropped)<=.06 && Number(seen.whole)>=.9 && Number(seen.fill)>=.6 && Number(seen.skin)<=.3,
    /** Spiegelgleichheit des Umrisses, 1 = perfekt. Schattenreste und Ausrisse drücken den Wert. */
    mirror: Number(seen.mirror) || 0,
    cutout: seen.cutout===true, cropped:Number(seen.cropped), pixels:Number(seen.width)*Number(seen.height)}
}

/** Schnittart für ein Teil, das auf dem Foto getragen wird. Schuhe und Accessoires lassen sich so nicht lösen. */
export function wornKind(category?: string, name = ''): WornKind | undefined {
  if (category==='outer') return /mantel|coat|parka|trench/iu.test(name) ? 'coat' : 'outer'
  return category==='top' || category==='bottom' ? category : undefined
}
