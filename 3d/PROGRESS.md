# Progress

Read this first when a new session continues the work.

## What this is

The 3D version of shikuku.co.ke. It is built from `3d/` into the root of the repository, which GitHub Pages serves. The 2D page is `light/index.html`: it is the source of every word, and the fallback when 3D cannot run.

## Steps

1. Sharp and smooth on phones: done. Not measured on a real phone yet.
2. Digital clock: done.
3. Digital desk: done.
4. Movement: done.
5. The rest of the journey: done.
6. Prepare the live site: done. `npm run site` builds and copies to the root.
7. Test and push: tested from the root at 375x740, 768x1024 and 1280x760.

Still to check: frame rate and touch on a real mid-range Android phone, Safari and Firefox.

## How it works

- `src/world.ts`: the order of the sets (`ROUTE`) and their length in seconds. It loads the next set early and frees the others.
- `src/scenes/`: one file per set: `room`, `shore`, `sea`, `aisle`, `hall`. The room is used twice, first and last.
- `src/trip.ts`: the timeline. One second is 150 px of page scroll. States: start, playing, held, paused, end.
- `src/ui.ts`: real HTML controls laid over the 3D ones.
- `src/story.ts`: every word. `npm run check` fails if one is not in the 2D page.
- `src/shared/shapes.ts` `bake()`: joins still parts into a few meshes. Mark moving parts with `live()`.
- Words use materials that light does not touch, so they stay crisp.
- `src/shared/device.ts`: `PHONE` picks lighter materials. Add `?phone` to the address in development to see them on a computer.
- In development, `dev.go(seconds)` jumps to a moment and `dev.check(from, to)` checks the camera path of the current set.

## Decisions

- The phone number was left blank, so there is no phone number on the site.
- Phones never draw fewer than 1.5 real pixels per CSS pixel. Shadows go first.
- Nothing starts by itself when reduced motion is on.
