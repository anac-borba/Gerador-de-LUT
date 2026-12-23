/** A 3D LUT: `size`³ entries, RGB in 0..1, red varying fastest (the .cube order). */
export interface Lut {
  tamanho: number;
  dados: Float32Array;
}

/** Anything shaped like the browser's ImageData. */
export interface ImageLike {
  width: number;
  height: number;
  data: ArrayLike<number>;
}

/** Color statistics of an image, as used by createTransfer. Treat as opaque. */
export interface ImageStats {
  quantis: number[];
  desvio: { a: number; b: number };
  [key: string]: unknown;
}

export type Rgb = [number, number, number];
export type Lab = [number, number, number];
export type ColorFn = (r: number, g: number, b: number) => Rgb;

/** sRGB (0..1) to CIELAB (D65). */
export function rgbToLab(r: number, g: number, b: number): Lab;
/** CIELAB (D65) to sRGB (0..1), clipped to the gamut. */
export function labToRgb(L: number, a: number, b: number): Rgb;
/** Samples an image (up to `maxSamples` pixels) and measures its tone curve and color by luminance range. */
export function imageStats(img: ImageLike, maxSamples?: number): ImageStats;
/** Builds a color function that moves `target`'s look towards `reference`'s. */
export function createTransfer(reference: ImageStats, target: ImageStats, options?: { contraste?: number }): ColorFn;
/** Samples a color function into a LUT (default size 33, intensity 0..1, default 1). */
export function generateLut(fn: ColorFn, size?: number, intensity?: number): Lut;
/** A LUT that changes nothing. */
export function identityLut(size: number): Lut;
/** Writes a LUT as a .cube file (DaVinci Resolve, Premiere, OCIO). */
export function toCube(lut: Lut, title?: string): string;
/** Reads a 3D .cube file. Throws on 1D LUTs and malformed files. */
export function parseCube(text: string): Lut;
/** Applies a LUT to one color with trilinear interpolation. */
export function applyLut(lut: Lut, r: number, g: number, b: number): Rgb;

export {
  rgbToLab as rgbParaLab, labToRgb as labParaRgb, imageStats as estatisticas, createTransfer as criarTransferencia,
  generateLut as gerarLUT, identityLut as identidade, toCube as paraCube, parseCube as lerCube, applyLut as aplicar,
};

declare const cor: {
  rgbToLab: typeof rgbToLab; labToRgb: typeof labToRgb; imageStats: typeof imageStats; createTransfer: typeof createTransfer;
  generateLut: typeof generateLut; identityLut: typeof identityLut; toCube: typeof toCube; parseCube: typeof parseCube; applyLut: typeof applyLut;
};
export default cor;
