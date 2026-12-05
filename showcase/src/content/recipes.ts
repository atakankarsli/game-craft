import raw from "./recipes.json"

export interface EngineRecipe {
  packages?: string[]
  apis?: string[]
  steps: string[]
  code: string
  lang: string
  gotcha: string
}

export interface DeepRecipe {
  unity: EngineRecipe
  three: EngineRecipe
  params: [string, string, string][]
  visualCheck: string
}

export const RECIPES = raw as unknown as Record<string, DeepRecipe>
