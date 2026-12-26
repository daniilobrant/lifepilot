// Genaue Namen stehen vor allgemeinen, damit „Marineblau“ nicht den Punkt für „Blau“ bekommt.
const colorPalette:Record<string,string>={marine:'#26314d',navy:'#26314d',dunkelblau:'#26314d',hellblau:'#a9c6e0',denim:'#4a678c',dunkelbraun:'#443027',
  weinrot:'#6f2536',bordeaux:'#782d44',burgunder:'#782d44',anthrazit:'#43474b',dunkelgrau:'#4c5053',hellgrau:'#c6c9c7',dunkelgrün:'#2b4436',oliv:'#6a6f4a',khaki:'#7d7a55',
  creme:'#ede5d3',ecru:'#ebe3d0',camel:'#b88d5b',cognac:'#9a5b33',sand:'#d3c2a2',taupe:'#8b7f73',silber:'#b9bdc0',gold:'#c9a54e',
  braun:'#765342',schwarz:'#252625',weiß:'#fffdf8',grau:'#93958f',grün:'#467057',blau:'#3d6087',rot:'#a8413e',beige:'#c7b598',rosa:'#d3a3ac',
  pink:'#c65a86',gelb:'#d5b550',orange:'#cc7436',violett:'#6d5391',lila:'#6d5391',türkis:'#3c8f8f'}
export function displayColor(value:string){
  const swatch=/#([\da-f]{6})\b/iu.exec(value)?.[0]
  const label=value.replace(/#[\da-f]{6}\b/giu,'').replace(/[|(),]+$/u,'').trim()
  const named=Object.keys(colorPalette).find(color=>label.toLocaleLowerCase('de-DE').includes(color))
  if(label||!swatch)return {label,swatch:swatch??(named?colorPalette[named]:undefined)}
  const rgb=swatch.slice(1).match(/../gu)!.map(channel=>parseInt(channel,16))
  const closest=Object.entries(colorPalette).map(([name,hex])=>({
    name,distance:hex.slice(1).match(/../gu)!.reduce((sum,channel,index)=>sum+(parseInt(channel,16)-rgb[index])**2,0),
  })).sort((a,b)=>a.distance-b.distance)[0].name
  return {label:closest.charAt(0).toUpperCase()+closest.slice(1),swatch}
}
