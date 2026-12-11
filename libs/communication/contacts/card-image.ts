/**
 * Image clean-up for reading a visiting card photo: made large enough for the text to be read, greyed and stretched to full contrast.
 * It stops there on purpose. Turning the photo into pure black and white by hand was tried and read worse than the grey picture on
 * shadowed, tilted and light-on-dark cards, because the engine does its own thresholding better. Pure functions on pixel arrays.
 */

/** Greyscale values 0 to 255, one per pixel. */
export function toGray(rgba: Uint8ClampedArray | Uint8Array): Uint8Array {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    out[p] = (rgba[i] * 299 + rgba[i + 1] * 587 + rgba[i + 2] * 114) / 1000;
  }
  return out;
}

/** Stretches the grey levels so the darkest 1 percent becomes black and the lightest 1 percent white. */
export function stretchContrast(gray: Uint8Array): Uint8Array {
  const hist = new Uint32Array(256);
  for (const v of gray) hist[v]++;
  const cut = gray.length * 0.01;
  let lo = 0;
  let acc = 0;
  while (lo < 255 && acc + hist[lo] < cut) acc += hist[lo++];
  let hi = 255;
  acc = 0;
  while (hi > 0 && acc + hist[hi] < cut) acc += hist[hi--];
  if (hi - lo < 16) return gray;
  const out = new Uint8Array(gray.length);
  const scale = 255 / (hi - lo);
  for (let i = 0; i < gray.length; i++) {
    out[i] = Math.max(0, Math.min(255, (gray[i] - lo) * scale));
  }
  return out;
}

/** The long side to scale to: text needs about 1,800 pixels across a card to be read well; a very large photo is brought down. */
export function targetScale(width: number, height: number): number {
  const longSide = Math.max(width, height);
  if (longSide < 1800) return 1800 / longSide;
  if (longSide > 2600) return 2600 / longSide;
  return 1;
}

/** Grey values back into an RGBA pixel array, for drawing on a canvas. */
export function grayToRgba(gray: Uint8Array): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(new ArrayBuffer(gray.length * 4));
  for (let i = 0, p = 0; p < gray.length; p++, i += 4) {
    out[i] = out[i + 1] = out[i + 2] = gray[p];
    out[i + 3] = 255;
  }
  return out;
}
