import { useState } from 'react'
import { CreatureCombobox } from '@/components/CreatureCombobox'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CREATURE_BY_ID, CREATURES } from '@/lib/creatures'
import { describeRecordStatus, recordStatus } from '@/lib/huntRecords'
import type { HuntRecord } from '@/types'

interface ManualTabProps {
  existingRecords: HuntRecord[]
  editRecord?: HuntRecord | null
  onSave: (record: HuntRecord) => void
  onCancel: () => void
}

export function ManualTab({ existingRecords, editRecord, onSave, onCancel }: ManualTabProps) {
  const [creatureId, setCreatureId] = useState<string | null>(editRecord?.id ?? null)
  const [killsPer20Min, setKillsPer20Min] = useState(
    editRecord ? String(editRecord.killsPer20Min) : '',
  )
  const [location, setLocation] = useState(editRecord?.location ?? '')

  const kills = Number(killsPer20Min)
  const existing = existingRecords.find((r) => r.id === creatureId)
  // Editing overwrites the record being edited, even with a lower value.
  const force = Boolean(editRecord) && creatureId === editRecord?.id
  const status = creatureId && kills > 0 ? recordStatus(kills, existing, force) : null
  const isValid =
    Boolean(creatureId) &&
    location.trim() !== '' &&
    (status === 'new' || status === 'replace')

  function handleSave() {
    const creature = creatureId ? CREATURE_BY_ID.get(creatureId) : undefined
    if (!isValid || !creature) return
    onSave({
      id: creature.id,
      monsterName: creature.name,
      killsPer20Min: kills,
      location: location.trim(),
      updatedAt: new Date().toISOString(),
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
          placeholder={existing ? `current: ${existing.killsPer20Min}` : 'e.g. 300'}
        />
        {status && (
          <p
            className={
              status === 'belowMinimum' || status === 'kept'
                ? 'text-xs text-destructive'
                : 'text-xs text-muted-foreground'
            }
          >
            {describeRecordStatus(status, existing)}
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
          {status === 'replace' ? 'Replace existing record' : 'Save'}
        </Button>
      </div>
    </div>
  )
}
