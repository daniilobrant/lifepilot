import type { WardrobeDraft } from './outfit-types.ts'
import { displayColor } from './garment-color.ts'

/** Selbst gezeichnete Symbolbilder in der Farbe des Teils, solange es kein sauberes Produktfoto gibt. Reine Formdaten, am Mac und am iPhone gleich. */
export type GarmentLook = Partial<Pick<WardrobeDraft,'name'|'category'|'garmentType'|'color'|'material'>>
export type GarmentShape = ['path'|'rect'|'circle', Record<string,string>]
const mix = (hex: string, by: number) => '#'+hex.slice(1).match(/../gu)!.map(part => Math.max(0,Math.min(255,Math.round(parseInt(part,16)+by))).toString(16).padStart(2,'0')).join('')

const neck = 'M140 80 Q200 132 260 80 M148 88 Q200 124 252 88'
const sleeves = 'M100 220 L108 165 M300 220 L292 165 M97 404 Q200 416 303 404 M31 376 L80 384 M369 376 L320 384 M150 280 q10 50 0 100 M250 270 q-10 50 2 110'
const longBody = 'M140 80 Q200 112 260 80 L322 108 Q350 180 372 392 L322 400 L300 220 L304 424 Q200 436 96 424 L100 220 L78 400 L28 392 Q50 180 78 108Z'
const jacketBody = 'M146 78 L118 88 L74 116 Q44 200 32 396 L84 404 L102 240 L98 430 H302 L298 240 L316 404 L368 396 Q356 200 326 116 L282 88 L254 78 L200 130Z'
const shoeBody = 'M40 330 Q38 250 60 226 Q92 240 128 226 Q180 296 268 306 Q352 314 362 356 L360 372 H44Z'

