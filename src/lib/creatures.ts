import { BESTIARY } from '@/data/bestiary'
import type { BestiaryCreature } from '@/types'

// Bounty tasks are Master-only: Hard and Challenging bestiary creatures.
export const CREATURES: BestiaryCreature[] = BESTIARY.filter(
  (c) => c.difficulty === 'Hard' || c.difficulty === 'Challenging',
)

export const CREATURE_BY_ID = new Map(CREATURES.map((c) => [c.id, c]))

export const CREATURE_BY_NAME = new Map(CREATURES.map((c) => [c.name.toLowerCase(), c]))
