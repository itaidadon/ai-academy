// Brief #36 fix round (M1): the real app-only components. Only the app build loads this file: next.config.ts points
// "@/components/native/app-only" here when GLIMZU_APP=1. The website build gets ./app-only.tsx (stand-ins that
// render nothing and import nothing), so no app code and no @capacitor/* reach glimzu.com.
export { NativeHost } from "./native-host";
export { NudgeCard } from "./nudge-card";
export { DayTwoReminder } from "./day-two-reminder";
export { AppHomeScreenTip } from "./home-screen-tip";
