import Image from 'next/image';
import { cn } from '@/lib/utils';

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-border">
        <Image
          src="/images/ssc/logo.jpg"
          alt="Second School Classes Prayagraj logo"
          width={40}
          height={40}
          priority
          className="h-full w-full object-cover"
        />
      </span>
      <span className="leading-tight">
        <span className={cn('block text-sm font-extrabold tracking-tight', light ? 'text-white' : 'text-foreground')}>
          Second School
        </span>
        <span className={cn('block text-xs font-semibold uppercase tracking-[0.14em]', light ? 'text-slate-300' : 'text-secondary')}>
          Classes
        </span>
      </span>
    </span>
  );
}
