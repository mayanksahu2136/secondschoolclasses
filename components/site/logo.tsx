import { cn } from '@/lib/utils';
import { GraduationCap } from 'lucide-react';

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-xl shadow-sm',
          light ? 'bg-white/15 text-white' : 'bg-primary text-white'
        )}
      >
        <GraduationCap className="h-5 w-5" strokeWidth={2} />
      </span>
      <span className="leading-tight">
        <span className={cn('block text-[15px] font-extrabold tracking-tight', light ? 'text-white' : 'text-foreground')}>
          Second School
        </span>
        <span className={cn('block text-[11px] font-semibold uppercase tracking-[0.18em]', light ? 'text-white/70' : 'text-secondary')}>
          Classes
        </span>
      </span>
    </span>
  );
}
