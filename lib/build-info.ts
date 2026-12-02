import info from "./build-info.generated.json";

/** True only in test builds made with AI_ACADEMY_FIXTURES=1 (see scripts/content-dirs.mjs). Never on the live site. */
export const TEST_BUILD: boolean = info.fixtures === true;
