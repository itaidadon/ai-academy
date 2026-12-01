"use client";

import { AGE_LABEL } from "@/lib/age-gate";
import { changeAge, useAgeStatus } from "@/lib/age-client";

/** Footer line: "Age: 16 to 17 · Change". Change forgets the answer and asks again. */
export function FooterAge() {
  const status = useAgeStatus();
  if (status === "unknown" || status === "ask") return null;
  return (
    <>
      {" · "}
      {/* Keep "Age: 13 to 15" together on small screens. */}
      <span className="whitespace-nowrap">Age: {AGE_LABEL[status]}</span>{" "}
      <button
        type="button"
        onClick={() => {
          changeAge();
          window.scrollTo(0, 0);
        }}
        className="inline-flex min-h-11 items-center rounded-sm px-1 font-semibold text-primary underline underline-offset-4 hover:no-underline"
      >
        Change<span className="sr-only"> my age</span>
      </button>
    </>
  );
}
