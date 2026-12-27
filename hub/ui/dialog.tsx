import {Component,useEffect,useId,useRef,useState,type ReactNode} from 'react'

/**
 * Das eine Fenster für alle Formulare und Bereichseinstellungen (Regeln: docs/DESIGN.md).
 * Kopf mit Titel und ×, scrollender Inhalt, die letzte `.actions`-Zeile bleibt als Fuß stehen.
 * Schließt mit × oder Esc. Nach einer Eingabe wird vorher gefragt, damit nichts verloren geht.
 */
export function FormWindow({title,onClose,children,wide=false,busy=false,guard=true}:{
  title:string,onClose:()=>void,children:ReactNode,wide?:boolean,busy?:boolean,guard?:boolean
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const changed=useRef(false)
  const id=useId()
  useEffect(()=>{
    if(!dialog.current||dialog.current.open)return
    dialog.current.showModal()
    // autoFocus greift vor dem Öffnen ins Leere, sonst stünde der Cursor auf dem ×.
    dialog.current.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  },[])
  async function leave(){
    if(busy)return
    if(guard&&changed.current&&!await ask(discard))return
    onClose()
  }
  return <dialog ref={dialog} className={'form-window'+(wide?' wide':'')} aria-labelledby={id}
    onCancel={event=>{if(event.target!==event.currentTarget)return;event.preventDefault();void leave()}}>
    <header className="form-window-head"><h2 id={id}>{title}</h2><CloseButton onClick={()=>void leave()} disabled={busy}/></header>
    <div className="form-window-body" onInput={()=>{changed.current=true}} onSubmit={()=>{changed.current=false}}>{children}</div>
  </dialog>
}

/** Schließen ist überall dasselbe Zeichen an derselben Stelle. */
export function CloseButton({onClick,disabled,label='Schließen'}:{onClick:()=>void,disabled?:boolean,label?:string}){
  return <button type="button" className="icon-button close-button" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
}

type Question={title:string,text?:string,action:string,cancel?:string,danger?:boolean}
export const discard:Question={title:'Eingaben verwerfen?',text:'Deine Änderungen sind noch nicht gespeichert.',action:'Verwerfen',cancel:'Weiter bearbeiten',danger:true}
/** Löschen heißt überall „Löschen“ und fragt überall gleich nach. */
export const removal=(name:string,text='Das lässt sich nicht rückgängig machen.'):Question=>({title:'„'+name+'“ löschen?',text,action:'Löschen',danger:true})

/** Die eine Rückfrage der App: ersetzt Browser-Fenster und eigene „Ja, löschen“-Zeilen. Vorgewählt ist immer Abbrechen. */
export function ask({title,text,action,cancel='Abbrechen',danger=false}:Question):Promise<boolean>{
  return new Promise(resolve=>{
    const box=document.createElement('dialog')
    box.className='ask-window'
    box.setAttribute('role','alertdialog')
    const make=(tag:string,content:string,className='')=>{
      const element=document.createElement(tag)
      element.textContent=content
      if(className)element.className=className
      return element
    }
    const heading=make('h2',title)
    heading.id='ask-'+crypto.randomUUID()
    box.setAttribute('aria-labelledby',heading.id)
    const no=make('button',cancel) as HTMLButtonElement
    const yes=make('button',action,danger?'danger-solid':'primary') as HTMLButtonElement
    no.type=yes.type='button'
    const row=make('div','','actions')
    row.append(no,yes)
    box.append(heading,...(text?[make('p',text)]:[]),row)
    const finish=(answer:boolean)=>{box.remove();resolve(answer)}
    no.onclick=()=>finish(false)
    yes.onclick=()=>finish(true)
    box.addEventListener('cancel',event=>{event.preventDefault();event.stopPropagation();finish(false)})
    document.body.append(box)
    box.showModal()
    no.focus()
  })
}

/** Datei auswählen: ein Knopf wie alle anderen statt des Browser-Feldes, mit Namen der gewählten Datei. */
export function FilePick({label,accept,multiple,disabled,onPick,keepName=false}:{
  label:string,accept:string,multiple?:boolean,disabled?:boolean,onPick:(files:File[])=>void,keepName?:boolean
}){
  const [name,setName]=useState('')
  return <span className="file-pick"><label className="file-button" data-disabled={disabled||undefined}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/></svg>
    {label}<input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={event=>{
      const files=Array.from(event.currentTarget.files??[])
      event.currentTarget.value=''
      if(!files.length)return
      if(keepName)setName(files.map(file=>file.name).join(', '))
      onPick(files)
    }}/></label>{name?<small>{name}</small>:null}</span>
}

/** Fängt Anzeigefehler je Bereich ab, damit nie die ganze App leer bleibt. */
export class SafeArea extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    return this.state.failed?<section className="card settings empty-state" role="alert"><h2>Dieser Bereich lässt sich gerade nicht anzeigen.</h2>
      <p>Deine Daten sind weiter gespeichert.</p><button type="button" onClick={()=>this.setState({failed:false})}>Erneut versuchen</button></section>:this.props.children
  }
}
