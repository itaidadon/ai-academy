"use client";

import { ageLabel } from "@/lib/age-gate";
import { changeAge, useAgeStatus } from "@/lib/age-client";

/** Footer line: "Age: 13 to 17 · Change" ("Not set" for an old "18+" save). Change forgets the answer and asks again. */
export function FooterAge() {
  const status = useAgeStatus();
  if (status === "unknown" || status === "ask") return null;
  return (
    // On small screens the age goes on its own line, so its "·" separator is hidden there
    // (otherwise line 1 would end with a stray "·").
    <span className="block sm:inline">
      <span aria-hidden="true" className="hidden sm:inline">
        {" · "}
      </span>
      {/* Keep "Age: 13 to 17" together. */}
      <span className="whitespace-nowrap">Age: {ageLabel(status) ?? "Not set"}</span>{" "}
      <button
        type="button"
        onClick={() => {
          changeAge();
          window.scrollTo(0, 0);
        }}
        className="inline-flex min-h-11 items-center rounded-sm px-1 font-bold text-brand-ink underline underline-offset-4 hover:no-underline"
      >
        Change<span className="sr-only"> my age</span>
      </button>
    </span>
  );
}
