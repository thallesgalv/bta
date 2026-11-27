export type Difficulty = 'Medium' | 'Hard' | 'Challenging'

export type Rank =
  | 'WorthAnyway'
  | 'EmptyBelow450'
  | 'SilverAnyway'
  | 'SilverBelow450'
  | 'GoldAnyway'
  | 'GoldBelow450'
  | 'PlatinumAnyway'
  | 'PlatinumBelow450'
  | 'Skip'

export type DamageType = 'physical' | 'earth' | 'fire' | 'death' | 'energy' | 'holy' | 'ice'

export interface BestiaryCreature {
  id: string
  name: string
  difficulty: Difficulty
  imageUrl: string
  resistances: Record<DamageType, number>
}

// Best counted entry per creature; what the ranking, tierlist and compare use.
export interface HuntRecord {
  id: string
  monsterName: string
  killsPer20Min: number
  location: string
  updatedAt: string
}

// One logged hunt session. Every save creates entries; only the best solo entry
// per creature (see lib/huntEntries.ts) becomes that creature's HuntRecord.
export interface HuntEntry {
  entryId: string
  creatureId: string
  monsterName: string
  killsPer20Min: number
  location: string
  date: string
  party: boolean
  taskLevel: TaskLevel | null
  sessionMinutes: number | null
  rawKills: number | null
}

export type TaskLevel = 'empty' | 'silver' | 'gold' | 'platinum'

export interface ComparisonEntry {
  creatureId: string
  level: TaskLevel
  totalKills: number
}
