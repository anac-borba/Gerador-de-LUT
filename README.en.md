# Color Grading with LUTs

[![Testes](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/testes.yml/badge.svg)](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/testes.yml) [![Python](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/python.yml/badge.svg)](https://github.com/anac-borba/Gerador-de-LUT/actions/workflows/python.yml) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/anac-borba/Gerador-de-LUT/badge)](https://scorecard.dev/viewer/?uri=github.com/anac-borba/Gerador-de-LUT) [![npm](https://img.shields.io/npm/v/cor-cinema?label=npm)](https://www.npmjs.com/package/cor-cinema) [![PyPI](https://img.shields.io/pypi/v/cor-cinema?label=PyPI)](https://pypi.org/project/cor-cinema/) [![OpenSSF Best Practices](https://www.bestpractices.dev/projects/18651/badge)](https://www.bestpractices.dev/projects/18651)

*Leia em português: [README.md](README.md)*

**Status:** stable and complete. From here on, fixes only.

A color grading tool that copies the look of a reference image and generates a **3D LUT in .cube format**, ready for DaVinci Resolve, Premiere, After Effects, Nuke or OBS. The preview runs in WebGL2 on images and videos, right in the browser.

**[Open the tool](https://anac-borba.github.io/Gerador-de-LUT/)** (interface in Portuguese)

![Color Grading with LUTs screen](docs/tela.png)


Part of **[The Lumière project](https://anac-borba.github.io/en/projeto-lumiere/)**: the four tools share a `.lumiere` project file and the [cor-cinema](https://github.com/anac-borba/Gerador-de-LUT/tree/main/pacote) color library. Portuguese and English interface, light and dark mode, works offline. Written in TypeScript.

## Docs, Python and command line

- **[cor-cinema documentation](https://anac-borba.github.io/Gerador-de-LUT/docs/)**: guides, studio formats, how the numbers are checked and the API reference for TypeScript and Python.
- **Python package** in [`python/`](python/), with the `lumiere` command to generate LUTs, convert images, measure exposure and export a video's cuts to `.otio` and `.edl`.
- [Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Governance](GOVERNANCE.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

## Versioning

The project follows [semantic versioning](https://semver.org/). The Cor Cinema public API only changes incompatibly in a new major version, and the TypeScript and Python versions always share the same number. Changes are listed in the [CHANGELOG](CHANGELOG.md).

## DaVinci Resolve

The **DaVinci .dctl** button exports a DCTL with the camera conversion written as code, in floating point, with the look embedded in the same file. Unlike a LUT, the conversion loses no precision between grid points. To use it, open *Project Settings → Color Management → Open LUT Folder* in Resolve, copy the file there and restart Resolve; it shows up in each node's LUT menu. DCTL only works in DaVinci Resolve Studio; in the free version, use the `.cube`. In the tests, every DCTL is compiled as C and checked against Cor Cinema for every camera and display combination.

## New on the site

- **Color of the whole film.** The project's shots side by side with the look applied, flagging the one that stands out.
- **Screen replacement**, in Compositing: four tracked corners and the image in perspective on a TV, sign or window.

## New in 2.5

- DCTL export for DaVinci Resolve Studio, with the camera conversion in floating point and the look in the same file.
- ACES 2.0 output transforms in OpenColorIO configs, with a selector for the view used between scene and display.
- HDR displays (PQ, 1000-nit HLG and Display P3 HDR) and the ADX10/ADX16 encodings of film scanners, also through OpenColorIO configs.
- Canon Log 3, Apple Log and Apple Log 2 as camera spaces, in TypeScript and Python.
- OpenEXR images with PIZ compression.
- `.cube` LUTs named by an OpenColorIO config: pick the config's folder and they are applied.
- Fix: the domain of a `.cube` (`DOMAIN_MIN` and `DOMAIN_MAX`) applies to the input, as in OpenColorIO.

## New in 2.4

- OpenColorIO configs: open an `.ocio` file and use its color spaces as input and output. If it names `.cube` LUTs, open the whole folder.
- OpenEXR images as footage, encoded to ACEScct for the preview.
- CDL also as `.ccc`.
- In the library: OpenTimelineIO, EDL, EXR reading and an OpenColorIO config interpreter, all checked against the official libraries.

## New in 2.3

- Scopes (waveform, RGB parade and vectorscope), curve, three color wheels and skin protection. `src/graficos.ts` and `src/ajustefino.ts`
- Color blindness check using the Machado, Oliveira and Fernandes (2009) model, pointing out colors that become confusable
- Several LUTs compared on the same image, and shots matched to a guide shot with one LUT each
- DaVinci Resolve script at [`resolve/Lumiere.lua`](resolve/Lumiere.lua), with instructions at the top of the file. The tests run it against a simulated timeline; it has not been tested inside Resolve yet
- Mask that follows the camera, to change color, blur or erase a small object, and stabilization for shaky footage
- Compositing (`composicao.html`): point tracking frame by frame with normalized cross-correlation, green screen replacement with edge and despill controls, a background that follows the track, and export of the video as .webm and the track as .csv.
- Color film emulation: five profiles inspired by kinds of film (500T and 50D negative, a soft cool stock, reversal and cinema print), with reddish halation, grain and gate weave.
- False color and Ansel Adams zones in the preview, to see how the image is exposed.

## New in 2.2

- Black and white lab. The lens filter (yellow, orange, red, green or blue) changes how each color turns grey, as with panchromatic film. There are four starting points: classic, hard, soft and a dream look with blown-out whites.
- Exposure, contrast, highlight glow and grain. Tone goes into the .cube and .3dl. Glow and grain depend on neighbouring pixels, so they only appear in the preview and the .png.

## New in 2.0

- **Camera log and ACES.** Input in ARRI LogC3 and LogC4, Sony S-Log3, Panasonic V-Log, RED Log3G10, Canon Log 3, Apple Log and Apple Log 2, ACEScct, ACEScc and ACEScg; output to Rec.709, sRGB, Display P3 and Rec.2020. The transforms match **OpenColorIO** within 0.1%, checked on every change in CI.
- **More formats.** Exports `.cube`, `.3dl` and **ASC CDL** (`.cc`); opens `.cube` and `.3dl` LUTs and CDLs.
- **Lumière project.** Uses frames saved in Previs, Continuity and the Analyzer as references, and saves the look (with its CDL) to the project.
- **Visual regression.** CI compares the graded image of both examples with a stored reference.

## What it does

- **Look transfer.** You pick a reference image (a film frame, for example) and the footage to grade. The tool copies the contrast curve and the color of the shadows, midtones and highlights.
- **Real-time preview.** The LUT becomes a 3D texture applied in a shader, using the hardware's own trilinear interpolation, on video too.
- **Controls.** Intensity, how much of the contrast to copy, and LUT size (17³, 33³ or 65³).
- **Export.** Download the LUT as .cube or the graded image as PNG. You can also open an existing .cube LUT and apply it.

## How it works

```mermaid
flowchart LR
  ref["Reference"] & mat["Your footage"] --> lab["sRGB to Lab"] --> l["Contrast<br/>L histogram"] --> cor["Color by range<br/>shadows, mids, highlights"] --> lut["N×N×N grid"] --> cube[".cube for Resolve<br/>and Premiere"]
  lut --> gl["Real-time preview<br/>3D texture in WebGL2"]
```

The math is in [`pacote/src`](pacote/src), with no libraries:

1. **Lab space.** The colors of both images are converted from sRGB to Lab, which separates lightness (L) from color (a, b).
2. **Contrast.** Lightness is transferred by histogram matching: a pixel at the 30th percentile of the footage moves to the value at the 30th percentile of the reference.
3. **Color by range.** For shadows, midtones and highlights (with Gaussian weights), the app measures the average color of each image and shifts the footage toward the reference. This is what reproduces a look such as *teal and orange*: blue-green shadows and warm highlights.
4. **LUT.** The color function is evaluated at every point of an N×N×N grid and written in .cube format (red varying fastest), with the intensity blending the result with the identity.

## Run locally

```bash
npm ci
npm run build && python3 -m http.server 8000 -d site   # opens at http://localhost:8000
npm test                                                # unit tests, type check and an end-to-end test in Chrome
```

## npm library

The color engine lives in [`pacote/`](pacote) as **cor-cinema** 2.0: camera log curves, ACES, `.cube` and `.3dl` LUTs, ASC CDL, ΔE2000, shot detection and palettes, validated against OpenColorIO. All four tools of the Lumière project use the same library.

## License

MIT
