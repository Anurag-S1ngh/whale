# Devpost submission draft: Whale

Track: **Theme: Rethinking Waste**

Links (paste into Devpost):
- Live demo: https://whale.deployxa.online
- Code: https://github.com/Anurag-S1ngh/whale
- API docs: https://whale-api.deployxa.online/docs
- Video: _add after recording_

Tagline: *Bake to demand, not to habit. Whale cut a real bakery's waste by 50% in replay while turning fewer customers away.*

---

## Theme paragraph (required)

Independent bakeries bake every morning from habit: the last few weeks plus a safety margin, all at opening. Whatever
isn't sold by closing is binned, because bread and pastries don't keep. Whale targets that bake decision, the point
where the waste is created. It forecasts a range of demand per product, picks the amount that balances a wasted item
against a lost sale, and re-plans at 11:00 and 14:00. We'd measure it with a 4-week pilot in one shop. For two weeks
the baker bakes as usual and weighs the end-of-day bin per product. For two weeks they follow Whale's sheet. Success
means at least 30% fewer kg binned per week with no rise in sell-outs, which we track from the till's last-sale times.
Replayed on 180 unseen days of a real French bakery's sales, Whale cut simulated waste by 50% (~130 kg a week) and
reduced missed sales by 37%.

---

## Inspiration

Walk past any bakery at closing time and you'll see trays going into bags. Small bakeries decide every morning how
much of each item to bake, usually from memory and a safety margin, because running out of croissants feels worse
than throwing some away. We wanted to make that decision with data, without asking a baker to change how they work.

## What it does

Whale gives a bakery a bake sheet for the day, and shows its working:

- **Today:** replays a real day from the dataset hour by hour. You see the opening bake, Whale's top-ups at 11:00
  and 14:00, what sold, and what's left on the shelf. At closing it compares the bin with the baker's habit. Select
  any product to see *why*: its demand range, the cost trade-off in euros, and an hourly chart of stock vs.
  customers.
- **Impact:** six months of unseen days replayed under five policies, plus waste-vs-service curves, a sensitivity
  grid, forecast calibration and per-product results.
- **Your bakery:** upload your own sales CSV and get tomorrow's sheet.

On 180 days the model never saw, compared with the baker's habit (same weekday over the last 4 weeks, +15%):
**50% less waste, demand met 84.9% → 90.4%, 37% fewer missed sales, about €524 a week more profit.** Whale wins on
all three in every cell of a sensitivity grid that varies the bake cost and the habit's buffer.

## How we built it

- **Data:** Kaggle "French bakery daily sales": 234k real line items with timestamps, Jan 2021 to Sep 2022.
- **Sales aren't demand:** when a product sells out, the records go silent. We flag a sell-out when, at the
  product's normal pace, at least 3 more sales were expected after its last one (under a 5% chance of silence by
  luck). We then estimate the missing demand from its typical sales curve, with separate curves for full days and
  short Sunday days.
- **Forecast:** LightGBM quantile regression (19 quantiles, 5th–95th percentile) on scale-free features: lags and
  same-weekday history divided by each product's 28-day average. One global model serves every product. A
  *portable* variant without calendar or product features powers uploads from other bakeries.
- **Decision:** the newsvendor critical ratio, CR = (price − cost) / (price + waste penalty), picks the point in the
  range to bake to.
- **Re-planning:** at 11:00 and 14:00 we compare sales so far with the normal curve, shrink toward the forecast when
  evidence is thin, and bake only what the window until the next check needs.
- **Replay:** a simulation where each policy's bakes go on the shelf and real demand takes from them, one hour at a
  time.
- **Stack:** Python, pandas, LightGBM, FastAPI, Next.js 16, React 19, Tailwind 4, Recharts.

## Challenges we ran into

- **Our first sell-out detector flagged 47% of product-days.** Low sellers often make their last sale at 1pm by
  pure chance. Switching to a Poisson test on the expected remaining sales brought it to a believable 10–20%.
- **Waste alone is a trap.** Baking less always cuts waste. The plain forecast wasted less than our first version
  because it ran out on 38% of product-days. We report waste *and* demand met *and* profit, and plot whole
  waste-vs-service curves.
- **A model trained on one tourist town learned its seasons.** For other bakeries' uploads it assumed a November
  slump. We trained a portable model on the shop's own recent pattern only.

## Accomplishments we're proud of

- Results on unseen days, with a sensitivity grid where Whale wins in every cell.
- Checks against fooling ourselves: nothing from the test period is used in training (including the sell-out
  correction); a stricter replay on recorded sales only still shows 42% less waste and more demand met; and Whale
  beats the habit at every waste-penalty setting from 0% to 100%.
- Forecast ranges that are close to calibrated, and evidence that correcting for sell-outs is what makes them so.
- A replay you can watch: the "why" for every number fits in two sentences of euros.

## What we learned

Most of the waste comes from the decision rule, not the forecast. Baking everything at opening forces a big safety
margin. Splitting the day into waves let Whale bake less *and* run out less.

## What's next

- Pilot with a real bakery, using the protocol in the theme paragraph.
- Connect to common bakery tills (SumUp, Square, Lightspeed) instead of CSV.
- Per-recipe costs and batch sizes (some loaves can't be baked in small top-ups).
- End-of-day markdown and donation suggestions for what's left.
- Café and canteen menus, which have the same bake-ahead problem.

## Built with

python · pandas · lightgbm · scikit-learn · fastapi · next.js · react · typescript · tailwindcss · recharts

---

## Demo video script (≈2:30)

| Time | Screen | Say |
|---|---|---|
| 0:00 | Home page | "Every evening, small bakeries throw out bread they baked out of habit. Whale tells the baker how much to bake, and when, so less ends up in the bin." |
| 0:15 | Home: the result card | "We replayed it on six months of real sales from a French bakery that the model never saw. Half the waste, and more customers served, not fewer." |
| 0:30 | Today, Wednesday 22 June 2022, 07:00 | "This is a real Wednesday. At opening, Whale doesn't bake for the whole day, just enough for the morning." |
| 0:45 | Select Croissant → Why panel | "Why 29 croissants? A leftover costs €1.02 to bake and throw away. A missed sale costs 78 cents. So Whale bakes to the point where that trade-off balances, inside this forecast range." |
| 1:05 | Press Play → stops at 11:00 | "At 11 it checks. The traditional baguette sells all day, so its second batch goes in now. Croissants are running a bit hot: 4 more. Plain baguettes are on track: nothing extra." |
| 1:20 | Let it run to Closed → End of day | "At closing: the baker's habit binned 152 items, 39 kilos. Whale binned 59, 15 kilos, and turned away fewer customers." |
| 1:35 | Impact page: table, then frontier chart | "One day could be luck, so here are 180. Whale is the only policy that cuts waste and missed sales together. At every level of service it wastes less." |
| 1:55 | Sensitivity grid, then calibration chart | "Two numbers aren't in the data: bake cost and the baker's buffer. We varied both, and Whale wins in every cell. Its forecast ranges are calibrated, because we correct for sell-outs first." |
| 2:10 | Your bakery: Try a sample bakery | "Any bakery can upload four weeks of till sales and get tomorrow's sheet." |
| 2:20 | Method page, "How we'd measure it" | "Next: a four-week pilot with a real shop, weighing the bin. About 130 kilos of food a week, from one bakery." |

Recording tips: use the production build (`pnpm build && pnpm start`) so the Next.js dev badge isn't on screen.
Browser at 1440×900, zoom 100%.
