import { useState } from 'react'
import { HuntAnalyserTab } from '@/components/NewRecordModal/HuntAnalyserTab'
import { ManualTab } from '@/components/NewRecordModal/ManualTab'
import { TaskLevelIcon } from '@/components/TaskLevelIcon'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TASK_LEVEL_LABEL, TASK_LEVELS, TASK_POINTS } from '@/lib/comparison'
import { newEntryId } from '@/lib/huntEntries'
import type { HuntEntry, HuntRecord, TaskLevel } from '@/types'

// What each tab produces; the modal adds the session-wide fields.
export interface EntryDraft {
  creatureId: string
  monsterName: string
  killsPer20Min: number
  location: string
  sessionMinutes: number | null
  rawKills: number | null
}

interface NewRecordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingRecords: HuntRecord[]
  onSave: (entries: HuntEntry[]) => void
  // Prefills the forms for one creature (from the table's "New entry").
  creatureRecord?: HuntRecord | null
  defaultTaskLevel: TaskLevel
}

export function NewRecordModal({ open, onOpenChange, creatureRecord, ...rest }: NewRecordModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {creatureRecord ? `New entry: ${creatureRecord.monsterName}` : 'New record'}
          </DialogTitle>
        </DialogHeader>
        {/* Keyed so every opening starts from fresh defaults. */}
        {open && (
          <NewRecordForm
            key={creatureRecord?.id ?? 'new'}
            creatureRecord={creatureRecord}
            onClose={() => onOpenChange(false)}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function todayInputValue(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

// Today keeps the current time; a past day is stored at local noon.
function dateInputToIso(value: string): string {
  if (value === todayInputValue()) return new Date().toISOString()
  return new Date(`${value}T12:00:00`).toISOString()
}

interface NewRecordFormProps extends Omit<NewRecordModalProps, 'open' | 'onOpenChange'> {
  onClose: () => void
}

function NewRecordForm({
  existingRecords,
  onSave,
  creatureRecord,
  defaultTaskLevel,
  onClose,
}: NewRecordFormProps) {
  const [date, setDate] = useState(todayInputValue)
  const [party, setParty] = useState(false)
  const [taskLevel, setTaskLevel] = useState<TaskLevel>(defaultTaskLevel)

  function handleSave(drafts: EntryDraft[]) {
    const isoDate = dateInputToIso(date || todayInputValue())
    onSave(
      drafts.map((draft) => ({
        ...draft,
        entryId: newEntryId(),
        date: isoDate,
        party,
        taskLevel,
      })),
    )
    onClose()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="entry-date">Date</Label>
        <Input
          id="entry-date"
          type="date"
          value={date}
          max={todayInputValue()}
          onChange={(e) => setDate(e.target.value)}
          className="w-44"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RadioGroup
          value={taskLevel}
          onValueChange={(v) => setTaskLevel(v as TaskLevel)}
          className="flex w-auto items-center gap-3"
          aria-label="Task level"
        >
          {TASK_LEVELS.map((level) => (
            <label
              key={level}
              htmlFor={`entry-task-level-${level}`}
              title={`${TASK_LEVEL_LABEL[level]} (${TASK_POINTS[level]} pts)`}
              className="flex cursor-pointer items-center gap-1.5 text-sm"
            >
              <RadioGroupItem id={`entry-task-level-${level}`} value={level} />
              <TaskLevelIcon level={level} />
            </label>
          ))}
        </RadioGroup>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={party} onCheckedChange={(checked) => setParty(checked === true)} />
          Party hunt
        </label>
      </div>
      {party && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Party hunts are logged but don't count for the ranking or tierlist.
        </p>
      )}

      <Tabs defaultValue="hunt-analyser">
        <TabsList className="w-full">
          <TabsTrigger value="hunt-analyser">Hunt Analyser</TabsTrigger>
          <TabsTrigger value="manual">Manual</TabsTrigger>
        </TabsList>
        <TabsContent value="hunt-analyser" className="pt-3">
          <HuntAnalyserTab
            existingRecords={existingRecords}
            party={party}
            onlyCreatureId={creatureRecord?.id}
            initialLocation={creatureRecord?.location}
            onSave={handleSave}
            onCancel={onClose}
          />
        </TabsContent>
        <TabsContent value="manual" className="pt-3">
          <ManualTab
            existingRecords={existingRecords}
            party={party}
            initial={creatureRecord}
            onSave={(draft) => handleSave([draft])}
            onCancel={onClose}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
