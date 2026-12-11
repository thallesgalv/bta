import type { ComparisonEntry, TaskLevel } from '@/types'

// Per-device preferences stay in localStorage; hunt records live in recordsStore.
const COMPARISON_KEY = 'bta:comparison'
const TASK_LEVEL_KEY = 'bta:task-level'

const TASK_LEVEL_VALUES: TaskLevel[] = ['empty', 'silver', 'gold', 'platinum']
const LEGACY_STARS_TO_LEVEL: TaskLevel[] = ['empty', 'silver', 'gold']

function isTaskLevel(value: unknown): value is TaskLevel {
  return TASK_LEVEL_VALUES.includes(value as TaskLevel)
}

// Older saves stored `stars: 0 | 1 | 2` instead of `level`.
function normalizeEntry(raw: unknown): ComparisonEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const { creatureId, totalKills, level, stars } = raw as Record<string, unknown>
  if (typeof creatureId !== 'string' || typeof totalKills !== 'number') return null
  const resolved = isTaskLevel(level)
    ? level
    : (LEGACY_STARS_TO_LEVEL[stars as number] ?? 'empty')
  return { creatureId, totalKills, level: resolved }
}

export const MIN_KILLS_PER_20_MIN = 25

export function meetsMinimumKills(kills: number): boolean {
  return kills >= MIN_KILLS_PER_20_MIN
}

export const COMPARISON_SLOTS = 3

export type ComparisonSlots = (ComparisonEntry | null)[]

export function getComparison(): ComparisonSlots {
  const empty: ComparisonSlots = Array(COMPARISON_SLOTS).fill(null)
  const raw = localStorage.getItem(COMPARISON_KEY)
  if (!raw) return empty
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return empty
    return empty.map((_, i) => normalizeEntry(parsed[i]))
  } catch {
    return empty
  }
}

export function setComparison(slots: ComparisonSlots): void {
  localStorage.setItem(COMPARISON_KEY, JSON.stringify(slots))
}

export function getTaskLevel(): TaskLevel {
  const raw = localStorage.getItem(TASK_LEVEL_KEY)
  return isTaskLevel(raw) ? raw : 'empty'
}

export function setTaskLevel(level: TaskLevel): void {
  localStorage.setItem(TASK_LEVEL_KEY, level)
}

const ELITE_MODE_KEY = 'bta:elite-mode'

export function getEliteMode(): boolean {
  return localStorage.getItem(ELITE_MODE_KEY) === 'true'
}

export function setEliteMode(elite: boolean): void {
  localStorage.setItem(ELITE_MODE_KEY, String(elite))
}
