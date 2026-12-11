# Whale — bake to demand, not to habit

> Arbiter Hacks V1 · Theme Track: Rethinking Waste · Deadline Dec 20, 2026 9:00pm PST

## Problem Statement

How might we tell a small bakery exactly how much of each item to bake, and when, so it stops binning unsold goods every evening without running out for customers?

## Recommended Direction

**Whale** turns a bakery's past sales into a bake plan for the day. Most tools forecast an average and stop there. Whale uses the forecast's full range of likely demand and picks the amount that **maximizes expected profit**, weighing what a wasted item costs against what a lost sale costs (the newsvendor model). A croissant and a celebration cake get different safety margins, and the reason comes from their prices, not a hunch.

During the day it **re-plans**. The morning bake covers early demand. At 11:00 and 14:00 Whale compares actual sales so far with the forecast and says "bake 12 more" or "stop, you're covered."

Every claim is **tested against past data**. Whale replays months of real sales from the public French bakery dataset and compares three ways of deciding: the baker's habit, a plain forecast, and Whale's cost-based decision. It reports waste avoided (units, € and kg), stockouts, and profit for each.

## Key Assumptions to Validate

- [ ] **The dataset supports this.** Confirm each sale has a time, there are 30+ products, and there's about a year or more of history. If not, switch datasets on day 1.
- [ ] **Accounting for sellouts beats a naive model.** Sales are not demand: a sold-out day only shows "at least this much." Compare a model that handles this against one that doesn't.
- [ ] **Cost-based decisions beat the plain forecast on profit, not just accuracy.** If Whale wins on waste but loses badly on lost sales, tune before filming.
- [ ] **Re-planning during the day adds value.** Replay morning-bake-only vs. with re-planning and report the waste cut.
- [ ] **The impact numbers hold up.** Use a stated, editable baseline and stated cost ratios. Sensitivity check: does Whale still win if margins are ±20%?

## MVP Scope

**In:**
1. Load and clean the real bakery dataset; calendar features (weekday, holidays, school breaks, optional weather).
2. Per-product forecast that predicts a range (LightGBM quantile loss), plus a mean-only version to compare against.
3. Correction for sold-out days.
4. Cost-based decision step (cost of waste vs. cost of a lost sale), costs editable per product.
5. Re-planning at 11:00 and 14:00.
6. Replay vs. past data: baker's habit, plain forecast, Whale → waste (units, €, kg), stockouts, profit.
7. Web app: **Today** (bake sheet + live re-plan), **Why** (forecast range + cost trade-off), **Impact** (replay results).
8. Upload your own sales CSV and get a plan.

**Team split (4):** ML · Decisions + API · Frontend · Story (data checks, impact maths, video, write-up)

**Timeline:**
- Days 1–2: data checked, plain forecast, baker's-habit baseline
- Days 3–5: range forecast, cost-based decision, sold-out correction, replay
- Days 4–7: app screens wired to the API
- Day 8: feature freeze, polish, record video
- Day 9: write-up, submit with a 12-hour buffer

## Not Doing (and Why)

- **Waste-bin photos** — second hard AI problem, no training data.
- **Ingredient ordering / inventory** — no data; dilutes the message.
- **Discount listings / donating leftovers** — "next steps" in the write-up; prevention is the stronger story.
- **Logins, multi-bakery, billing** — not scored, eats days.
- **Native mobile app / SMS** — make Today work well on a phone instead.
- **Restaurants / dining halls** — no real public data; next market.
- **LLM chat** — looks like every AI-wrapper entry.

## Open Questions

- Is the dataset's history long and clean enough per product?
- What baker's-habit baseline is fair? Agree on one rule up front.
- Which kg-per-item and CO₂ figures to cite? One published source.
- Theme metric: "€ and kg of baked goods avoided per week vs. a stated habit baseline, with stockout rate held within X%." Fix X before the replay.
