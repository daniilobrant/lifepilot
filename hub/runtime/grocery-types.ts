// Abteilungen in der Reihenfolge, in der man üblicherweise durch einen Supermarkt läuft: vorn Obst und Brot, dann die Theken und
// Kühlregale, die trockenen Gänge, Drogerie und Haushalt, Getränke und ganz zum Schluss Tiefgekühltes, damit es kalt bleibt.
export const groceryCategories = [
  ['produce','Obst & Gemüse','🥦'], ['bakery','Brot & Gebäck','🥖'], ['meat','Fleisch & Fisch','🥩'], ['dairy','Milch & Käse','🧀'],
  ['grains','Getreideprodukte','🌾'], ['pantry','Zutaten & Gewürze','🧂'], ['snacks','Snacks & Süßwaren','🍫'], ['care','Pflege & Gesundheit','🧴'],
  ['home','Haushalt','🧽'], ['pets','Tierbedarf','🐾'], ['garden','Baumarkt & Garten','🪴'], ['drinks','Getränke','🥤'],
  ['frozen','Fertig- & Tiefkühlprodukte','🧊'], ['other','Eigene Artikel','📝'],
] as const
/** Frühere Abteilungen (bis 1.7.1) und wohin sie gehören. */
export const legacyGroceryCategories: Record<string, string> = { herbs: 'produce', breakfast: 'grains', oil: 'pantry', sauce: 'pantry', baking: 'pantry', canned: 'pantry', plant: 'dairy', paper: 'home', dental: 'care' }
export const locations = { fridge:'Kühlschrank', freezer:'Gefrierfach', pantry:'Speisekammer', home:'Haushalt & Bad' } as const
export const stockStates = { stocked:'Vorrätig',low:'Wird knapp',empty:'Leer' } as const
export type GroceryCategory = typeof groceryCategories[number][0]
export type Location = keyof typeof locations
export type StockState = keyof typeof stockStates
export type GroceryInput = { name:string, quantity?:string, category?:GroceryCategory, location?:Location, status?:StockState, expiry?:string|null, note?:string }
export type StockItem = Required<GroceryInput> & { id:string }
export type ShoppingItem = Pick<StockItem,'id'|'name'|'quantity'|'category'|'note'> & { checked:boolean, expiry?:string|null }
export type GroceryOverview = { stock:StockItem[], shopping:ShoppingItem[], recent:ShoppingItem[] }
export type RecipePreference = {excluded:string[],include?:string[],mode?:'meat'|'fish'|'vegetarian'|'vegan',allergy?:boolean,side?:string}
export type RecipeSource = {title:string,ingredients:GroceryInput[],steps:string[],servings:number,url?:string}
export type GroceryPlan = { groceryIntent:'stock_read'|'list_read'|'shop_add'|'shop_remove'|'shop_clear'|'stock_clear'|'stock_add'|'recipe'|'ideas'|'receipt', title:string|null,
  items:{name:string,quantity:string|null,status:StockState|null}[], onHand?:{name:string,quantity:string|null,save:boolean}[], steps:string[], totalCents:number|null, servings?:number, preferences?:RecipePreference }
export type GroceryAnswer = { title:string, available:string[], missing:GroceryInput[], steps:string[], write:'shop'|'remove'|'remove_stock'|'stock'|'receipt'|'recipe'|null, rows:(GroceryInput&{id?:string})[], totalCents?:number, ingredients?:GroceryInput[], baseIngredients?:GroceryInput[], baseServings?:number, stockRows?:GroceryInput[], servings?:number, recipeDecision?:RecipeDecision, options?:GroceryAnswer[], sourceUrl?:string, recipeNotice?:string, onList?:string[], askAll?:string }

export function receiptTotal(text:string) {
  const matches=[...text.matchAll(/(?:^|\n)\s*(?:gesamtsumme|gesamtbetrag|zu zahlen|endbetrag|summe|gesamt)\s*[:€ ]*\n?\s*(\d{1,5})[,.](\d{2})(?=\s|€|$)/giu)]
  const amounts=new Set(matches.map(match=>Number(match[1])*100+Number(match[2])))
  return amounts.size===1?[...amounts][0]:null
}

export type RecipeChoice={save:boolean,shop:boolean,servings:number,cancelled?:boolean}
export type RecipeDecision=RecipeChoice&{added:number, option?:number}
export type SavedRecipe = { id:string, title:string, ingredients:GroceryInput[], baseIngredients?:GroceryInput[], steps:string[],
  ingredientChecks:boolean[], ingredientOverrides?:(boolean|null)[], stepChecks:boolean[], servings?:number, baseServings?:number, sourceUrl?:string, savedAt:string }