export function garmentDrawing(item: GarmentLook): { body: GarmentShape[], folds?: string } {
  const text = [item.name,item.garmentType,item.material].join(' '), has = (pattern: RegExp) => pattern.test(text)
  if (item.category==='bottom') {
    if (has(/shorts/iu)) return { body:[['path',{ d:'M122 110 H278 L312 340 L212 346 L200 250 L188 346 L88 340Z' }]], folds:'M118 134 H282 M200 134 V250 M146 134 V152 M254 134 V152 M92 322 L190 328 M308 322 L210 328' }
    if (has(/\brock\b/iu)) return { body:[['path',{ d:'M136 90 H264 Q300 240 318 400 Q200 424 82 400 Q100 240 136 90Z' }]], folds:'M130 114 H270 M160 150 L134 396 M200 150 V408 M240 150 L266 396' }
    const wide = has(/baggy|wide|weit|loose/iu)
    return { body:[['path',{ d:wide ? 'M122 40 H278 L322 464 L212 470 L200 190 L188 470 L78 464Z' : 'M122 40 H278 L304 466 L218 470 L200 190 L182 470 L96 466Z' }]],
      folds:'M120 62 H280 M200 62 V190 M146 62 V80 M254 62 V80 M124 70 Q130 104 112 118 M276 70 Q270 104 288 118 '+(wide ? 'M142 130 L128 450 M258 130 L272 450' : 'M144 130 L136 450 M256 130 L264 450') }
  }
  if (item.category==='outer') {
    if (has(/mantel|coat|parka|trench/iu)) return { body:[['path',{ d:'M150 40 L122 50 L84 74 Q56 150 48 300 L94 306 L108 170 L92 470 H308 L292 170 L306 306 L352 300 Q344 150 316 74 L278 50 L250 40 L200 96Z' }],['path',{ d:'M150 40 L132 100 L182 200 L200 96Z M250 40 L268 100 L218 200 L200 96Z' }]],
      folds:'M206 200 V470 M116 300 h44 v12 h-44z M240 300 h44 v12 h-44z' }
    return { body:[['path',{ d:jacketBody }],['path',{ d:'M146 78 L128 132 L176 190 L200 130Z M254 78 L272 132 L224 190 L200 130Z' }]],
      folds:'M200 130 V430 M98 408 H302 M120 320 l34 -14 v46 M280 320 l-34 -14 v46 M34 376 L86 384 M366 376 L314 384'+(has(/stepp|daunen/iu) ? ' M100 220 H300 M100 270 H300 M98 360 H302' : '') }
  }
  if (item.category==='shoes') {
    if (has(/stiefel|boot/iu)) return { body:[['path',{ d:'M96 110 H214 L220 268 Q300 290 350 330 Q362 350 358 378 H92Z' }],['path',{ fill:'#1c1a19', d:'M88 374 H360 Q364 400 350 402 H88Z' }]], folds:'M150 112 L158 236 L178 236 L186 112 M220 268 Q200 300 210 374' }
    const sole = 'M36 366 H366 Q372 398 350 400 H54 Q32 398 36 366Z'
    if (has(/loafer|slipper|schnür|anzugschuh/iu)) return { body:[['path',{ d:'M42 372 Q36 322 52 290 Q104 316 158 288 Q196 268 222 292 Q318 306 354 338 Q368 354 362 372Z' }],['path',{ d:'M150 292 Q194 268 224 294 L240 372 H182 Q178 326 150 292Z' }],['path',{ fill:'#1a1919', d:'M36 368 H366 Q370 388 352 390 H130 L124 400 H52 Q36 396 36 368Z' }]],
      folds:'M52 290 Q104 336 158 288 M172 314 Q204 302 230 314 M176 332 Q208 320 234 332 M240 300 Q300 316 330 352' }
    return { body:[['path',{ d:shoeBody }],['path',{ fill:'#d8d5cc', d:sole }]], folds:'M132 232 Q150 262 142 366 M150 262 l34 -16 M168 280 l34 -16 M190 292 l32 -14 M268 306 Q250 330 262 366' }
  }
  if (item.category==='accessory') {
    if (has(/gürtel|belt/iu)) return { body:[['path',{ fillRule:'evenodd', d:'M200 120 a130 130 0 1 0 .1 0Z M200 158 a92 92 0 1 1 -.1 0Z' }],['rect',{ x:'166', y:'104', width:'68', height:'70', rx:'8', fill:'#b9bdc0', stroke:'#7f8486' }]], folds:'M184 139 H236' }
    if (has(/tasche|rucksack|\bbag\b/iu)) return { body:[['path',{ fill:'none', strokeWidth:'13', d:'M140 200 V150 Q140 96 200 96 Q260 96 260 150 V200' }],['path',{ d:'M84 196 H316 L334 410 Q200 424 66 410Z' }]], folds:'M80 244 Q200 264 320 244 M190 254 h20 v26 h-20z' }
    if (has(/schal|tuch/iu)) return { body:[['path',{ d:'M196 190 L258 180 L292 436 L222 444Z' }],['path',{ d:'M112 120 Q200 74 288 120 Q312 178 262 206 Q200 230 138 206 Q88 178 112 120Z' }],['path',{ d:'M144 190 L208 200 L184 446 L112 438Z' }]], folds:'M120 134 Q200 180 280 134 M118 414 L186 422 M224 420 L288 412' }
    if (has(/mütze|beanie|\bcap\b|kappe/iu)) return { body:[['path',{ d:'M92 300 Q92 130 200 130 Q308 130 308 300Z' }],['rect',{ x:'80', y:'286', width:'240', height:'64', rx:'16' }]], folds:'M140 290 Q144 180 188 138 M260 290 Q256 180 212 138 M120 292 v54 M160 292 v54 M200 292 v54 M240 292 v54 M280 292 v54' }
    if (has(/uhr|watch/iu)) return { body:[['path',{ d:'M168 60 H232 L240 180 H160Z M160 320 H240 L232 440 H168Z' }],['circle',{ cx:'200', cy:'250', r:'78' }],['circle',{ cx:'200', cy:'250', r:'60', fill:'#f7f6f2' }]], folds:'M200 250 V210 M200 250 L230 264' }
    return { body:[['path',{ d:'M200 130 L330 250 L200 400 L70 250Z' }]], folds:'M70 250 H330 M200 130 L150 250 L200 400 L250 250Z' }
  }
  if (has(/hemd|bluse/iu)) return { body:[['path',{ d:longBody }],['path',{ d:'M146 82 L200 118 L172 150 L134 96Z M254 82 L200 118 L228 150 L266 96Z' }]], folds:sleeves+' M200 118 V428' }
  if (has(/hoodie|kapuze/iu)) return { body:[['path',{ d:longBody }],['path',{ d:'M132 92 Q128 26 200 24 Q272 26 268 92 Q236 140 200 142 Q164 140 132 92Z' }]], folds:sleeves+' M156 88 Q200 40 244 88 Q222 122 200 126 Q178 122 156 88Z M188 142 v48 M212 142 v48 M140 390 L156 314 H244 L260 390' }
  if (has(/rollkragen|turtle/iu)) return { body:[['path',{ d:longBody }],['path',{ d:'M146 88 Q144 40 158 36 Q200 26 242 36 Q256 40 254 88 Q200 118 146 88Z' }]], folds:sleeves+' M152 60 Q200 74 248 60' }
  const collar: GarmentShape[] = has(/polo/iu) ? [['path',{ d:'M146 80 L200 116 L176 150 L132 98Z M254 80 L200 116 L224 150 L268 98Z' }]] : []
  const placket = has(/henley|polo/iu) ? ' M190 120 V190 H210 V120 M200 138 v1 M200 156 v1 M200 174 v1' : ''
  const long = has(/langarm|long\s?sleeve|pullover|sweat/iu) || has(/strick/iu) && !has(/\bt-?\s?shirt/iu) || has(/henley/iu) && !has(/kurzarm|\bt-?\s?shirt/iu)
  return long ? { body:[['path',{ d:longBody }],...collar], folds:neck+' '+sleeves+placket } :
    { body:[['path',{ d:'M140 90 Q200 125 260 90 L330 125 L372 222 L312 246 L300 212 L303 420 Q200 432 97 420 L100 212 L88 246 L28 222 L70 125Z' }],...collar],
      folds:'M140 90 Q200 145 260 90 M147 98 Q200 136 253 98 M100 212 L104 170 M300 212 L296 170 M99 408 Q200 420 301 408 M150 300 q10 40 2 80 M246 280 q-8 50 4 100'+placket }
}

