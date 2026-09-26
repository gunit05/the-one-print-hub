import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-[#087f76] text-[#ffffff] shadow-md shadow-teal-900/15 hover:bg-[#096e67] hover:-translate-y-0.5 active:translate-y-0',
        primary:
          'bg-white text-black font-bold shadow-lg shadow-white/20 hover:bg-zinc-100 hover:-translate-y-0.5 hover:shadow-white/30 active:translate-y-0',
        amber:
          'bg-[#d76850] text-[#ffffff] font-bold shadow-md shadow-rose-900/10 hover:bg-[#c85a45] hover:-translate-y-0.5 active:translate-y-0',
        glow:
          'bg-[#087f76] text-[#ffffff] shadow-[0_8px_24px_rgba(8,127,118,0.18)] hover:bg-[#096e67] hover:shadow-[0_10px_28px_rgba(8,127,118,0.25)] hover:-translate-y-0.5 active:translate-y-0',
        outline:
          'border border-[#d6e2e0] bg-white text-[#344749] hover:border-[#8ec8bf] hover:text-[#087f76] hover:bg-[#f4faf9]',
        ghost:
          'bg-transparent text-zinc-400 hover:text-white hover:bg-white/5',
        destructive:
          'bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 hover:text-red-300',
        violet_outline:
          'border border-[#b9ded8] bg-[#e9f5f3] text-[#087f76] hover:border-[#78bdb2] hover:text-[#075d56] hover:bg-[#dff0ed]',
        link:
          'text-[#087f76] underline-offset-4 hover:underline hover:text-[#075d56]',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm: 'h-8 rounded-full px-4 text-xs',
        lg: 'h-12 rounded-full px-8 text-base',
        xl: 'h-14 rounded-full px-10 text-base font-bold',
        icon: 'h-9 w-9 rounded-full',
        icon_sm: 'h-7 w-7 rounded-full text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
