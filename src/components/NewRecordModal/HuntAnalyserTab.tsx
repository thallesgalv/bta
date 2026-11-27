import { useMemo, useState } from 'react'
import type { EntryDraft } from '@/components/NewRecordModal/NewRecordModal'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CREATURE_BY_ID } from '@/lib/creatures'
import { describeEntryStatus, entryStatus } from '@/lib/huntEntries'
import { parseHuntAnalyser } from '@/lib/parseHuntAnalyser'
import type { HuntRecord } from '@/types'

interface HuntAnalyserTabProps {
  existingRecords: HuntRecord[]
  party: boolean
  onlyCreatureId?: string
  initialLocation?: string
  onSave: (drafts: EntryDraft[]) => void
  onCancel: () => void
}

export function HuntAnalyserTab({
  existingRecords,
  party,
  onlyCreatureId,
  initialLocation,
  onSave,
  onCancel,
}: HuntAnalyserTabProps) {
  const [text, setText] = useState('')
  const [considerProportion, setConsiderProportion] = useState(true)
  const [location, setLocation] = useState(initialLocation ?? '')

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
    const best = existingRecords.find((r) => r.id === m.creature.id)
    return { ...m, best, status: entryStatus(m.killsPer20Min, party, best) }
  })
  const countingCount = preview.filter((p) => p.status === 'counts').length

  const isValid = preview.length > 0 && location.trim() !== ''

  function handleSave() {
    if (!isValid) return
    const trimmedLocation = location.trim()
    onSave(
      preview.map((p) => ({
        creatureId: p.creature.id,
        monsterName: p.creature.name,
        killsPer20Min: p.killsPer20Min,
        location: trimmedLocation,
        sessionMinutes: parsed.sessionMinutes,
        rawKills: p.rawKills,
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
                  p.status === 'counts' ? 'text-right text-emerald-400' : 'text-right text-muted-foreground'
                }
              >
                {p.killsPer20Min} kills/20min — {describeEntryStatus(p.status, p.best)}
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
          {preview.length > 1
            ? `Save ${preview.length} entries (${countingCount} counting)`
            : 'Save'}
        </Button>
      </div>
    </div>
  )
}
