import { LayoutList } from 'lucide-react'
import { RankBadge } from '@/components/RankBadge'
import { CREATURE_BY_ID } from '@/lib/creatures'
import { getRank, RANK_ORDER } from '@/lib/ranking'
import { useMasterRecords } from '@/lib/useMasterRecords'

export function TierlistPage() {
  const { records, loaded } = useMasterRecords()
  const sorted = [...records].sort((a, b) => b.killsPer20Min - a.killsPer20Min)
  const tiers = RANK_ORDER.map((rank) => ({
    rank,
    records: sorted.filter((r) => getRank(r.killsPer20Min) === rank),
  }))

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex shrink-0 items-center gap-3">
        <LayoutList className="size-8 text-muted-foreground" />
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Tierlist</h1>
          <p className="text-sm text-muted-foreground">Based on the recorded hunts</p>
        </div>
      </header>
      {records.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
          {loaded ? 'No records yet.' : 'Loading...'}
        </div>
      ) : (
        <div className="scrollbar-subtle -mr-2 flex min-h-0 flex-col gap-2 overflow-y-auto pr-2">
          {tiers.map(({ rank, records: tierRecords }) => (
            <div key={rank} className="flex min-h-28 shrink-0 gap-2">
              <RankBadge rank={rank} size="lg" className="w-40 shrink-0" />
              <div className="flex flex-1 flex-wrap items-start gap-3 rounded-md border border-border bg-muted/30 p-2">
                {tierRecords.length === 0 ? (
                  <span className="self-center text-sm text-muted-foreground">—</span>
                ) : (
                  tierRecords.map((record) => (
                    <div
                      key={record.id}
                      title={record.monsterName}
                      className="flex w-24 flex-col items-center gap-1 text-center"
                    >
                      <img
                        src={CREATURE_BY_ID.get(record.id)?.imageUrl}
                        alt={record.monsterName}
                        className="size-12 object-contain"
                      />
                      <span className="w-full truncate text-[11px] font-medium text-foreground">
                        {record.monsterName}
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {record.killsPer20Min}/20m
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
