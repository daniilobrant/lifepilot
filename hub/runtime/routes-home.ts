import { changeBoardSource,taskBoard } from './tasks-board.ts'
import { applyProjectChange,manualProjectPlan,prepareProjectChange,prepareProjectEditor,projectOverview } from './projects.ts'
import { decideProjectMail } from './project-mail.ts'
import { validRecipeServings } from './recipe-portions.ts'
import { acceptGroceryRows,adoptGrocery,checkout,checkGrocery,groceryAnswer,groceryIdeas,groceryOverview,normalizeGrocery,putGrocery,removeGrocery,listRecipes,saveRecipe,checkRecipe,removeRecipe,updateRecipePortions } from './grocery.ts'
import { scanGroceries } from './grocery-scan.ts'
import { confirmedMailAccount,mailAccountKey } from './mail-sync.ts'
import { financeInsights } from './finance-insights.ts'
import { deleteFinance,financeMonth,financeOverview,saveFinance,saveFinanceSettings } from './finance.ts'
import { personalProfile } from './personal-profile.ts'
import { grocerySettings,saveGrocerySettings,groceryDiets,groceryAllergies,groceryDislikes } from './grocery-settings.ts'
import { reviewSubscriptions } from './subscription-review.ts'
import { quickIndex } from './quick-index.ts'
import { outfitLocation } from '../connectors/outfit-weather.ts'
import { uploadOutfitPhoto,outfitUploadLimit } from '../connectors/outfit-import.ts'
import { createHash } from 'node:crypto'
import { acceptance,cloudModel,Problem } from './settings.ts'
import { bounded,isDate } from './values.ts'
import { body,confirmLocalChange,id,imageApproval,next,reply,type Call } from './http-input.ts'
import { google,setSubscriptionReviewRunning,store,subscriptionReviewRunning } from './live.ts'

