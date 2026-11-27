import { CREATURE_BY_ID } from '@/lib/creatures'
import { MIN_KILLS_PER_20_MIN, meetsMinimumKills } from '@/lib/storage'
import type { HuntEntry, HuntRecord, TaskLevel } from '@/types'

const TASK_LEVELS: TaskLevel[] = ['empty', 'silver', 'gold', 'platinum']

// Party hunts and sub-minimum sessions are logged but never rank.
export function isRankEligible(entry: HuntEntry): boolean {
  return !entry.party && meetsMinimumKills(entry.killsPer20Min)
}

// Best eligible entry per creature (ties go to the most recent).
export function bestEntryByCreature(entries: HuntEntry[]): Map<string, HuntEntry> {
  const best = new Map<string, HuntEntry>()
  for (const entry of entries) {
    if (!isRankEligible(entry)) continue
    const current = best.get(entry.creatureId)
    if (
      !current ||
      entry.killsPer20Min > current.killsPer20Min ||
      (entry.killsPer20Min === current.killsPer20Min && entry.date > current.date)
    ) {
      best.set(entry.creatureId, entry)
    }
  }
  return best
}

export function deriveRecords(entries: HuntEntry[]): HuntRecord[] {
  return Array.from(bestEntryByCreature(entries).values(), (e) => ({
    id: e.creatureId,
    monsterName: e.monsterName,
    killsPer20Min: e.killsPer20Min,
    location: e.location,
    updatedAt: e.date,
  }))
}

export function newEntryId(): string {
  return crypto.randomUUID()
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function parseEntry(value: unknown): HuntEntry | null {
  if (!value || typeof value !== 'object') return null
  const e = value as Record<string, unknown>
  if (
    typeof e.entryId !== 'string' ||
    typeof e.creatureId !== 'string' ||
    typeof e.monsterName !== 'string' ||
    typeof e.killsPer20Min !== 'number' ||
    typeof e.location !== 'string' ||
    typeof e.date !== 'string'
  ) {
    return null
  }
  return {
    entryId: e.entryId,
    creatureId: e.creatureId,
    monsterName: e.monsterName,
    killsPer20Min: e.killsPer20Min,
    location: e.location,
    date: e.date,
    party: e.party === true,
    taskLevel: TASK_LEVELS.includes(e.taskLevel as TaskLevel) ? (e.taskLevel as TaskLevel) : null,
    sessionMinutes: numberOrNull(e.sessionMinutes),
    rawKills: numberOrNull(e.rawKills),
  }
}

// Pre-log saves only kept the best HuntRecord per creature.
function legacyRecordToEntry(value: unknown): HuntEntry | null {
  if (!value || typeof value !== 'object') return null
  const r = value as Record<string, unknown>
  if (
    typeof r.id !== 'string' ||
    typeof r.monsterName !== 'string' ||
    typeof r.killsPer20Min !== 'number' ||
    typeof r.location !== 'string'
  ) {
    return null
  }
  return {
    entryId: `legacy-${r.id}`,
    creatureId: r.id,
    monsterName: CREATURE_BY_ID.get(r.id)?.name ?? r.monsterName,
    killsPer20Min: r.killsPer20Min,
    location: r.location,
    date: typeof r.updatedAt === 'string' ? r.updatedAt : new Date(0).toISOString(),
    party: false,
    taskLevel: null,
    sessionMinutes: null,
    rawKills: null,
  }
}

export function parseEntries(value: unknown): HuntEntry[] {
  return Array.isArray(value) ? value.flatMap((v) => parseEntry(v) ?? []) : []
}

export function parseLegacyRecords(value: unknown): HuntEntry[] {
  return Array.isArray(value) ? value.flatMap((v) => legacyRecordToEntry(v) ?? []) : []
}

export type EntryStatus = 'counts' | 'party' | 'belowMinimum' | 'belowBest'

// How a new session would affect the ranking, given the creature's current best.
export function entryStatus(killsPer20Min: number, party: boolean, best?: HuntRecord): EntryStatus {
  if (party) return 'party'
  if (!meetsMinimumKills(killsPer20Min)) return 'belowMinimum'
  if (best && killsPer20Min < best.killsPer20Min) return 'belowBest'
  return 'counts'
}

export function describeEntryStatus(status: EntryStatus, best?: HuntRecord): string {
  switch (status) {
    case 'counts':
      return best ? 'new best, counts for ranking' : 'new, counts for ranking'
    case 'party':
      return 'party, logged only'
    case 'belowMinimum':
      return `below minimum (${MIN_KILLS_PER_20_MIN}), logged only`
    case 'belowBest':
      return `below best (${best?.killsPer20Min}/20min), logged only`
  }
}
