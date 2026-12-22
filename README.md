# Zero-Proof Mixology Lab

Tap what's in your kitchen, watch an animated glass fill, and get non-alcoholic drinks you can make right now. Built for an Indian audience first: chai, shikanji, lassi, sharbats and cold coffees sit alongside mocktails and cold brew tonics.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

## How it works

- `public/data/` holds the dataset (677 drinks, 152 ingredients), the trained suggestion model (`model.json`) and the learned pour order (`order.json`). Everything runs in the browser, no backend.
- `src/lib/engine.js` is the engine: pantry matching with substitutions, "1 ingredient away", chemistry warnings (acid curdles milk), Custom Lab 2:1:1 balancing, season/mood/vibe ranking and next-ingredient suggestions.
- `src/lib/sequencer.js` works out **how to build any drink** from its ingredients: each ingredient gets a role (syrup, juice, milk, tea, coffee, powder, fizz...), layered drinks are ordered by density (heaviest first, hot espresso floats), light syrups stir into the base, matcha and cocoa are whisked into a slurry, ice goes in before floats and fizz, and everything else follows the order learned from the recipes (`order.json`). No drink has a hand-made animation.
- `src/lib/pour.ts` is the animator. It plays the sequencer's step list on a canvas: a vessel slides in, tilts, the stream arcs into the glass, the surface ripples, ice drops with a splash and bob, floats slide off a spoon, fizz foams, stir swirls and blends colour, muddle, shake, blend, whisk, scoop, dust, garnish, steam. Most of the frame is a pure function of time, so replay, pause and scrubbing are exact. A camera (`cameraAt`) frames each step, so short and tall vessels fill the same 360x212 stage; place anything new relative to the rim or the visible top edge, never at a fixed height. Respects `prefers-reduced-motion`.
- `src/components/PourGlass.tsx` wraps the player with a caption, play/pause, speed and a scrubber with step ticks. The live pantry glass uses the same player at 2.4x.
- `src/components/Stage.tsx` is the live glass and the Pour Guide (ml or cups and spoons, generated pour order, recipe method, flavor radar, swaps, PNG share card). Deep link to a drink with `#drink=<id>`.
- `src/components/Section.tsx` is the foldable heading used for every ingredient group (`Pantry.tsx`) and filter (`Filters.tsx`). A closed section shows what is picked inside it.
- `src/components/Sheet.tsx` holds the pantry and filters: a sticky sidebar from 900 px up, and a panel that slides up from the bottom on phones, opened from the quick filter bar.

### Finding a drink

- `src/lib/match.ts` sorts drinks into **Make now**, **One item away** and **Uses all my picks**. Swaps count, unless they break the chosen diet. `src/lib/needs.ts` lists ingredients that recipes mention but the pantry has no chip for (rhubarb, lychee...), so those drinks are never shown as ready.
- `src/lib/facts.ts` works out taste (sweet, sour, bitter, spicy, fizzy), sugar-free and kid-friendly for each drink at load, and corrects a few diet flags from the recipe text.
- `src/lib/scenes.ts` holds the weather moods and the outside-temperature fit.
- `src/lib/desi.ts` holds the regions and the pantry swaps (jaggery for sugar, tulsi for mint). `src/lib/hindi.ts` holds every Hindi label; ingredient search also understands "pudina" or "haldi". Recipe steps are English only.

### Training and sharing

- Step by step mode (`PourGlass.tsx`) plays one step at a time with replay. `src/lib/timers.ts` reads waiting times from the step text for the countdown.
- `SpecCards.tsx` shows the spec card of one drink, or of every saved drink, and saves each as a picture. `share.ts` draws the Post, Story, Full recipe and spec card pictures. `handoff.ts` spots browsers built into apps like Instagram, which cannot save pictures, and builds the "Open in Chrome" link that reopens the same card.
- Favourites, pantry, shopping list and language stay in the browser (`localStorage`); there are no accounts.

## Updating the drinks

The data is compiled by scripts in the data workspace (`zero-proof-lab`):

```bash
node src/import/convert.js && node src/build-data.js && node src/tag-imported.js \
  && node src/build-data.js && node src/train.js && node src/train-order.js
```

Copy the output (data, models, and the ESM engine/sequencer) here with:

```bash
npm run data -- /path/to/zero-proof-lab
```
