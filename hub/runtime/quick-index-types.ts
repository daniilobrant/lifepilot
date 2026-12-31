export type QuickArea = 'trip' | 'order' | 'application' | 'reminder' | 'shopping' | 'stock' | 'recipe' | 'finance' | 'wardrobe' | 'fragrance'
export type QuickItem = { area: QuickArea, id: string, title: string, detail: string, words?: string }
