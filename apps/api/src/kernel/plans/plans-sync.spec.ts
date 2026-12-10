import { HISTORY_DAYS_ON_FREE, PLANS } from "./plans";
import * as pricing from "../../../../web/src/platform/marketing/plan-limits";

/**
 * The public pricing page builds its copy from apps/web/src/platform/marketing/plan-limits.ts.
 * This test fails when those numbers drift from what the API actually enforces, so a price-page
 * change can't silently promise more (or less) than the product delivers.
 */
describe("pricing page matches enforced plans", () => {
  const pairs = [
    ["FREE", "free"],
    ["TEAM", "team"],
    ["BUSINESS", "business"],
  ] as const;

  it.each(pairs)("%s limits", (api, web) => {
    expect(pricing.PLAN_LIMITS[web]).toEqual(PLANS[api].limits);
  });

  it.each(pairs)("%s features", (api, web) => {
    expect([...pricing.PLAN_FEATURES[web]].sort()).toEqual([...PLANS[api].features].sort());
  });

  it("history window on Free", () => {
    expect(pricing.HISTORY_DAYS_ON_FREE).toBe(HISTORY_DAYS_ON_FREE);
  });
});
