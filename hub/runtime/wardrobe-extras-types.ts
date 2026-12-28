export const saleConditions = ['Neu mit Etikett','Neu ohne Etikett','Sehr gut','Gut','Mit Gebrauchsspuren'] as const
export const priceClasses = ['Basic / Fast Fashion','Marke','Premium / Designer','Sneaker / Sammlerstück','Vintage'] as const
export const fragranceProfiles = ['Frisch','Ausgewogen','Warm & intensiv'] as const
export const fragranceOccasions = ['Alltag','Büro','Sport & Freizeit','Date','Feier'] as const
export const fragranceSeasons = ['Frühling','Sommer','Herbst','Winter'] as const
export const fragranceTimes = ['Tagsüber','Abends'] as const
export const scentIntensities = ['Dezent · 3–4 Sprühstöße','Mittel · 2–3 Sprühstöße','Kräftig · 2 Sprühstöße','Sehr kräftig · 1–2 Sprühstöße'] as const
const und = (list:string[])=>list.length>1 ? list.slice(0,-1).join(', ')+' und '+list.at(-1) : list[0]??''
export const seasonText = (seasons:string[])=>seasons.length===4 ? 'Ganzjährig' : und(seasons)
export const timeText = (times:string[])=>times.length===2 ? 'Tagsüber und abends' : times[0]??''
/** Von der KI gefundene oder selbst eingetragene Texte. Ohne sie leitet LifePilot die Angaben aus den Duftnoten ab. */
export type ScentFacts = {character:string,purpose:string,intensity:string}

export type FragranceDraft = {
  name:string, brand:string, description:string, notes:string, pairing?:string, containerMl:number|null, source:string,
  profile:typeof fragranceProfiles[number], occasions:string[], seasons:string[], times:string[],
  facts?:ScentFacts, /** Tag der letzten Suche ohne Treffer. */ searched?:string,
}
export type ScentUsage = {character:string,purpose:string,intensity:string,timing:string,seasonText:string}
export type Fragrance = FragranceDraft & {id:string, tagsConfirmed?:boolean, guide?:ScentUsage, /** Die KI sucht gerade die Angaben. */ searching?:boolean}
export type ScentChoice = {id:string,name:string,brand:string,reason:string,pairing?:string,usage?:ScentUsage}
export type ResaleDraft = {
  id:string,name:string,state:'selling'|'sold',condition:string,flaws:string,originalPrice:number|null,askingPriceCents:number|null,
  created:string,sold:string|null,hasPhoto:boolean, hasOwnPhoto:boolean,listing:{title:string,description:string,minimum:number,maximum:number,start:number},
  priceClass:string,quantity:number,estimateNote:string,
}
