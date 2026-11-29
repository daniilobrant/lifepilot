/* Reine Typen und Konstanten für „Stellensuche“ (Bewerbungen), auch für die Oberfläche. Keine Node-Importe. */
export const contractTypes=['Werkstudent','Praktikum','Teilzeit','Vollzeit','Abschlussarbeit'] as const
export const workModels=['Vor Ort','Hybrid','Remote'] as const
export const radiusOptions=[10,25,50,100] as const
export const countries=['Deutschland','Österreich','Schweiz','Niederlande','Frankreich','Spanien','Italien','Irland','Vereinigtes Königreich','Dänemark','Schweden','Polen','USA','Kanada'] as const
export const focusSuggestions=['Marketing','Vertrieb','Data Analytics','Business Intelligence','Projektmanagement','Consulting','Finanzen','Controlling','Personal','Produktmanagement','Einkauf & Logistik','IT & Software','Nachhaltigkeit'] as const
export type SearchMode='radius'|'country'
export type JobCriteria={
  contracts:string[], models:string[], focus:string[], start:string, hours:string,
  mode:SearchMode, place:string, radius:number, country:string,
}
export const emptyCriteria:JobCriteria={contracts:[],models:[],focus:[],start:'',hours:'',mode:'radius',place:'',radius:50,country:'Deutschland'}
export const cvSectionKeys=['studium','erfahrung','projekte','skills','sprachen'] as const
export const cvSectionTitles:Record<typeof cvSectionKeys[number],string>={studium:'Studium & Ausbildung',erfahrung:'Praxiserfahrung',projekte:'Projekte',skills:'Skills',sprachen:'Sprachen'}
export type CvSections=Record<typeof cvSectionKeys[number],string>
/* Strukturierter Werdegang: Stationen mit Auswahlfeldern. */
export const degreeKinds=['Bachelor','Master','Diplom/Staatsexamen','Promotion','Ausbildung','Duales Studium','Abitur/Schulabschluss','Weiterbildung','Sonstiges'] as const
export const workKinds=['Werkstudent','Praktikum','Vollzeit','Teilzeit','Minijob','Freiwilligendienst','Ehrenamt','Freelance','Sonstiges'] as const
export const languageLevels=['Muttersprache','C2','C1','B2','B1','A2','A1'] as const
export const languageNames=['Deutsch','Englisch','Französisch','Spanisch','Italienisch','Portugiesisch','Niederländisch','Türkisch','Russisch','Polnisch','Arabisch','Chinesisch'] as const
export const skillSuggestions=['Excel','SQL','Python','Power BI','Tableau','R','SAP','Projektmanagement','Präsentieren','Datenanalyse','Social Media','CRM','Scrum','Buchhaltung','Teamarbeit','Kommunikation'] as const
export type StudyStation={kind:string,degree:string,school:string,period:string,note:string}
export type WorkStation={kind:string,title:string,company:string,period:string,note:string}
export type ProjectStation={title:string,note:string}
export type LanguageEntry={name:string,level:string}
export type CvData={studium:StudyStation[],erfahrung:WorkStation[],projekte:ProjectStation[],skills:string[],sprachen:LanguageEntry[]}
export const emptyCvData=():CvData=>({studium:[],erfahrung:[],projekte:[],skills:[],sprachen:[]})
export type JobContact={name:string,address:string,phone:string,email:string,linkedin:string}
export const emptyContact=():JobContact=>({name:'',address:'',phone:'',email:'',linkedin:''})
export type DocLang='de'|'en'
export type JobProfile={
  cvName:string, cvType:string, cvText:string, cvSections:CvSections, cvData:CvData, cvUpdated:string|null, criteria:JobCriteria, contact:JobContact, revision:number,
}
export type JobListing={
  id:string, title:string, company:string, location:string, distanceKm:number|null, contract:string, model:string, url:string,
  summary:string, tasks:string[], requirements:string[], score:number|null, reason:string, source:'search'|'link', created:string,
}
export type JobFact={claim:string, source:'lebenslauf'|'profil'|'zusatzinfo', quote:string}
export type JobDraft={
  id:string, listingId:string, mode:'letter'|'letter_cv', lang:DocLang, notes:string, coverLetter:string, cvAdjusted:string, facts:JobFact[], questions:string[],
  status:'draft'|'applied', appliedAt:string|null, trackerId:string|null, revision:number, updated:string,
}
export type JobTask={kind:'search'|'analyse'|'generate'|'structure'|'linkedin'|null, running:boolean, error:string|null, finished:string|null}
export type JobState={profile:JobProfile, listings:JobListing[], drafts:JobDraft[], task:JobTask, model:boolean, synthetic:boolean}
export const draftModes={letter:'Nur Anschreiben erstellen',letter_cv:'Anschreiben und Lebenslauf erstellen'} as const