/** Suche, Vorrat, Finanzen, Aufgabenliste und Projekte. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function homeRoutes({ path, method, url, req, res, client }: Call) {
  if (path === '/api/quick-index' && method === 'GET') {
    // Die Übersicht über alle Bereiche gibt es nur in der angemeldeten Oberfläche.
    if (client !== 'ui') throw new Problem(403, 'Nur in der LifePilot-Oberfläche.')
    return reply(res, 200, quickIndex(store))
  }
  if (path === '/api/grocery' && method === 'GET') return reply(res,200,groceryOverview(store))
  if (path === '/api/grocery/recipe' && method === 'GET') return reply(res,200,groceryAnswer(store,{
    groceryIntent:'ideas',title:null,items:[],steps:[],totalCents:null,
  }))
  if (path === '/api/grocery/scan' && method === 'POST') {
    const allowCodex=imageApproval(req)
    const photo=await uploadOutfitPhoto(req,outfitUploadLimit)
    const receipt=url.searchParams.get('kind')==='receipt'
    const result=await scanGroceries(photo,receipt,url.searchParams.get('kind')==='item',allowCodex)
    if (!receipt) return reply(res,200,result)
    const fingerprint=createHash('sha256').update(photo).digest('hex').slice(0,32)
    const operation=[fingerprint.slice(0,8),fingerprint.slice(8,12),fingerprint.slice(12,16),fingerprint.slice(16,20),fingerprint.slice(20)].join('-')
    return reply(res,200,{...result,operation})
  }
  if (path === '/api/grocery/recipes/ideas' && method === 'GET') {
    const servings=Number(url.searchParams.get('servings')??(grocerySettings(store).household||1))
    if(!validRecipeServings(servings))throw new Problem(400,'Wähle zwischen 1 und 24 Portionen.')
    return reply(res,200,groceryIdeas(store,undefined,undefined,servings))
  }
  if (path === '/api/grocery/settings' && method === 'GET') return reply(res,200,{...grocerySettings(store),diets:groceryDiets,allergyOptions:groceryAllergies,dislikeOptions:groceryDislikes})
  if (path === '/api/grocery/settings' && method === 'POST') {
    const input=await body(req,['settings','revision','confirm'])
    confirmLocalChange(input.confirm)
    return reply(res,200,saveGrocerySettings(store,input.settings,input.revision))
  }
  if (path === '/api/grocery/recipes' && method === 'GET') return reply(res,200,listRecipes(store))
  if (path === '/api/grocery/recipes/decision' && method === 'POST') {
    const {run,turn,save,shop,cancelled,servings,option,confirm}=await body(req,['run','turn','save','shop','cancelled','servings','option','confirm'])
    confirmLocalChange(confirm)
    if(typeof turn!=='number'||!Number.isSafeInteger(turn)||turn<0||typeof save!=='boolean'||typeof shop!=='boolean'||
      typeof cancelled!=='boolean'||cancelled&&(save||shop)||!validRecipeServings(servings)||
      option!==undefined&&(typeof option!=='number'||!Number.isSafeInteger(option)||option<0||option>3))throw new Problem(400,'Ungültige Rezeptentscheidung.')
    return reply(res,200,store.decideRecipe(id(run),turn,{save,shop,cancelled,servings},client,option as number|undefined))
  }
  if (path === '/api/grocery/recipes' && method === 'POST') {
    const input=await body(req,['action','recipe','run','recipeId','part','index','checked','servings','quantities','confirm'])
    confirmLocalChange(input.confirm)
    return reply(res,200,store.transaction(()=>{
      if(input.action==='save') return saveRecipe(store,input.run===undefined?input.recipe:store.recipeFromRun(id(input.run)))
      if(input.action==='portions' && validRecipeServings(input.servings))
        return updateRecipePortions(store,id(input.recipeId),input.servings,input.quantities)
      if(input.action==='remove')return removeRecipe(store,id(input.recipeId))
      if(input.action==='check' && (input.part==='ingredients'||input.part==='steps') && typeof input.index==='number' && typeof input.checked==='boolean') {
        return checkRecipe(store,id(input.recipeId),input.part,input.index,input.checked)
      }
      throw new Problem(400,'Ungültige Rezeptaktion.')
    }))
  }
  if (path === '/api/grocery/change' && method === 'POST') {
    const input=await body(req,['action','place','item','draft','checked','items','receipt','operation','confirm'])
    confirmLocalChange(input.confirm)
    const result=store.transaction(()=>{
      if(input.action==='check' && typeof input.checked==='boolean') return checkGrocery(store,id(input.item),input.checked)
      if(input.action==='checkout' && Array.isArray(input.items) && input.items.length<=500) return checkout(store,input.items.map(id))
      if(input.action==='ingredients' && Array.isArray(input.items) && input.items.length>0 && input.items.length<=30 && typeof input.draft==='string' && bounded(input.draft,120)) {
        return adoptGrocery(store,{title:input.draft,available:[],missing:[],steps:['Rezept'],write:'shop',rows:input.items.map(normalizeGrocery)})
      }
      if(input.action==='scan' && Array.isArray(input.items) && (input.items.length>0||input.receipt!==undefined) && input.items.length<=30 &&
          (input.place==='stock'||input.place==='receipt')) {
        const rows=input.items.map(normalizeGrocery)
        let receipt: {title:string,cents:number,date?:string}|undefined
        if(input.receipt!==undefined) {
          if(input.place!=='receipt'||!input.receipt||typeof input.receipt!=='object'||Array.isArray(input.receipt)) throw new Problem(400,'Ungültiger Kassenbon.')
          const {title,cents,date}=input.receipt as Record<string,unknown>
          if(!bounded(title,120)||typeof title!=='string'||typeof cents!=='number'||!Number.isSafeInteger(cents)||cents<1||cents>1_000_000) throw new Problem(400,'Ungültiger Bonbetrag.')
          const operation=id(input.operation)
          if (date!==undefined && !isDate(date)) throw new Problem(400,'Prüfe das Datum des Kassenbons.')
          receipt={title,cents,...(typeof date==='string'?{date}:{})}
          const digest=createHash('sha256').update(JSON.stringify([rows,receipt])).digest('hex')
          const prior=store.db.prepare('SELECT digest FROM grocery_receipts WHERE operation=?').get(operation)
          if(prior) {
            if(prior.digest!==digest) throw new Problem(409,'Diese Bonbuchung wurde bereits mit anderen Angaben gespeichert.')
            return {ok:true}
          }
          store.db.prepare('INSERT INTO grocery_receipts VALUES (?,?)').run(operation,digest)
        }
        return acceptGroceryRows(store,input.place,rows,receipt)
      }
      if(input.place==='stock'||input.place==='shopping') {
        if(input.action==='put') return putGrocery(store,input.place,input.draft,input.item===undefined?undefined:id(input.item))
        if(input.action==='remove') return removeGrocery(store,input.place,id(input.item))
      }
      throw new Problem(400,'Ungültige Aktion im Vorrat.')
    })
    return reply(res,200,result??{ok:true})
  }
  if (path === '/api/finance' && method === 'GET') return reply(res,200,{...financeOverview(store,financeMonth(url.searchParams.get('month'))),insights:financeInsights(store)})
  if (path === '/api/finance/entry' && method === 'POST') {
    const input=await body(req,['draft','month','id','revision','remove','confirm'])
    confirmLocalChange(input.confirm)
    const month=financeMonth(input.month)
    const existing=input.id===undefined?undefined:{id:id(input.id),revision:Number(input.revision)}
    if(existing && (typeof input.revision!=='number'||!Number.isSafeInteger(input.revision)||input.revision<1)) throw new Problem(400,'Ungültiger Stand des Finanzeintrags.')
    if(input.remove!==undefined && (input.remove!==true || !existing)) throw new Problem(400,'Wähle einen Eintrag zum Entfernen.')
    return reply(res,200,store.transaction(()=>input.remove && existing
      ? deleteFinance(store,existing.id,existing.revision,month):saveFinance(store,input.draft,month,existing)))
  }
  if (path === '/api/finance/subscription-review' && method === 'POST') {
    const input=await body(req,['month','confirm'])
    confirmLocalChange(input.confirm)
    if (!cloudModel) throw new Problem(423,'Die Abo-Prüfung mit Websuche ist in diesem Profil gesperrt.')
    if (subscriptionReviewRunning) throw new Problem(409,'Die Abo-Prüfung läuft bereits.')
    const view=financeOverview(store,financeMonth(input.month))
    const entries=view.entries.filter(entry=>entry.kind==='subscription'&&!entry.refund).slice(0,12)
    setSubscriptionReviewRunning(true)
    const place=[view.settings.location,personalProfile(store).fields.location].find(value=>outfitLocation(value))?.trim() ?? ''
    try { return reply(res,200,await reviewSubscriptions(entries,place,AbortSignal.timeout(175_000))) }
    finally { setSubscriptionReviewRunning(false) }
  }
  if (path === '/api/finance/settings' && method === 'POST') {
    const input=await body(req,['settings','revision','confirm'])
    confirmLocalChange(input.confirm)
    return reply(res,200,store.transaction(()=>saveFinanceSettings(store,input.settings,input.revision)))
  }
  if (path === '/api/finance/chat-draft' && method === 'POST') {
    const input=await body(req,['run','draft','confirm','index'])
    confirmLocalChange(input.confirm)
    const index=input.index??0
    if(typeof index!=='number'||!Number.isSafeInteger(index)||index<0||index>=12) throw new Problem(400,'Ungültige Position.')
    return reply(res,200,store.reviseFinance(id(input.run),input.draft,client,index))
  }
  if(path==='/api/tasks-board'&&method==='GET')return reply(res,200,taskBoard(store))
  if(path==='/api/tasks-board'&&method==='POST'){
    const {source,revision,patch,confirm}=await body(req,['source','revision','patch','confirm'])
    confirmLocalChange(confirm)
    store.transaction(()=>changeBoardSource(store,source,revision,patch))
    return reply(res,200,{ok:true})
  }
  if(path==='/api/projects'&&method==='GET'){
    const hasMail=store.db.prepare('SELECT 1 FROM project_email_suggestions LIMIT 1').get()
    const address=acceptance?'fixture':hasMail?await confirmedMailAccount(google).catch(()=>undefined):undefined
    return reply(res,200,{...projectOverview(store,address?(acceptance?address:mailAccountKey(address)):undefined),gmail:acceptance?undefined:address})
  }
  if(path==='/api/projects'&&method==='POST'){
    const {plan,project,step,revision,confirm}=await body(req,['plan','project','step','revision','confirm'])
    confirmLocalChange(confirm)
    const draft=manualProjectPlan(plan)
    const target=project===undefined?undefined:{id:id(project),revision:Number(revision),...(step!==undefined&&{stepId:id(step)})}
    if(draft.projectIntent!=='create'&&(!target||!Number.isSafeInteger(target.revision)||target.revision<1))
      throw new Problem(400,'Projektbezug fehlt.')
    const projectId=store.transaction(()=>applyProjectChange(store,prepareProjectChange(store,draft,target)))
    return reply(res,200,{id:projectId})
  }
  if(path==='/api/projects/editor'&&method==='POST'){
    const {plan,steps,project,revision,confirm}=await body(req,['plan','steps','project','revision','confirm'],100_000)
    confirmLocalChange(confirm)
    const identity=project===undefined?undefined:{id:id(project),revision:Number(revision)}
    if(identity&&(!Number.isSafeInteger(identity.revision)||identity.revision<1))throw new Problem(400,'Projektbezug fehlt.')
    const projectId=store.transaction(()=>applyProjectChange(store,prepareProjectEditor(store,plan,steps,identity)))
    return reply(res,200,{id:projectId})
  }
  if(path==='/api/projects/mail'&&method==='POST'){
    const {suggestion,revision,approved,confirm}=await body(req,['suggestion','revision','approved','confirm'])
    confirmLocalChange(confirm)
    if(typeof approved!=='boolean'||typeof revision!=='number'||!Number.isSafeInteger(revision))
      throw new Problem(400,'Bestätige einen aktuellen Terminvorschlag.')
    const address=acceptance?'fixture':await confirmedMailAccount(google)
    if(!address)throw new Problem(409,'Das Gmail-Konto ist nicht verbunden.')
    decideProjectMail(store,id(suggestion),acceptance?address:mailAccountKey(address),revision,approved)
    return reply(res,200,{ok:true,revision:approved?revision+1:revision})
  }
  return next
}
