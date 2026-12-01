"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Copies text to the clipboard (with a fallback for older browsers) and says so. */
export function CopyButton({ label, text, variant = "default" }: { label: string; text: () => string; variant?: "default" | "outline" }) {
  const [state, setState] = React.useState<"idle" | "done" | "empty" | "failed">("idle");
  async function copy() {
    const t = text();
    if (!t.trim()) {
      setState("empty");
      return;
    }
    try {
      await navigator.clipboard.writeText(t);
      setState("done");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = t;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      setState(ok ? "done" : "failed");
    }
    window.setTimeout(() => setState("idle"), 2500);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" variant={variant} onClick={copy}>
        {state === "done" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {label}
      </Button>
      <span aria-live="polite" className="text-sm font-semibold">
        {state === "done" ? "Copied." : state === "empty" ? "Nothing to copy yet." : state === "failed" ? "Couldn't copy. Select the text and copy it by hand." : ""}
      </span>
    </span>
  );
}
