import { CalendarDays, Trash2, Users } from 'lucide-react'
import { Fragment, useMemo } from 'react'
import { TaskLevelIcon } from '@/components/TaskLevelIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TASK_POINTS } from '@/lib/comparison'
import { CREATURE_BY_ID } from '@/lib/creatures'
import { formatDuration } from '@/lib/formatDuration'
import { bestEntryByCreature } from '@/lib/huntEntries'
import { deleteEntry } from '@/lib/recordsStore'
import { useMasterRecords } from '@/lib/useMasterRecords'
import { cn } from '@/lib/utils'
import type { HuntEntry } from '@/types'

const COLUMN_COUNT = 10

function dayKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const dayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})
const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })

function entryPoints(entry: HuntEntry): number | null {
  return entry.taskLevel ? TASK_POINTS[entry.taskLevel] : null
}

export function DailyLogPage() {
  const { entries, loaded, canEdit } = useMasterRecords()

  const countedIds = useMemo(
    () => new Set(Array.from(bestEntryByCreature(entries).values(), (e) => e.entryId)),
    [entries],
  )

  const days = useMemo(() => {
    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date))
    const groups = new Map<string, HuntEntry[]>()
    for (const entry of sorted) {
      const key = dayKey(entry.date)
      groups.set(key, [...(groups.get(key) ?? []), entry])
    }
    return Array.from(groups, ([key, dayEntries]) => ({
      key,
      label: dayFormatter.format(new Date(dayEntries[0].date)),
      entries: dayEntries,
      minutes: dayEntries.reduce((sum, e) => sum + (e.sessionMinutes ?? 0), 0),
      points: dayEntries.reduce((sum, e) => sum + (entryPoints(e) ?? 0), 0),
    }))
  }, [entries])

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex shrink-0 items-center gap-3">
        <CalendarDays className="size-8 text-muted-foreground" />
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Daily Log</h1>
          <p className="text-sm text-muted-foreground">Every hunt session, grouped by day</p>
        </div>
      </header>

      {entries.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
          {loaded ? 'No entries yet.' : 'Loading...'}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border">
          <Table containerClassName="scrollbar-subtle flex-1 overflow-auto">
            <TableHeader className="sticky top-0 z-10 bg-background">
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Creature</TableHead>
                <TableHead className="text-center">Session</TableHead>
                <TableHead className="text-center">Kills</TableHead>
                <TableHead className="text-center">Kills per 20 min</TableHead>
                <TableHead className="text-center">Task</TableHead>
                <TableHead className="text-center">Points</TableHead>
                <TableHead className="text-center">Party</TableHead>
                <TableHead className="text-center">Location</TableHead>
                <TableHead className="text-center">Ranking</TableHead>
                {canEdit && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {days.map((day) => (
                <Fragment key={day.key}>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableCell
                      colSpan={COLUMN_COUNT + (canEdit ? 1 : 0)}
                      className="text-sm font-medium"
                    >
                      <span className="capitalize text-foreground">{day.label}</span>
                      <span className="ml-3 text-xs font-normal text-muted-foreground">
                        {day.entries.length} entr{day.entries.length === 1 ? 'y' : 'ies'}
                        {day.minutes > 0 && ` · ${formatDuration(day.minutes)} hunted`}
                        {day.points > 0 && ` · ${day.points} pts`}
                      </span>
                    </TableCell>
                  </TableRow>
                  {day.entries.map((entry) => {
                    const counted = countedIds.has(entry.entryId)
                    const points = entryPoints(entry)
                    return (
                      <TableRow key={entry.entryId}>
                        <TableCell className="tabular-nums text-muted-foreground">
                          {timeFormatter.format(new Date(entry.date))}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          <div className="flex items-center gap-2">
                            <img
                              src={CREATURE_BY_ID.get(entry.creatureId)?.imageUrl}
                              alt=""
                              className="size-6 rounded-full object-cover"
                            />
                            {entry.monsterName}
                          </div>
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {entry.sessionMinutes !== null
                            ? formatDuration(entry.sessionMinutes)
                            : '—'}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {entry.rawKills ?? '—'}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          {entry.killsPer20Min}
                        </TableCell>
                        <TableCell className="text-center">
                          {entry.taskLevel ? (
                            <span className="inline-flex justify-center">
                              <TaskLevelIcon level={entry.taskLevel} />
                            </span>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">{points ?? '—'}</TableCell>
                        <TableCell className="text-center">
                          {entry.party ? (
                            <Users className="mx-auto size-4 text-sky-400" aria-label="Party" />
                          ) : (
                            <span className="text-muted-foreground">Solo</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary">{entry.location}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <span
                            className={cn(
                              'text-xs',
                              counted ? 'font-medium text-emerald-400' : 'text-muted-foreground',
                            )}
                          >
                            {counted ? 'Counted' : 'Logged only'}
                          </span>
                        </TableCell>
                        {canEdit && (
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              title="Delete entry"
                              onClick={() => deleteEntry(entry.entryId)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
