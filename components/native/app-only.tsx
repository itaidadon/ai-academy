// Brief #36 fix round (M1): what the WEBSITE build gets for "@/components/native/app-only": stand-ins that render
// nothing and import nothing (no "use client", no @capacitor/*), so the website's pages and scripts stay exactly as
// they were. The iPhone app build swaps in ./app-only.app.tsx instead (next.config.ts, GLIMZU_APP=1).
// Server pages only render these behind APP_BUILD, so on the website they are never even called.
import type * as Real from "./app-only.app";

const nothing = () => null;
export const NativeHost: typeof Real.NativeHost = nothing;
export const NudgeCard: typeof Real.NudgeCard = nothing;
export const DayTwoReminder: typeof Real.DayTwoReminder = nothing;
export const AppHomeScreenTip: typeof Real.AppHomeScreenTip = nothing;
