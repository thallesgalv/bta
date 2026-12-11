import { CREATURE_BY_ID } from '@/lib/creatures'
import { MIN_KILLS_PER_20_MIN, meetsMinimumKills } from '@/lib/storage'
import type { HuntRecord } from '@/types'

// One record per creature. A new hunt replaces the record only if it beats it;
// editing a record (`force`) or ids in `forceIds` overwrite it regardless.
export function shouldReplace(killsPer20Min: number, existing?: HuntRecord): boolean {
  return !existing || killsPer20Min >= existing.killsPer20Min
}

export interface UpsertOptions {
  force?: boolean
  forceIds?: ReadonlySet<string>
}

export function upsertRecords(
  current: HuntRecord[],
  incoming: HuntRecord[],
  { force = false, forceIds }: UpsertOptions = {},
): HuntRecord[] {
  const byId = new Map(current.map((r) => [r.id, r]))
  for (const record of incoming) {
    if (!meetsMinimumKills(record.killsPer20Min)) continue
    if (force || forceIds?.has(record.id) || shouldReplace(record.killsPer20Min, byId.get(record.id))) {
      byId.set(record.id, record)
    }
  }
  return Array.from(byId.values())
}

export type RecordStatus = 'new' | 'replace' | 'belowMinimum' | 'kept'

export function recordStatus(
  killsPer20Min: number,
  existing: HuntRecord | undefined,
  force: boolean,
): RecordStatus {
  if (!meetsMinimumKills(killsPer20Min)) return 'belowMinimum'
  if (!existing) return 'new'
  return force || shouldReplace(killsPer20Min, existing) ? 'replace' : 'kept'
}

export function describeRecordStatus(status: RecordStatus, existing?: HuntRecord): string {
  switch (status) {
    case 'new':
      return 'new'
    case 'replace':
      return 'will replace existing'
    case 'belowMinimum':
      return `below minimum (${MIN_KILLS_PER_20_MIN}), discarded`
    case 'kept':
      return `kept (current: ${existing?.killsPer20Min}/20min)`
  }
}

function parseRecord(value: unknown): HuntRecord | null {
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
    id: r.id,
    monsterName: CREATURE_BY_ID.get(r.id)?.name ?? r.monsterName,
    killsPer20Min: r.killsPer20Min,
    location: r.location,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date(0).toISOString(),
  }
}

export function parseRecords(value: unknown): HuntRecord[] {
  return Array.isArray(value) ? value.flatMap((v) => parseRecord(v) ?? []) : []
}

// Data saved while the app kept a session log (`entries`): keep the best solo
// session per creature, the same thing the ranking showed back then.
export function recordsFromLegacyEntries(value: unknown): HuntRecord[] {
  if (!Array.isArray(value)) return []
  const best = new Map<string, HuntRecord>()
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const e = raw as Record<string, unknown>
    if (
      e.party === true ||
      typeof e.creatureId !== 'string' ||
      typeof e.monsterName !== 'string' ||
      typeof e.killsPer20Min !== 'number' ||
      typeof e.location !== 'string' ||
      typeof e.date !== 'string' ||
      !meetsMinimumKills(e.killsPer20Min)
    ) {
      continue
    }
    const current = best.get(e.creatureId)
    if (
      !current ||
      e.killsPer20Min > current.killsPer20Min ||
      (e.killsPer20Min === current.killsPer20Min && e.date > current.updatedAt)
    ) {
      best.set(e.creatureId, {
        id: e.creatureId,
        monsterName: CREATURE_BY_ID.get(e.creatureId)?.name ?? e.monsterName,
        killsPer20Min: e.killsPer20Min,
        location: e.location,
        updatedAt: e.date,
      })
    }
  }
  return Array.from(best.values())
}
