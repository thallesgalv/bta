import { BookOpen, ListChecks, Pencil, Settings, Trash2 } from 'lucide-react'
import { EliteIcon } from '@/components/EliteIcon'
import { RankBadge } from '@/components/RankBadge'
import { ResistanceList } from '@/components/ResistanceList'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CREATURE_BY_ID } from '@/lib/creatures'
import { bredworldTaskUrl, tibiaWikiUrl } from '@/lib/externalLinks'
import {
  ACCEPTABLE_PPM,
  effectiveKills,
  pointsPerMinute,
  projectionMinutes,
} from '@/lib/comparison'
import { formatDuration } from '@/lib/formatDuration'
import { getRank } from '@/lib/ranking'
import { cn } from '@/lib/utils'
import type { HuntRecord, TaskLevel } from '@/types'

interface RecordsTableProps {
  records: HuntRecord[]
  projectionKills: number
  taskLevel: TaskLevel
  // Elite tasks count 20% more kills: kills, projection, PPM and rank use the boosted pace.
  elite: boolean
  emptyMessage: string
  // Omitted for read-only viewers.
  onEdit?: (record: HuntRecord) => void
  onDelete?: (id: string) => void
}

export function RecordsTable({
  records,
  projectionKills,
  taskLevel,
  elite,
  emptyMessage,
  onEdit,
  onDelete,
}: RecordsTableProps) {
  const sorted = [...records].sort((a, b) => b.killsPer20Min - a.killsPer20Min)

  if (records.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border">
      <Table containerClassName="scrollbar-subtle flex-1 overflow-auto">
        <TableHeader className="sticky top-0 z-10 bg-background">
          <TableRow>
            <TableHead className="text-center">Image</TableHead>
            <TableHead>Name</TableHead>
            <TableHead className="text-center">Ranking</TableHead>
            {elite ? (
              <>
                <TableHead className="text-center">
                  <span className="inline-flex items-center gap-1.5">
                    <EliteIcon className="size-4" /> Elite kills per 20 min
                  </span>
                </TableHead>
                <TableHead className="text-center">
                  <span className="inline-flex items-center gap-1.5">
                    <EliteIcon className="size-4" /> Elite Projection
                  </span>
                </TableHead>
              </>
            ) : (
              <>
                <TableHead className="text-center">Kills per 20 min</TableHead>
                <TableHead className="text-center">Projection</TableHead>
              </>
            )}
            <TableHead className="text-center">PPM</TableHead>
            <TableHead className="text-center">Location</TableHead>
            <TableHead className="text-center">Weakness/Resistances</TableHead>
            {onEdit && onDelete && <TableHead className="w-10" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((record) => {
            const kills = effectiveKills(record.killsPer20Min, elite)
            const rank = getRank(kills)
            const resistances = CREATURE_BY_ID.get(record.id)?.resistances
            const minutes =
              projectionKills > 0 ? projectionMinutes(projectionKills, kills) : null
            const ppm = minutes !== null ? pointsPerMinute(taskLevel, minutes) : null
            return (
              <TableRow key={record.id}>
                <TableCell className="text-center">
                  <img
                    src={CREATURE_BY_ID.get(record.id)?.imageUrl}
                    alt={record.monsterName}
                    className="mx-auto size-8 rounded-full object-cover"
                  />
                </TableCell>
                <TableCell className="font-medium text-foreground">
                  <div className="flex items-center gap-1.5">
                    <span>{record.monsterName}</span>
                    <a
                      href={tibiaWikiUrl(record.monsterName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open in TibiaWiki"
                      className="text-muted-foreground transition-colors hover:text-primary"
                    >
                      <BookOpen className="size-3.5" />
                    </a>
                    <a
                      href={bredworldTaskUrl(record.monsterName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open in Bredworld Task Delivery"
                      className="text-muted-foreground transition-colors hover:text-primary"
                    >
                      <ListChecks className="size-3.5" />
                    </a>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <RankBadge rank={rank} />
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  {Math.round(kills)}{' '}
                  <span className="text-[10px] text-muted-foreground">
                    ({Number((kills / 20).toFixed(1))} KPM)
                  </span>
                </TableCell>
                <TableCell className="text-center tabular-nums">
                  {minutes !== null ? formatDuration(minutes) : '—'}
                </TableCell>
                <TableCell
                  className={cn(
                    'text-center font-medium tabular-nums',
                    ppm === null
                      ? 'text-muted-foreground'
                      : ppm >= ACCEPTABLE_PPM
                        ? 'text-emerald-400'
                        : 'text-rose-400',
                  )}
                >
                  {ppm !== null ? ppm.toFixed(2) : '—'}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant="secondary">{record.location}</Badge>
                </TableCell>
                <TableCell className="text-center">
                  {resistances && <ResistanceList resistances={resistances} />}
                </TableCell>
                {onEdit && onDelete && (
                  <TableCell className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm">
                          <Settings className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => onEdit(record)}>
                          <Pencil /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => onDelete(record.id)}
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
