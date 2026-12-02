/**
 * "What you'll build": a picture of a finished unit 4 poll (the pizza-or-tacos example from lesson 4.1).
 * Not a real poll: the buttons are drawings, so they're hidden from screen readers and can't be pressed.
 */
export function PollPreview({ caption = "What you'll build" }: { caption?: string }) {
  return (
    <figure className="mt-3 rounded-md border-[1.5px] border-line-strong bg-surface-sunken p-3 shadow-card">
      <figcaption className="text-[13px] font-bold text-muted-foreground">{caption}</figcaption>
      <p className="mt-1 text-center font-bold">Would you rather: pizza or tacos?</p>
      <div aria-hidden="true" className="mt-2 grid grid-cols-2 gap-2">
        <span className="rounded-md bg-primary py-2 text-center font-bold text-primary-foreground">Pizza</span>
        <span className="rounded-md bg-xp py-2 text-center font-bold text-background">Tacos</span>
      </div>
    </figure>
  );
}
