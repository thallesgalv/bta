import eliteIcon from '@/assets/task-levels/elite.png'
import { cn } from '@/lib/utils'

export function EliteIcon({ className }: { className?: string }) {
  return (
    <img
      src={eliteIcon}
      alt="Elite"
      title="Elite"
      className={cn('size-5 shrink-0 object-contain', className)}
    />
  )
}
