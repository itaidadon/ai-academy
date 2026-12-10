"use client";

// The website's "add to home screen" tip, in the iPhone app build (Brief #36). Inside the app there's no home screen
// to add (the app is already there), so it never shows. The same build in a normal browser shows it as the website
// does. The website build never loads this file (app/layout.tsx renders HomeScreenTip directly).
import { HomeScreenTip } from "@/components/day2/home-screen-tip";
import { isNativeApp } from "@/lib/native";
import { useClientOnce } from "@/lib/use-client-once";

export function AppHomeScreenTip({ firstLesson }: { firstLesson: number }) {
  const native = useClientOnce(isNativeApp);
  if (native !== false) return null;
  return <HomeScreenTip firstLesson={firstLesson} />;
}
