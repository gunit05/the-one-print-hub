import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'bg-violet-600/20 text-violet-300 border border-violet-500/30',
        primary:
          'bg-white text-black font-bold',
        amber:
          'bg-amber-500/20 text-amber-300 border border-amber-500/30',
        outline:
          'bg-transparent border border-white/15 text-zinc-300',
        secondary:
          'bg-zinc-800 text-zinc-300 border border-white/8',
        destructive:
          'bg-red-600/20 text-red-400 border border-red-500/30',
        live:
          'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
