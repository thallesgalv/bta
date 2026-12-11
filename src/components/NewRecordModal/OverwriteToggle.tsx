import { cn } from '@/lib/utils'

interface OverwriteToggleProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

// Lets a hunt that doesn't beat the current record overwrite it anyway.
export function OverwriteToggle({ checked, onCheckedChange }: OverwriteToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors',
        checked
          ? 'border-primary bg-primary/15 text-primary'
          : 'border-border text-muted-foreground hover:text-foreground',
      )}
    >
      {checked ? 'Subscribe Anyway' : 'No subscribe'}
    </button>
  )
}
