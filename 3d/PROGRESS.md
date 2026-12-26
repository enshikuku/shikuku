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
8. One full thought per stop, the visitor drives, scroll hint, sounds: done.
9. No island, a printer with jokes, real keyboard sounds, and stops that play again on every visit: done.

Still to check: frame rate and touch on a real mid-range Android phone, Safari and Firefox. Nobody has listened to the sounds yet; only their loudness was measured.

## How it works

- `src/world.ts`: the order of the sets (`ROUTE`) and their length in seconds. It loads the next set early and frees the others.
- `src/scenes/`: one file per set: `room`, `shore`, `sea`, `aisle`, `hall`. The room is used twice, first and last.
- `src/trip.ts`: the timeline. One second is 150 px of page scroll. States: start, moving, held, end. Nothing moves by itself: Search goes to the router and waits, then the visitor scrolls. When the scrolling ends close to a stop, it settles on it. Space, Page Down and Page Up go from stop to stop.
- The stops are in `ROUTE`: the words are well framed between `from` and `to`, and `at` is the best moment.
- `src/ui.ts`: real HTML controls laid over the 3D ones, the scroll hint (`#hint`) and the speaker button.
- `src/shared/stage.ts`: one per stop. It goes live when the signal has reached it, it is well inside the picture and the visitor is not rushing. It resets when it has fully left the screen, in either direction, so words, movement and sounds play again on every visit.
- `src/shared/lcd.ts`: a display that types. Each letter calls `cue('key')` at the same moment. `only` picks the part of a line that is typed; the rest is already there.
- `src/sound.ts`: every sound. The keys are short recordings in `src/keys/` (12 letters, 2 for space; only the press, cut and matched in loudness). The rest is made with Web Audio. It loads after the first screen. Scenes call `cue()` from `src/shared/cue.ts`, which returns true only if the sound was heard; `once()` keeps trying until then. Background sounds are set in `hear()` in `src/ui.ts`.
- In development, `dev.journal` lists every typed letter and every sound with its time.
- `src/objects/printer.ts` `makeDeck()`: deals the jokes. `light/index.html` has the same rules in its own script.
- The shore has no stop and no words.
- A scene's `quiet()` says that its words have finished appearing. The hint waits for it.
- `src/story.ts`: every word. `npm run check` fails if one is not in the 2D page.
- `src/shared/shapes.ts` `bake()`: joins still parts into a few meshes. Mark moving parts with `live()`.
- Words use materials that light does not touch, so they stay crisp.
- `src/shared/device.ts`: `PHONE` picks lighter materials. Add `?phone` to the address in development to see them on a computer.
- In development, `dev.go(seconds)` jumps to a moment and `dev.check(from, to)` checks the camera path of the current set.

## Decisions

- The phone number was left blank, so there is no phone number on the site.
- Phones never draw fewer than 1.5 real pixels per CSS pixel. Shadows go first.
- Every sentence starts and ends on one device.
- Nothing starts by itself, on any device. With reduced motion the picture cuts from stop to stop.
