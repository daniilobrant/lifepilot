import type {NewsItem} from '../runtime/news-types.ts'

/** Gemerkte Meldungen überdauern das tägliche Briefing. Sie liegen nur in diesem Browser auf dem Mac. */
export type SavedStory=Pick<NewsItem,'headline'|'summary'|'url'|'source'|'published'>
const place='lifepilot-news-gemerkt',MOST=30
export function savedStories():SavedStory[]{
  try{const list=JSON.parse(localStorage.getItem(place)??'[]');return Array.isArray(list)?list.filter(item=>typeof item?.headline==='string'&&/^https:\/\//u.test(item?.url)).slice(0,MOST):[]}catch{return []}
}
/** Merkt eine Meldung oder nimmt sie wieder heraus; Neues steht oben. */
export function toggleStory(list:SavedStory[],item:SavedStory):SavedStory[]{
  const without=list.filter(entry=>entry.url!==item.url)
  const next=without.length<list.length?without:[{headline:item.headline,summary:item.summary,url:item.url,source:item.source,published:item.published},...without].slice(0,MOST)
  try{localStorage.setItem(place,JSON.stringify(next))}catch{/* Ohne Speicher gilt die Liste bis zum Neuladen. */}
  return next
}
