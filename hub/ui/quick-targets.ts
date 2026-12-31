import type {IconName} from './icon.tsx'
import type {Page} from './pages.ts'
import type {QuickEntry} from './quick-hits.ts'
import type {QuickArea,QuickItem} from '../runtime/quick-index-types.ts'

type Section='Profil'|'Planung'|'Allgemein'|'Verbindungen'|'iPhone'|'Skills'
type Targets={
  navigation:readonly {links:readonly (readonly [Page,IconName])[]}[],areaWords:Partial<Record<Page,string>>,
  tasks:{id:string,title:string,status:string}[],projects:{id:string,title:string,status:string}[],found:QuickItem[],
  openTab:(page:Page,tab?:string)=>void,openSettings:(section:Section)=>void,openDepot:()=>void,openTask:(id:string)=>void,showProject:(id:string)=>void,
  openTrip:(id:string)=>void,openReminder:(id:string)=>void,openSource:(page:Page,type:'order'|'application',id:string)=>void,
}

const areaIcons:Record<QuickArea,IconName>={trip:'plane',order:'parcel',application:'briefcase',reminder:'bell',shopping:'basket',stock:'basket',recipe:'chef',finance:'wallet',wardrobe:'shirt',fragrance:'shirt'}

/** Alles, was ⌘K öffnen kann. Weitere Suchwörter helfen, wenn der genaue Name fehlt. */
export function quickTargets(to:Targets):QuickEntry[]{
  const open:Record<QuickArea,(id:string)=>void>={
    trip:to.openTrip,reminder:to.openReminder,
    order:id=>to.openSource('Bestellungstracker','order',id),application:id=>to.openSource('Bewerbungen','application',id),
    shopping:()=>to.openTab('Vorrat & Einkauf','Einkaufsliste'),stock:()=>to.openTab('Vorrat & Einkauf','Mein Vorrat'),recipe:()=>to.openTab('Vorrat & Einkauf','Meine Rezepte'),
    finance:()=>to.openTab('Finanzen & Abos'),wardrobe:()=>to.openTab('Outfit-Assistent','Kleiderschrank'),fragrance:()=>to.openTab('Outfit-Assistent','Parfüm'),
  }
  return [
    ...to.navigation.flatMap(group=>group.links.map(([name,icon]):QuickEntry=>({title:name,group:'Bereiche',icon,words:to.areaWords[name],open:()=>to.openTab(name)}))),
    {title:'Einstellungen',group:'Bereiche',icon:'settings',words:'optionen',open:()=>to.openTab('Einstellungen')},
    ...([
      ['Stellensuche','Bewerbungen','search','jobs lebenslauf anschreiben',()=>to.openTab('Bewerbungen','jobs')],
      ['Neue Reise','Urlaubsplaner','plane','urlaub planen',()=>to.openTab('Urlaubsplaner','new')],
      ['Freie Zeiträume','Urlaubsplaner','calendar','urlaub ferien',()=>to.openTab('Urlaubsplaner','windows')],
      ['Depot','Finanzen & Abos','trend','aktien etf sparplan börse',to.openDepot],
      ['Mein Vorrat','Vorrat & Einkauf','basket','lebensmittel',()=>to.openTab('Vorrat & Einkauf','Mein Vorrat')],
      ['Meine Rezepte','Vorrat & Einkauf','chef','kochen essen',()=>to.openTab('Vorrat & Einkauf','Meine Rezepte')],
      ['Kleiderschrank','Outfit-Assistent','shirt','kleidung schrank',()=>to.openTab('Outfit-Assistent','Kleiderschrank')],
      ['Meine Looks','Outfit-Assistent','shirt','outfits',()=>to.openTab('Outfit-Assistent','Meine Looks')],
      ['Urlaubsgarderobe','Outfit-Assistent','shirt','packen koffer reise',()=>to.openTab('Outfit-Assistent','Urlaubsgarderobe')],
      ['Parfüm','Outfit-Assistent','shirt','duft',()=>to.openTab('Outfit-Assistent','Parfüm')],
      ['Verkaufen','Outfit-Assistent','shirt','vinted kleidung',()=>to.openTab('Outfit-Assistent','Verkaufen')],
      ['Profil','Einstellungen','settings','name wohnort',()=>to.openSettings('Profil')],
      ['Planung','Einstellungen','settings','zeiten arbeitszeit',()=>to.openSettings('Planung')],
      ['Allgemein','Einstellungen','settings','aussehen dunkel hell modell ki claude codex',()=>to.openSettings('Allgemein')],
      ['Verbindungen','Einstellungen','settings','google gmail kalender konto',()=>to.openSettings('Verbindungen')],
      ['iPhone','Einstellungen','settings','handy koppeln mitteilungen',()=>to.openSettings('iPhone')],
    ] as const).map(([title,detail,icon,words,run]):QuickEntry=>({title,detail,group:'Direkt zu',icon,words,open:run})),
    ...to.tasks.filter(task=>task.status!=='archived'&&task.status!=='done').map((task):QuickEntry=>({title:task.title,group:'Aufgaben',icon:'listtodo',open:()=>to.openTask(task.id)})),
    ...to.projects.filter(project=>project.status==='active').map((project):QuickEntry=>({title:project.title,group:'Projekte',icon:'folder',open:()=>to.showProject(project.id)})),
    ...to.found.map((item):QuickEntry=>({title:item.title,detail:item.detail,words:item.words,group:'Einträge',icon:areaIcons[item.area],open:()=>open[item.area](item.id)})),
  ]
}
