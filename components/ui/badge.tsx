import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-[13px] font-bold",
  {
    variants: {
      variant: {
        default: "bg-secondary text-secondary-foreground",
        // "New" tag: gold fill, on-gold text. Premium tag: gold edge on gold-soft.
        progress: "bg-progress text-progress-foreground",
        premium: "border border-gold bg-progress-soft text-gold",
        outline: "border border-line-strong text-muted-foreground",
        placeholder: "border border-dashed border-retry text-retry",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
