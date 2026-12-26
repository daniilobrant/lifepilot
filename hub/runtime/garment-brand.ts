import type { WardrobeDraft } from './outfit-types.ts'

/** Marken, die am Anfang eines Produktnamens stehen (so schreiben es ASOS und andere Händler). Längere Namen zuerst. */
const leading = ['ASOS DESIGN','ASOS EDITION','Topman','Topshop','Bershka','Weekday','Monki','Gina Tricot','Pull&Bear','Stradivarius','Mango','Zara','COS','ARKET','H&M','Uniqlo','Nike','Adidas','New Balance','Asics','Puma',
  'Reebok','Converse','Vans','Levi’s','Levi\'s','Carhartt','Dickies','Tommy Hilfiger','Tommy Jeans','Calvin Klein','Lacoste','Ralph Lauren','Polo Ralph Lauren','Jack & Jones','Selected Homme','Only & Sons','River Island',
  'New Look','Collusion','Abercrombie & Fitch','Hollister','Dr. Martens','Esprit','s.Oliver','Trigema','Marc O’Polo','The North Face','Patagonia','Columbia','Reclaimed Vintage'].sort((a,b) => b.length-a.length)
/** Shops, die nur die eigene Marke führen: Dort ist der Shop zugleich die Marke. */
const ownShops: [RegExp,string][] = [[/(?:^|\.)zara\.com$/iu,'Zara'],[/(?:^|\.)uniqlo\.com$/iu,'UNIQLO'],[/(?:^|\.)weekday\.com$/iu,'Weekday'],[/(?:^|\.)bershka\.com$/iu,'Bershka'],[/(?:^|\.)hm\.com$/iu,'H&M'],
  [/(?:^|\.)cos\.com$/iu,'COS'],[/(?:^|\.)arket\.com$/iu,'ARKET'],[/(?:^|\.)mango\.com$/iu,'Mango'],[/(?:^|\.)adidas\.(?:de|com)$/iu,'Adidas'],[/(?:^|\.)nike\.com$/iu,'Nike'],[/(?:^|\.)skagenclothing\.de$/iu,'Skagen Clothing']]
const ownMerchants = /^(?:zara|uniqlo|weekday|bershka|h&m|cos|arket|mango|adidas|nike)$/iu

/** Marke eines Teils: selbst eingetragen, sonst aus Produktname, Shopadresse oder Bestellung. Ohne sicheren Hinweis bleibt sie leer. */
export function garmentBrand(item: Partial<Pick<WardrobeDraft,'name'|'brand'|'source'>>, merchant = '') {
  if (item.brand) return item.brand
  const name = (item.name ?? '').toLocaleLowerCase('de-DE')
  const found = leading.find(brand => name.startsWith(brand.toLocaleLowerCase('de-DE')) && !/[\p{L}\p{N}]/u.test(name[brand.length] ?? ' '))
  if (found) return found
  let host = ''
  try { host = item.source ? new URL(item.source).hostname : '' } catch { /* keine brauchbare Adresse */ }
  return ownShops.find(([pattern]) => host && pattern.test(host))?.[1] ?? (ownMerchants.test(merchant) ? merchant : '')
}
