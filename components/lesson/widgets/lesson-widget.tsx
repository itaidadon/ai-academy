import type { WidgetData } from "@/lib/widgets";
import { TrainTest } from "./train-test";
import { ThresholdSlider } from "./threshold-slider";
import { NextWordPicker } from "./next-word";
import { NextWordCompare } from "./next-word-compare";

/** Picks the right widget for a block of lesson frontmatter. */
export function LessonWidget({ data }: { data: WidgetData }) {
  switch (data.kind) {
    case "trainTest":
      return <TrainTest data={data} />;
    case "thresholdSlider":
      return <ThresholdSlider data={data} />;
    case "nextWord":
      return <NextWordPicker data={data} />;
    case "nextWordCompare":
      return <NextWordCompare data={data} />;
    case "scamTester":
      return null; // drawn by the lesson page, which has the unit's tester settings
  }
}
