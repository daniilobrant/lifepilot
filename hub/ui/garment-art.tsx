import { createElement, useId } from 'react'
import { garmentDrawing, garmentTones, garmentView, type GarmentLook } from '../runtime/garment-shapes.ts'

/** Symbolbild in der Farbe des Teils, solange es kein sauberes Produktfoto gibt. */
export function GarmentArt({ item, alt = '' }: { item: GarmentLook, alt?: string }) {
  const id = useId(), { stops, line } = garmentTones(item.color), { body, folds } = garmentDrawing(item)
  return <svg className="garment-art" viewBox={garmentView} {...(alt ? { role:'img', 'aria-label':alt } : { 'aria-hidden':true })}>
    <defs><linearGradient id={id} x1="0" x2="1">{stops.map(([at,color]) => <stop key={at} offset={at} stopColor={color}/>)}</linearGradient></defs>
    <g fill={`url(#${id})`} stroke={line} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">{body.map(([tag,attributes],index) => createElement(tag,{ key:index, ...attributes }))}
      {folds ? <path d={folds} fill="none" strokeOpacity=".6" strokeWidth="2.2"/> : null}</g></svg>
}
