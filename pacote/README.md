# cor-cinema

Color science for film tools, with no dependencies: sRGB ↔ CIELAB, color transfer from a reference image, and 3D LUTs in the `.cube` format used by DaVinci Resolve, Premiere and OpenColorIO.

It is the engine behind the [LUT generator](https://anac-borba.github.io/Gerador-de-LUT/), extracted so other tools can use it. Works in Node and in the browser.

```bash
npm install cor-cinema
```

```js
import { imageStats, createTransfer, generateLut, toCube, parseCube, applyLut } from 'cor-cinema';

// Copy the look of a reference frame onto your footage, as a 33×33×33 LUT.
const look = createTransfer(imageStats(referenceImageData), imageStats(myImageData));
const cube = toCube(generateLut(look, 33), 'My look');   // save as .cube

// Read any .cube file and apply it to a color.
const lut = parseCube(fs.readFileSync('teal-orange.cube', 'utf8'));
const [r, g, b] = applyLut(lut, 0.5, 0.4, 0.3);            // trilinear interpolation
```

| Function | What it does |
| --- | --- |
| `rgbToLab(r, g, b)` / `labToRgb(L, a, b)` | sRGB (0..1) ↔ CIELAB with a D65 white point |
| `imageStats(image, maxSamples?)` | Tone curve and color per luminance range of an `ImageData`-like object |
| `createTransfer(reference, target, { contraste })` | A color function that moves the target's look towards the reference |
| `generateLut(fn, size?, intensity?)` | Samples a color function into a 3D LUT |
| `toCube(lut, title?)` / `parseCube(text)` | Writes and reads `.cube` files |
| `applyLut(lut, r, g, b)` | Applies a LUT to one color |

The original Portuguese names (`rgbParaLab`, `gerarLUT`, `lerCube`…) are exported too. Type definitions are included.

MIT · Ana Clara Alcântara
