import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-12">
      <h1 className="text-2xl font-extrabold">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-muted-foreground">It may have moved, or the link has a typo.</p>
      <Button asChild className="mt-6">
        <Link href="/">Back to lessons</Link>
      </Button>
    </div>
  );
}
