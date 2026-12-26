# shikuku.co.ke

My personal website. A question travels from a search box, through a router, a printer and the sea, and comes back with the answer. It is hosted on GitHub Pages from the root of the `main` branch.

There are two versions with the same words:

- The 3D version is the main page. Its source is in `3d/` (Three.js, TypeScript, Vite).
- The light 2D version is one file, `light/index.html`. It opens by itself when a browser cannot show 3D.

`index.html` and `assets/` in the root are built from `3d/`. Do not edit them by hand.

## Change the 3D version

You need Node.js. In the `3d` folder:

```
npm install
npm run dev
```

To put your changes on the live site:

```
npm run site
```

This checks the code, builds it and copies the result to the root. It deletes only files from the last build, listed in `3d/built-files.json`. Then commit and push `main`.

`3d/PROGRESS.md` explains how the 3D version works.

## Change the words, email or phone

The two versions must say the same things, so change both:

- `light/index.html`: find `change your contacts here` near the top of the script. Leave `PHONE` empty (`""`) to hide the phone note.
- `3d/src/story.ts`: every word and link of the 3D version. The build stops if a word there is not in the 2D page. The 3D version shows no phone number.

In the printer's jokes, `{n}` becomes the number of pages printed.

`.nojekyll` tells GitHub Pages to serve the files as they are. `CNAME` holds the domain.

## Credits

The keyboard sounds come from Keyboard Soundpack #1 by unicaegames (CC0), from opengameart.org.
