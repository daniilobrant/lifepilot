import assert from 'node:assert/strict'
import { test } from 'node:test'
import { garmentTitle } from '../../../hub/runtime/garment-title.ts'

// Alle Namen sind erfunden.
test('Shop names become short titles while own names stay untouched', () => {
  for (const [name,color,expected] of [
    ['Feinstrick Pullover (Rollkragen) für Damen | Musterladen','Olivgrün','Olivgrüner Rollkragenpullover'],
    ['Jacke Regular Fit In Lederoptik P01234567','Braun','Braune Jacke in Lederoptik'],
    ['MUSTER DESIGN Steppjacke mit Kapuze in Blau','Blau','Blaue Steppjacke'],
    ['Musterfrau Regular Fit Henley-T-Shirt in Weinrot','Weinrot','Weinrotes Henley-Shirt'],
    ['Muster – Mia – Mantel aus Wollmix in Grau mit Gürtel','Grau','Grauer Wollmantel'],
    ['Leichter Daunenparka für Damen','Olivgrün','Olivgrüner Daunenparka'],
    ['Baggy pants for women','Blau','Blaue Baggy-Hose'],
    ['Bundfaltenhose (Regular, kurz)','Grau','Graue Bundfaltenhose'],
    ['MUSTER, MIA TASSEL LOAFER, BRAUN','Braun','Braune Tassel-Loafer'],
    ['Sneakers Muster Runner - AB1234-567','Weiß','Muster Runner'],
    ['Musterfrau Regular Fit Henley-T-Shirt in Creme','Creme','Henley-Shirt in Creme'],
    ['Lieblingspulli vom Flohmarkt','Rot','Lieblingspulli vom Flohmarkt'],
    ['T-Shirt aus schwerer Baumwolle','Weiß','T-Shirt aus schwerer Baumwolle'],
  ]) assert.equal(garmentTitle({ name, color }),expected)
})
