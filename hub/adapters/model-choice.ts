import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { data } from '../runtime/settings.ts'
import { chooseModels, isModelArea, isModelId, models, providerNames, recommended, type ModelArea, type ModelChoice, type ModelProvider } from '../runtime/model-areas.ts'

const providerFile = (folder: string) => join(folder, 'model-provider'), areasFile = (folder: string) => join(folder, 'model-areas')
const save = (folder: string, path: string, text: string) => { mkdirSync(folder, { recursive: true, mode: 0o700 }); writeFileSync(path, text, { mode: 0o600 }) }
/** Standard ist Claude. ChatGPT gilt nur, wenn es in den Einstellungen gewählt ist. */
export function modelProvider(folder = data): ModelProvider {
  try { return readFileSync(providerFile(folder), 'utf8').trim() === 'codex' ? 'codex' : 'claude' } catch { return 'claude' }
}
const own = (folder: string): Record<string, unknown> => { try { const value = JSON.parse(readFileSync(areasFile(folder), 'utf8')); return value && typeof value === 'object' ? value : {} } catch { return {} } }
export const modelChoice = (folder = data): ModelChoice => chooseModels(modelProvider(folder), own(folder))
export const modelFor = (area: ModelArea, folder = data) => { const model = modelChoice(folder)[area]; return { model, provider: models[model].provider } }

/** Anbieter wechseln (oder denselben noch einmal wählen) setzt alle Bereiche auf dessen Vorauswahl. */
export function setModelProvider(value: unknown, folder = data): ModelProvider {
  if (value !== 'codex' && value !== 'claude') throw new Error('Unbekannter Modellanbieter.')
  rmSync(areasFile(folder), { force: true })
  save(folder, providerFile(folder), value)
  return value
}
export function setAreaModel(area: unknown, model: unknown, folder = data): ModelChoice {
  if (!isModelArea(area) || !isModelId(model)) throw new Error('Unbekannter Bereich oder unbekanntes Modell.')
  const { [area]: _old, ...rest } = own(folder)
  save(folder, areasFile(folder), JSON.stringify(recommended[modelProvider(folder)][area] === model ? rest : { ...rest, [area]: model }))
  return modelChoice(folder)
}

/** Meldungen beider CLIs, wenn das Kontingent des Abos aufgebraucht ist. */
export const limitReached = (message: string) => /(?:usage|session|weekly|rate|\d-hour) limit|hit your (?:\w+ )?limit|limit reached|out of (?:credits|usage)/iu.test(message)
export const limitText = (provider: ModelProvider) => `Dein Nutzungslimit bei ${providerNames[provider]} ist gerade erreicht. Versuche es später noch einmal oder wähle unter Einstellungen › Allgemein ein Modell von ${providerNames[provider === 'claude' ? 'codex' : 'claude']}.`
