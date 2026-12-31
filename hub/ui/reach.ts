/** Ein Weg zum LifePilot-Dienst für alle Bereiche: verständliche Meldungen statt Browser-Rohtexten. */
export const unreachable='LifePilot ist gerade nicht erreichbar. Deine Eingaben bleiben stehen. Versuch es gleich noch einmal.'
export const tooSlow='Das hat zu lange gedauert. Versuch es gleich noch einmal.'
export const reasonText=(cause:unknown)=>cause instanceof DOMException&&cause.name==='TimeoutError'?tooSlow:cause instanceof TypeError?unreachable:cause instanceof Error?cause.message:unreachable
const pause=(ms:number)=>new Promise(done=>setTimeout(done,ms))

/** Wie fetch. Lesende Anfragen versuchen es nach einer kurzen Pause einmal selbst, etwa während eines Neustarts; Änderungen nie. */
export async function reach(input:string,init?:RequestInit,wait=900):Promise<Response>{
  const reading=(init?.method??'GET')==='GET'
  for(let attempt=0;;attempt++){
    try{return await fetch(input,init)}
    catch(cause){
      if(init?.signal?.aborted&&!(cause instanceof DOMException&&cause.name==='TimeoutError'))throw cause
      if(reading&&!attempt&&cause instanceof TypeError){await pause(wait);continue}
      throw new Error(reasonText(cause),{cause})
    }
  }
}
/** Antwort als JSON. Kommt etwas anderes zurück, war es nicht der LifePilot-Dienst. */
export async function readJson(response:Response):Promise<any>{
  try{return await response.json()}catch(cause){throw new Error(unreachable,{cause})}
}
