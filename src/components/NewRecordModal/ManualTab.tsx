import { useState } from 'react'
import { CreatureCombobox } from '@/components/CreatureCombobox'
import { EliteIcon } from '@/components/EliteIcon'
import { OverwriteToggle } from '@/components/NewRecordModal/OverwriteToggle'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { fromEliteKills } from '@/lib/comparison'
import { CREATURE_BY_ID, CREATURES } from '@/lib/creatures'
import { describeRecordStatus, recordStatus } from '@/lib/huntRecords'
import type { HuntRecord } from '@/types'

interface ManualTabProps {
  existingRecords: HuntRecord[]
  editRecord?: HuntRecord | null
  // `forceIds`: records the user chose to overwrite even though they don't beat the current one.
  onSave: (record: HuntRecord, forceIds: string[]) => void
  onCancel: () => void
}

export function ManualTab({ existingRecords, editRecord, onSave, onCancel }: ManualTabProps) {
  const [creatureId, setCreatureId] = useState<string | null>(editRecord?.id ?? null)
  const [killsPer20Min, setKillsPer20Min] = useState(
    editRecord ? String(editRecord.killsPer20Min) : '',
  )
  const [location, setLocation] = useState(editRecord?.location ?? '')
  const [elite, setElite] = useState(false)
  const [overwrite, setOverwrite] = useState(false)

  const enteredKills = Number(killsPer20Min)
  // Records always store the raw pace; an elite hunt is converted back before saving.
  const kills = elite ? fromEliteKills(enteredKills) : enteredKills
  const existing = existingRecords.find((r) => r.id === creatureId)
  // Editing overwrites the record being edited, even with a lower value.
  const force = Boolean(editRecord) && creatureId === editRecord?.id
  const status = creatureId && kills > 0 ? recordStatus(kills, existing, force) : null
  const overwriteKept = status === 'kept' && overwrite
  const isValid =
    Boolean(creatureId) &&
    location.trim() !== '' &&
    (status === 'new' || status === 'replace' || overwriteKept)

  function handleSave() {
    const creature = creatureId ? CREATURE_BY_ID.get(creatureId) : undefined
    if (!isValid || !creature) return
    onSave(
      {
        id: creature.id,
        monsterName: creature.name,
        killsPer20Min: kills,
        location: location.trim(),
        updatedAt: new Date().toISOString(),
      },
      overwriteKept ? [creature.id] : [],
    )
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
          <div className="flex items-center gap-2">
            <p
              className={
                (status === 'belowMinimum' || status === 'kept') && !overwriteKept
                  ? 'text-xs text-destructive'
                  : 'text-xs text-muted-foreground'
              }
            >
              {elite && `${kills} raw — `}
              {overwriteKept ? 'will replace existing' : describeRecordStatus(status, existing)}
            </p>
            {status === 'kept' && (
              <OverwriteToggle checked={overwrite} onCheckedChange={setOverwrite} />
            )}
          </div>
        )}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={elite} onCheckedChange={(checked) => setElite(checked === true)} />
        <EliteIcon />
        Elite
      </label>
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
          {status === 'replace' || overwriteKept ? 'Replace existing record' : 'Save'}
        </Button>
      </div>
    </div>
  )
}
