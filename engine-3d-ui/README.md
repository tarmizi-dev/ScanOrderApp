# Engine 3D UI

A simple 3D landing page that shows an inline-4 engine built only with **HTML, CSS 3D transforms and plain JavaScript**. No libraries, no build step.

## Run
Open `index.html` in a browser, or serve the folder:

```bash
npx serve .        # or: python3 -m http.server
```

## Features
- **Rotate the view**: drag with mouse or finger, use the arrow keys (Shift for bigger steps), or the Pitch / Yaw sliders
- **Preset views**: Iso, Front, Side, Top (animated)
- **Zoom**: mouse wheel, pinch, or the + / − buttons
- **Exploded view**: separates the components
- **Component inspector**: click a part (on the model or in the list) to highlight it and read what it does
- Auto-rotate (turns off when you interact, and respects `prefers-reduced-motion`)

## Files
| File | Purpose |
|------|---------|
| `index.html` | Page layout and controls |
| `style.css`  | Theme, layout and the 3D face styling |
| `script.js`  | Builds the engine from CSS boxes/cylinders and handles interaction |

## Adding a part
In `script.js`, add an entry to `COMPONENTS`, then build it with:

```js
box('id', [width, height, depth], [x, y, z], [explodeX, explodeY, explodeZ]);
cylinder('id', radius, length, 'x' | 'y' | 'z', [x, y, z], [explodeX, explodeY, explodeZ]);
```
