import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "min-h-11 w-full rounded-md border-[1.5px] border-line-strong bg-card px-4 text-base text-foreground placeholder:text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export { Input };
