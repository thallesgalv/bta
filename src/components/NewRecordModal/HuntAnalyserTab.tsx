import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CREATURE_BY_ID } from '@/lib/creatures'
import { describeRecordStatus, recordStatus } from '@/lib/huntRecords'
import { parseHuntAnalyser } from '@/lib/parseHuntAnalyser'
import type { HuntRecord } from '@/types'

interface HuntAnalyserTabProps {
  existingRecords: HuntRecord[]
  // When editing, only that creature is read from the log and it overwrites the record.
  editRecord?: HuntRecord | null
  onSave: (records: HuntRecord[]) => void
  onCancel: () => void
}

export function HuntAnalyserTab({
  existingRecords,
  editRecord,
  onSave,
  onCancel,
}: HuntAnalyserTabProps) {
  const [text, setText] = useState('')
  const [considerProportion, setConsiderProportion] = useState(true)
  const [location, setLocation] = useState(editRecord?.location ?? '')
  const onlyCreatureId = editRecord?.id

  const parsed = useMemo(
    () => parseHuntAnalyser(text, considerProportion),
    [text, considerProportion],
  )

  const matched = onlyCreatureId
    ? parsed.matched.filter((m) => m.creature.id === onlyCreatureId)
    : parsed.matched
  const onlyCreature = onlyCreatureId ? CREATURE_BY_ID.get(onlyCreatureId) : undefined
  const onlyCreatureMissing = Boolean(onlyCreatureId) && text.trim() !== '' && matched.length === 0

  const preview = matched.map((m) => {
    const existing = existingRecords.find((r) => r.id === m.creature.id)
    return { ...m, existing, status: recordStatus(m.killsPer20Min, existing, Boolean(editRecord)) }
  })
  const toSave = preview.filter((p) => p.status === 'new' || p.status === 'replace')
  const newCount = toSave.filter((p) => p.status === 'new').length
  const replaceCount = toSave.length - newCount

  const isValid = toSave.length > 0 && location.trim() !== ''

  function handleSave() {
    if (!isValid) return
    const trimmedLocation = location.trim()
    const updatedAt = new Date().toISOString()
    onSave(
      toSave.map((p) => ({
        id: p.creature.id,
        monsterName: p.creature.name,
        killsPer20Min: p.killsPer20Min,
        location: trimmedLocation,
        updatedAt,
      })),
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hunt-log">Hunt Log</Label>
        <Textarea
          id="hunt-log"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your Hunt Analyser session data here..."
          className="h-40 font-mono text-xs"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={considerProportion}
          onCheckedChange={(checked) => setConsiderProportion(checked === true)}
        />
        Consider 20-min proportionality
      </label>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hunt-location">Location</Label>
        <Input
          id="hunt-location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Oramond, Minotaur Camp, Demon Cave..."
        />
      </div>

      {preview.length > 0 && (
        <div className="flex flex-col gap-1 rounded-md border border-border p-2.5 text-sm">
          {preview.map((p) => (
            <div key={p.creature.id} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <img
                  src={p.creature.imageUrl}
                  alt=""
                  className="size-5 rounded-full object-cover"
                />
                {p.creature.name}
              </span>
              <span
                className={
                  p.status === 'belowMinimum'
                    ? 'text-right text-destructive'
                    : 'text-right text-muted-foreground'
                }
              >
                {p.killsPer20Min} kills/20min — {describeRecordStatus(p.status, p.existing)}
              </span>
            </div>
          ))}
        </div>
      )}

      {onlyCreatureMissing && (
        <p className="text-xs text-muted-foreground">
          {onlyCreature?.name ?? 'This creature'} not found in this log.
        </p>
      )}

      {parsed.ignored.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {parsed.ignored.length} creature{parsed.ignored.length > 1 ? 's' : ''} ignored
          (outside the Master bestiary: Hard/Challenging): {parsed.ignored.join(', ')}
        </p>
      )}

      <div className="mt-2 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!isValid} onClick={handleSave}>
          {saveLabel(newCount, replaceCount)}
        </Button>
      </div>
    </div>
  )
}

function saveLabel(newCount: number, replaceCount: number): string {
  if (newCount + replaceCount <= 1) return replaceCount ? 'Replace existing record' : 'Save'
  const parts = [newCount && `${newCount} new`, replaceCount && `${replaceCount} replaced`]
  return `Save (${parts.filter(Boolean).join(', ')})`
}
