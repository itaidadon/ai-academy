import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex max-w-full items-center justify-center gap-2 whitespace-normal text-center leading-snug rounded-md font-bold transition-[transform,background-color] duration-[var(--dur-fast)] active:translate-y-px disabled:pointer-events-none disabled:border-line disabled:bg-surface-sunken disabled:text-ink-faint disabled:shadow-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // One primary per screen: teal with the brand glow (design system "Button").
        default: "border-[1.5px] border-primary bg-primary text-primary-foreground shadow-glow-brand hover:bg-primary/90",
        secondary: "border-[1.5px] border-line-strong bg-surface-raised text-foreground hover:bg-muted",
        outline: "border-[1.5px] border-line-strong bg-transparent text-foreground hover:bg-surface-raised",
        ghost: "text-foreground hover:bg-surface-raised",
        progress: "border-[1.5px] border-progress bg-progress text-progress-foreground hover:bg-progress/90",
        link: "text-brand-ink underline underline-offset-4 hover:no-underline",
      },
      size: {
        default: "min-h-11 px-5 py-2 text-base",
        sm: "min-h-11 px-4 py-1 text-sm",
        lg: "min-h-12 px-7 py-2 text-lg",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** React 19 passes ref as a normal prop (used to move focus to a button). */
  ref?: React.Ref<HTMLButtonElement>;
}

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
