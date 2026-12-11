import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EliteIcon } from '@/components/EliteIcon'
import { NewRecordModal } from '@/components/NewRecordModal/NewRecordModal'
import { RecordsTable } from '@/components/RecordsTable'
import { TaskLevelIcon } from '@/components/TaskLevelIcon'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { TASK_LEVEL_LABEL, TASK_LEVELS, TASK_POINTS } from '@/lib/comparison'
import { useMasterRecords } from '@/lib/useMasterRecords'
import { deleteRecord, saveHuntRecords } from '@/lib/recordsStore'
import { getEliteMode, getTaskLevel, setEliteMode, setTaskLevel } from '@/lib/storage'
import type { HuntRecord, TaskLevel } from '@/types'

export function HuntsPage() {
  const { records, loaded, canEdit } = useMasterRecords()
  const [modalOpen, setModalOpen] = useState(false)
  const [editRecord, setEditRecord] = useState<HuntRecord | null>(null)
  const [search, setSearch] = useState('')
  const [projectionKills, setProjectionKills] = useState('450')
  const [taskLevel, setTaskLevelState] = useState<TaskLevel>(() => getTaskLevel())
  const [elite, setEliteState] = useState(() => getEliteMode())

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return records
    return records.filter((r) => r.monsterName.toLowerCase().includes(query))
  }, [records, search])

  function handleTaskLevelChange(next: TaskLevel) {
    setTaskLevelState(next)
    setTaskLevel(next)
  }

  function handleEliteChange(next: boolean) {
    setEliteState(next)
    setEliteMode(next)
  }

  function openNewModal() {
    setEditRecord(null)
    setModalOpen(true)
  }

  function openEditModal(record: HuntRecord) {
    setEditRecord(record)
    setModalOpen(true)
  }

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}nazg-outfit.gif`}
            alt="Nazg"
            className="size-16 object-contain [image-rendering:pixelated]"
          />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Nazg BTA</h1>
            <p className="text-sm text-muted-foreground">Bounty Task Analyzer</p>
          </div>
        </div>
        {canEdit && (
          <Button onClick={openNewModal}>
            <Plus /> New Record
          </Button>
        )}
      </header>

      <div className="flex shrink-0 items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find creature..."
            className="pl-8"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-sm text-muted-foreground whitespace-nowrap">Kills</span>
          <Input
            type="text"
            inputMode="numeric"
            value={projectionKills}
            onChange={(e) => setProjectionKills(e.target.value.replace(/\D/g, ''))}
            className="w-24"
          />
        </div>
        <RadioGroup
          value={taskLevel}
          onValueChange={(v) => handleTaskLevelChange(v as TaskLevel)}
          className="flex w-auto items-center gap-3"
          aria-label="Current task level"
        >
          {TASK_LEVELS.map((level) => (
            <label
              key={level}
              htmlFor={`task-level-${level}`}
              title={`${TASK_LEVEL_LABEL[level]} (${TASK_POINTS[level]} pts)`}
              className="flex cursor-pointer items-center gap-1.5 text-sm"
            >
              <RadioGroupItem id={`task-level-${level}`} value={level} />
              <TaskLevelIcon level={level} />
            </label>
          ))}
        </RadioGroup>
        <label
          title="Elite task (+20% kills)"
          className="flex cursor-pointer items-center gap-1.5 text-sm"
        >
          <Checkbox
            checked={elite}
            onCheckedChange={(checked) => handleEliteChange(checked === true)}
          />
          <EliteIcon />
        </label>
        <span className="text-sm text-muted-foreground whitespace-nowrap">
          {records.length} registered creature{records.length !== 1 ? 's' : ''}
        </span>
      </div>

      <RecordsTable
        records={filteredRecords}
        projectionKills={Number(projectionKills) || 0}
        taskLevel={taskLevel}
        elite={elite}
        emptyMessage={
          !loaded ? 'Loading...' : records.length === 0 ? 'No records yet.' : 'No creature found.'
        }
        onEdit={canEdit ? openEditModal : undefined}
        onDelete={canEdit ? deleteRecord : undefined}
      />

      <NewRecordModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        existingRecords={records}
        onSave={(saved, forceIds) =>
          saveHuntRecords(saved, { force: editRecord !== null, forceIds: new Set(forceIds) })
        }
        editRecord={editRecord}
      />
    </div>
  )
}
