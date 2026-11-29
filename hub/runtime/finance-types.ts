export const financeKinds = {income:'Einnahme', fixed:'Fixkosten', subscription:'Abo', expense:'Ausgabe'} as const
export type FinanceKind = keyof typeof financeKinds
/** Eine gemeinsame Kategorienliste für Formular, Verteilung und Auswertung. „Sonstiges“ steht immer zuletzt. */
export const budgetCategories = ['Wohnen & Haushalt','Lebensmittel & Einkauf','Essen & Trinken','Transport & Mobilität','Shopping','Gesundheit & Pflege',
  'Bildung & Arbeit','Versicherung & Verwaltung','Abos','Freunde & Familie','Sonstiges'] as const
export type BudgetCategory = typeof budgetCategories[number]
export const financeCategories:string[] = [...budgetCategories]
const legacyCategories:Record<string,BudgetCategory> = {'Lebensmittel':'Lebensmittel & Einkauf','Mobilität':'Transport & Mobilität','Freizeit & Abos':'Abos',
  'Freizeit & Kultur':'Sonstiges','Shopping & Alltag':'Shopping'}
/** Ältere Kategorienamen werden auf die heutige Liste abgebildet. */
export const canonicalCategory=(category:string)=>legacyCategories[category]??category

export function budgetCategory(entry: Pick<FinanceDraft,'title'|'category'|'kind'>):BudgetCategory {
  const stated=canonicalCategory(entry.category)
  const match=budgetCategories.find(category=>category===stated)
  if(match && match!=='Sonstiges')return match
  const label=(entry.title+' '+entry.category).toLocaleLowerCase('de-DE').normalize('NFD').replace(/\p{M}/gu,'')
  if(/versicherung|rundfunk|steuer|finanzamt|behorde|amtlich|gebuhr|passgebuhr|verwaltung/u.test(label))return 'Versicherung & Verwaltung'
  if(/kontaktlins|apotheke|gesundheit|medikament|zahnarzt|arzt|pflege|therapie|brille/u.test(label))return 'Gesundheit & Pflege'
  if(/miete|wohnung|strom|heiz|nebenkosten|haushalt|internet|wasserabschlag/u.test(label))return 'Wohnen & Haushalt'
  if(/zug|bus|bahn|tanken|tank|tankstell|mobilitat|fahrkarte|park|auto/u.test(label))return 'Transport & Mobilität'
  if(/semester|hochschule|studium|bildung|arbeitsmaterial|kurs|fortbildung/u.test(label))return 'Bildung & Arbeit'
  if(/restaurant|essen|kaffee|d[oö]ner|b[aä]cker|gastro/u.test(label))return 'Essen & Trinken'
  if(/lebensmittel|supermarkt|einkauf/u.test(label))return 'Lebensmittel & Einkauf'
  if(entry.kind==='subscription'||/fitness|gym|volleyball|streaming|abo\b/u.test(label))return 'Abos'
  if(/shopping|kleidung|zalando|amazon|bestellung|trikot|schuhe/u.test(label))return 'Shopping'
  return 'Sonstiges'
}
export type FinanceDraft = {
  kind: FinanceKind, title: string, cents: number, cycle: 'monthly'|'yearly',
  category: string, date: string|null, dueDay: number|null, noticeDays: number|null, renewal: string|null,
  local: boolean, note: string, refund?:boolean, sourceKey?:string,
}
export type FinanceEntry = FinanceDraft & {id:string, month:string, until:string|null, revision:number}
export type FinanceSettings = {location:string, buffer:number|null, target:number|null, variablePlan:number|null,
  /** Monatlicher Sparplan in Cent; zählt wie Fixkosten. */ savingsPlan:number|null,
  /** Erster Monat (JJJJ-MM), ab dem der Sparplan gilt. */ savingsFrom:string|null,
  /** Tag im Monat, an dem das Gehalt eintrifft. */ payday:number|null,
  /** Ziel für den Notgroschen in Monaten der Fixkosten. */ emergencyMonths:number|null,
  /** Bisherige Rücklage in Cent. */ emergencyFund:number|null,
  /** Gewünschte Sparquote in Prozent vom festen Einkommen. */ savingsRate:number|null,
  /** Sparziele mit Zielbetrag, bisher gespart und optionalem Monat (JJJJ-MM). */ goals:FinanceGoal[],
  /** Monatslimits je Ausgabenkategorie in Cent. */ limits:Record<string,number>, revision:number}
export type FinanceGoal = {name:string, target:number, saved:number, due:string|null}
export type FinanceTotals = {hasEntries?:boolean, month:string, income:number, fixed:number, subscriptions:number, variable:number, savings:number, spending:number, balance:number,
  /** Feste Einnahmen (Gehalt) als verlässliche Grundlage. */ base:number,
  /** Zugeordnete variable Einnahmen. */ variableIncome:number,
  /** Grundeinkommen minus Fixkosten, Abos und Sparplan. */ room:number}
export type FinanceOverview = {
  entries:FinanceEntry[], settings:FinanceSettings, totals:FinanceTotals, history:FinanceTotals[],
  perDay:number|null, investable:number|null, plannedVariable:number|null,
  insights?:ReturnType<typeof import('./finance-insights.ts').financeInsights>,
}
export type FinanceChat = {
  financeIntent:'budget'|'investment'|'subscriptions'|'add'|'edit',
  month:string|null, kind:FinanceKind|null, title:string|null, cents:number|null,
  category:string|null, date:string|null, cycle:'monthly'|'yearly'|null, target:string|null,
}
export type FinanceBatch = {financeBatch:FinanceChat[]}
export type FinanceChange = {draft:FinanceDraft, month:string, entry?:FinanceEntry}
const euro=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'})
export const money = (cents:number) => euro.format(cents/100)
export const monthlyCents=(entry:FinanceDraft)=>entry.refund?-entry.cents:entry.cycle==='yearly'?(entry.kind==='income'?Math.floor:Math.ceil)(entry.cents/12):entry.cents
