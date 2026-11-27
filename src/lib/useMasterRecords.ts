import { useMemo } from 'react'
import { CREATURE_BY_ID } from '@/lib/creatures'
import { useRecordsStore } from '@/lib/recordsStore'

// Records and entries restricted to Master-level (Hard/Challenging) creatures.
export function useMasterRecords() {
  const store = useRecordsStore()
  const records = useMemo(
    () => store.records.filter((r) => CREATURE_BY_ID.has(r.id)),
    [store.records],
  )
  const entries = useMemo(
    () => store.entries.filter((e) => CREATURE_BY_ID.has(e.creatureId)),
    [store.entries],
  )
  return { ...store, records, entries }
}
