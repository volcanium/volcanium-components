import { describe, expect, it } from "vitest";
import { aiEnabled } from "./AiProvider";

describe("aiEnabled", () => {
  it("active seulement si `ia` est dans org_apps", () => {
    expect(aiEnabled(["mail", "ia"])).toBe(true);
    expect(aiEnabled(["mail"])).toBe(false);
    expect(aiEnabled([])).toBe(false);
    expect(aiEnabled(undefined)).toBe(false);
    expect(aiEnabled(null)).toBe(false);
    expect(aiEnabled("ia" as unknown as string[])).toBe(false);
  });
});
