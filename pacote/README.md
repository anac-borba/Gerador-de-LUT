# Cor Cinema

[![npm](https://img.shields.io/npm/v/cor-cinema)](https://www.npmjs.com/package/cor-cinema)

Color science for film tools, with TypeScript types and a single small dependency (`yaml`, for OpenColorIO configs): camera log curves and gamuts, ACES, 3D LUTs (`.cube`, `.3dl`, trilinear and tetrahedral), ASC CDL, CIEDE2000, shot detection and palettes, plus the `.lumiere` project format.


It is the engine behind the four tools of [the Lumière project](https://anac-borba.github.io/en/projeto-lumiere/). Works in Node and in the browser.

```bash
npm install cor-cinema
```

```ts
import { criarConversao, generateLut, toCube, fitCdl, toCc, deltaE2000, rgbToLab } from 'cor-cinema';

// A technical LUT from ARRI LogC4 to Rec.709, ready for DaVinci Resolve.
const logc4ParaRec709 = criarConversao('arri-logc4-awg4', 'rec709-g24');
const cube = toCube(generateLut((r, g, b) => logc4ParaRec709([r, g, b]), 33), 'LogC4 to Rec.709');

// Approximate any look with an ASC CDL and export it as .cc.
const { cdl } = fitCdl((r, g, b) => [r * 1.05, g, b * 0.92]);
const cc = toCc(cdl, 'shot-12');

// Perceptual color difference.
const dE = deltaE2000(rgbToLab(0.5, 0.4, 0.3), rgbToLab(0.52, 0.4, 0.3));
```

Also available for Python (`pip install cor-cinema`, same API and numbers) with a `lumiere` command line. Full documentation: https://anac-borba.github.io/Gerador-de-LUT/docs/

## Studio formats

- **OpenTimelineIO** timelines and **CMX 3600 EDL** (`toOtio`, `fromOtio`, `toEdl`), read back by the official `opentimelineio` library in the tests.
- **DaVinci Resolve DCTL** (`toDctl`): any camera-to-display conversion as floating-point DCTL code, optionally with a look LUT embedded. Each generated DCTL is compiled as C in the tests and checked against `criarConversao`.
- **OpenColorIO configs** (`parseOcioConfig`, `createProcessor`): 98% of the conversions in the ACES studio config (including PQ, HLG and ADX), max difference 0.16%, plus all 24 ACES 2.0 output transforms (`createProcessor(config, src, dst, {}, view)`), max difference 0.001%. `.cube`, `.spi1d` and `.spi3d` LUTs named by `FileTransform` (1D, 3D and Resolve shaper + 3D) are applied in both directions, including the exact inverse of a 3D LUT, when you pass the files: `parseOcioConfig(text, { 'luts/look.cube': cube })`. Unsupported transforms throw `NaoSuportado` instead of returning a wrong value.
- **OpenEXR** scanline reading (`readExr`, NONE/RLE/ZIPS/ZIP/PIZ/DWAA/DWAB, half/float), identical to files written by the OpenEXR library. In the lossy DWA channels, at most 0.4% of the values differ by one or two half-float steps.
- **ASC CDL** `.cc`, `.ccc` and `.cdl`, applied by OpenColorIO's `FileTransform` in the tests.

## Versioning

Semantic versioning. The public API only breaks in a new major version; the TypeScript and Python packages always share the same version number.

## Validated against OpenColorIO

Every transform is compared with OpenColorIO's built-in transforms (`validacao/gerar_referencia.py`), and CI regenerates the reference with the latest OpenColorIO on every change. Largest relative error per transform:

| Transform | Samples | Max error |
|---|---|---|
| ARRI LogC3 / AWG3 → ACES2065-1 | 512 | 0.020% |
| ARRI LogC4 / AWG4 → ACES2065-1 | 512 | 0.068% |
| Sony S-Log3 / S-Gamut3 → ACES2065-1 | 512 | 0.005% |
| Sony S-Log3 / S-Gamut3.Cine → ACES2065-1 | 512 | 0.006% |
| Panasonic V-Log / V-Gamut → ACES2065-1 | 512 | 0.004% |
| RED Log3G10 / RWG → ACES2065-1 | 512 | 0.033% |
| Canon Log 3 / Cinema Gamut → ACES2065-1 | 512 | 0.001% |
| Apple Log / Rec.2020 → ACES2065-1 | 512 | 0.001% |
| Apple Log 2 / Apple Wide Gamut → ACES2065-1 | 512 | 0.003% |
| ACEScct → ACES2065-1 | 512 | 0.002% |
| ACEScc → ACES2065-1 | 512 | 0.001% |
| ACEScg → ACES2065-1 | 343 | 0.000% |
| ACES2065-1 → Rec.709 (gama 2.4) | 343 | 0.004% |
| ACES2065-1 → sRGB | 343 | 0.025% |
| ACES2065-1 → Display P3 | 343 | 0.025% |
| ACES2065-1 → Rec.2020 (gama 2.4) | 343 | 0.001% |

Camera gamuts use the chromatic adaptation that OpenColorIO uses for each vendor (CAT02 for ARRI, Sony and Canon, Bradford for Panasonic, RED and Apple). Display transforms are technical and clip above white by default; pass `{ altasLuzes: "suave" }` to `criarConversao` to compress highlights above 80% instead (only when converting from camera or ACES spaces).

## What's inside

| Module | Functions |
|---|---|
| Color spaces | `ESPACOS`, `CURVAS`, `GAMUTS`, `criarConversao(from, to)`, `converter(rgb, from, to)`, `matrizEntreGamuts` |
| LUTs | `generateLut`, `applyLut(lut, r, g, b, 'trilinear' \| 'tetraedrica')`, `toCube`, `parseCube`, `to3dl`, `parse3dl` |
| Look transfer | `imageStats`, `createTransfer` (histogram matching on L and color per tonal range in Lab) |
| ASC CDL | `applyCdl`, `fitCdl`, `toCc`, `toCdlXml`, `parseCdl` |
| Color difference | `deltaE2000` (checked against the Sharma, Wu and Dalal test data), `rgbToLab`, `labToRgb` |
| Video | `frameHistogram`, `detectCuts`, `palette` (k-means in Lab), `averageColor`, `rhythmStats`, `compareRhythm` |
| Audio | `analyzeAudio` (levels and silences), `silenceIn(analysis, span)` |
| Black and white | `blackAndWhite({ filtro, exposicao, contraste })`, `pesosDoFiltro`, `curvaDeContraste`, `PRESETS_PB` |
| Exposure | `falseColor`, `zone` (Ansel Adams, zone V = 18% grey), `exposureStats`, `luma` |
| Film | `filmLook(profile, strength)`, `PELICULAS` |
| VFX | `toGray`, `trackPoint` (normalized cross-correlation with sub-pixel peak), `chromaKey` (key and despill) |
| Production | `shootingOrder` (groups shots by camera and lighting setup), `kelvinToRgb` |
| Project (with films) | `createProject`, `validateProject`, `parseProject`, `serializeProject`, `addToProject`, `loadFromBrowser`, `saveToBrowser` |

Supported spaces: ARRI LogC3/AWG3, ARRI LogC4/AWG4, Sony S-Log3 (S-Gamut3 and S-Gamut3.Cine), Panasonic V-Log/V-Gamut, RED Log3G10/RWG, Canon Log 3/Cinema Gamut, Apple Log/Rec.2020, Apple Log 2/Apple Wide Gamut, ACES2065-1, ACEScg, ACEScct, ACEScc, sRGB, Rec.709 (gamma 2.4), Display P3, P3-D65 (gamma 2.6), Rec.2020 and linear Rec.709.

## Develop

```bash
npm ci
npm test            # 36 tests, including the OpenColorIO comparison
npm run build       # ESM, CommonJS, minified browser build and .d.ts
npm run referencia  # regenerate the OpenColorIO reference (needs pip install opencolorio)
```

MIT · Ana Clara Alcântara
