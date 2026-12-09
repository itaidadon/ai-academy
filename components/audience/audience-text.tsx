import { audienceParts } from "@/lib/audience";

/**
 * Plain text (sort and widget intros) with inline audience markers (Brief #34): each marked part is a
 * <span data-audience>, and the CSS shows only the reader's own (lib/audience.ts). The same markup is
 * rendered on the server and in the browser, so nothing flashes and nothing mismatches.
 */
export function AudienceText({ text }: { text: string }) {
  const parts = audienceParts(text);
  if (parts.length === 1 && parts[0].audience === null) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) => (p.audience ? <span key={i} data-audience={p.audience}>{p.text}</span> : <span key={i}>{p.text}</span>))}
    </>
  );
}
