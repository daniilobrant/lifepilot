import {modelAreas,models,providerNames,recommended,type ModelArea,type ModelChoice,type ModelId,type ModelProvider} from '../runtime/model-areas.ts'

const areas=Object.keys(modelAreas) as ModelArea[],providers=['claude','codex'] as const
/** Einstellungen › Allgemein: Anbieter wählen, LifePilot belegt die Bereiche vor, jeder lässt sich einzeln ändern. */
export function ModelSettings({provider,choice,installed,busy,change}:{provider:ModelProvider,choice:ModelChoice,installed:Record<ModelProvider,boolean>,busy:boolean,
  change:(path:'/model-provider'|'/model-area',input:Record<string,unknown>)=>void}){
  const used=[...new Set(areas.map(area=>models[choice[area]].provider))],own=areas.some(area=>choice[area]!==recommended[provider][area])
  const missing=used.filter(name=>!installed[name])
  const pick=(name:ModelProvider)=>change('/model-provider',{provider:name,confirm:true})
  return <div className="card settings model-settings"><h2>KI-Modelle</h2>
    <div className="segmented" role="group" aria-label="Anbieter">{providers.map(name=><button type="button" key={name} aria-pressed={provider===name} disabled={busy} onClick={()=>{if(provider!==name)pick(name)}}>{providerNames[name]}</button>)}</div>
    <p><small>LifePilot wählt je Bereich ein passendes Modell. Du kannst jeden Bereich selbst ändern.</small></p>
    <ul>{areas.map(area=><li key={area}><label htmlFor={'model-'+area}><strong>{modelAreas[area][0]}</strong><small>{modelAreas[area][1]}</small></label>
      <select id={'model-'+area} value={choice[area]} disabled={busy} onChange={event=>change('/model-area',{area,model:event.target.value,confirm:true})}>
        {providers.map(name=><optgroup key={name} label={providerNames[name]}>{(Object.keys(models) as ModelId[]).filter(id=>models[id].provider===name).map(id=>
          <option key={id} value={id}>{models[id].name} · {models[id].hint}</option>)}</optgroup>)}
      </select></li>)}</ul>
    {own?<div className="actions"><button type="button" disabled={busy} onClick={()=>pick(provider)}>Empfohlene Auswahl</button></div>:null}
    {used.length>1?<p><small>Du nutzt beide Anbieter: Angaben aus einem Bereich gehen an die Firma des dort gewählten Modells, also an Anthropic (Claude) oder OpenAI (ChatGPT).</small></p>:null}
    {missing.map(name=><p role="alert" key={name}>{name==='claude'?'Die Claude Code CLI ist auf diesem Mac nicht installiert.':'Die ChatGPT-App mit Codex ist auf diesem Mac nicht installiert.'} Bereiche mit {providerNames[name]} funktionieren bis dahin nicht.</p>)}
    {models[choice.look].provider==='claude'?<p><small>Produktbilder zeichnen kann nur ChatGPT. Dafür wählst du bei „Outfits und Fotos“ ein GPT-Modell.</small></p>:null}
  </div>
}
