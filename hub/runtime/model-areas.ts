// Gemeinsam für Hub und Oberfläche: welche Bereiche die KI nutzen, welche Modelle es gibt und was LifePilot vorauswählt.
export type ModelProvider = 'codex' | 'claude'
export const modelAreas = {
  chat: ['Pilot-Chat', 'Nachrichten an Pilot, die der Mac nicht selbst beantwortet'],
  feed: ['Mails und News', 'Mails einordnen, Antworten vorschlagen, News zusammenfassen'],
  plan: ['Reisen, Bewerbungen, Finanzen', 'Dazu Abos, Depot, Bestellungen und Studienplan'],
  look: ['Outfits und Fotos', 'Outfits, Kleidung, Belege und Vorrat auf Fotos'],
} as const satisfies Record<string, readonly [title: string, hint: string]>
export type ModelArea = keyof typeof modelAreas

/** Claude über Kurznamen, damit immer die aktuelle Fassung läuft; GPT kennt nur feste Namen. */
export const models = {
  haiku: { provider: 'claude', name: 'Claude Haiku', hint: 'für Einfaches' },
  sonnet: { provider: 'claude', name: 'Claude Sonnet', hint: 'schnell' },
  opus: { provider: 'claude', name: 'Claude Opus', hint: 'gründlich' },
  'gpt-6-luna': { provider: 'codex', name: 'GPT-6 Luna', hint: 'für Einfaches' },
  'gpt-6.2-sol': { provider: 'codex', name: 'GPT-6.2 Sol', hint: 'schnell' },
  'gpt-6.3-astra': { provider: 'codex', name: 'GPT-6.3 Astra', hint: 'gründlich' },
} as const satisfies Record<string, { provider: ModelProvider, name: string, hint: string }>
export type ModelId = keyof typeof models
export type ModelChoice = Record<ModelArea, ModelId>

export const recommended: Record<ModelProvider, ModelChoice> = {
  claude: { chat: 'sonnet', feed: 'sonnet', plan: 'opus', look: 'opus' },
  codex: { chat: 'gpt-6.2-sol', feed: 'gpt-6.2-sol', plan: 'gpt-6.3-astra', look: 'gpt-6.3-astra' },
}
export const providerNames: Record<ModelProvider, string> = { claude: 'Claude', codex: 'ChatGPT' }
export const isModelArea = (value: unknown): value is ModelArea => typeof value === 'string' && Object.hasOwn(modelAreas, value)
export const isModelId = (value: unknown): value is ModelId => typeof value === 'string' && Object.hasOwn(models, value)
/** Vorauswahl des Anbieters, überschrieben von dem, was du selbst gewählt hast; Unbekanntes zählt nicht. */
export function chooseModels(provider: ModelProvider, own: unknown): ModelChoice {
  const choice = { ...recommended[provider] }
  if (own && typeof own === 'object') for (const [area, model] of Object.entries(own)) if (isModelArea(area) && isModelId(model)) choice[area] = model
  return choice
}
