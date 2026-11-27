import { useState } from 'react'
import { CreatureCombobox } from '@/components/CreatureCombobox'
import type { EntryDraft } from '@/components/NewRecordModal/NewRecordModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CREATURE_BY_ID, CREATURES } from '@/lib/creatures'
import { describeEntryStatus, entryStatus } from '@/lib/huntEntries'
import type { HuntRecord } from '@/types'

interface ManualTabProps {
  existingRecords: HuntRecord[]
  party: boolean
  initial?: HuntRecord | null
  onSave: (draft: EntryDraft) => void
  onCancel: () => void
}

export function ManualTab({ existingRecords, party, initial, onSave, onCancel }: ManualTabProps) {
  const [creatureId, setCreatureId] = useState<string | null>(initial?.id ?? null)
  const [killsPer20Min, setKillsPer20Min] = useState('')
  const [location, setLocation] = useState(initial?.location ?? '')

  const kills = Number(killsPer20Min)
  const best = existingRecords.find((r) => r.id === creatureId)
  const status = creatureId && kills > 0 ? entryStatus(kills, party, best) : null
  const isValid = Boolean(creatureId) && kills > 0 && location.trim() !== ''

  function handleSave() {
    const creature = creatureId ? CREATURE_BY_ID.get(creatureId) : undefined
    if (!isValid || !creature) return
    onSave({
      creatureId: creature.id,
      monsterName: creature.name,
      killsPer20Min: kills,
      location: location.trim(),
      sessionMinutes: null,
      rawKills: null,
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label>Creature</Label>
        <CreatureCombobox creatures={CREATURES} value={creatureId} onChange={setCreatureId} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="manual-kills">Kills per 20min</Label>
        <Input
          id="manual-kills"
          type="text"
          inputMode="numeric"
          value={killsPer20Min}
          onChange={(e) => setKillsPer20Min(e.target.value.replace(/\D/g, ''))}
          placeholder={best ? `current best: ${best.killsPer20Min}` : 'e.g. 300'}
        />
        {status && (
          <p
            className={
              status === 'counts' ? 'text-xs text-emerald-400' : 'text-xs text-muted-foreground'
            }
          >
            {describeEntryStatus(status, best)}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="manual-location">Location</Label>
        <Input
          id="manual-location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Oramond, Minotaur Camp, Demon Cave..."
        />
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!isValid} onClick={handleSave}>
          Save
        </Button>
      </div>
    </div>
  )
}