/** Farbverlauf und Nahtfarbe zum Teil. Sehr dunkle Teile brauchen helle Nähte, sonst verschwindet die Form. */
export function garmentTones(color = '') {
  const swatch = displayColor(color).swatch, tone = swatch && /^#[\da-f]{6}$/iu.test(swatch) ? swatch : '#aab0ab'
  const dark = tone.slice(1).match(/../gu)!.reduce((sum,part) => sum+parseInt(part,16),0) < 200
  return { stops:[['0',mix(tone,-12)],['.35',mix(tone,14)],['.7',tone],['1',mix(tone,-18)]] as const, line:mix(tone,dark ? 34 : -38) }
}
export const garmentView = '-28 -30 456 570'

const kebab = (name: string) => name.replace(/[A-Z]/gu,letter => '-'+letter.toLowerCase())
/** Dasselbe Symbolbild als eigenständiges SVG. Enthält nur feste Formen und geprüfte Farbwerte, nie Text aus dem Schrank. */
export function garmentSvg(item: GarmentLook) {
  const { stops, line } = garmentTones(item.color), { body, folds } = garmentDrawing(item)
  const shapes = body.map(([tag,attributes]) => `<${tag} ${Object.entries(attributes).map(([key,value]) => `${kebab(key)}="${value}"`).join(' ')}/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${garmentView}"><defs><linearGradient id="g" x1="0" x2="1">${stops.map(([at,color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient></defs>`
    + `<g fill="url(#g)" stroke="${line}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${shapes}${folds ? `<path d="${folds}" fill="none" stroke-opacity=".6" stroke-width="2.2"/>` : ''}</g></svg>`
}
