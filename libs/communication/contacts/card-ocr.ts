/**
 * Reads the text on a visiting card photo with Tesseract, in the browser. Free: nothing is sent to a server, so a scan costs the
 * customer nothing. The engine, its worker and the language data are served from this app (/ocr), never from a public CDN, and are
 * fetched only when someone first scans a card; the library itself is imported on demand so it is not in the app's first load.
 */

import { grayToRgba, stretchContrast, targetScale, toGray } from './card-image';

export type CardLanguage = 'eng' | 'hin' | 'mar' | 'guj';

export const CARD_LANGUAGES: readonly { code: CardLanguage; label: string }[] = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'हिन्दी (Hindi)' },
  { code: 'mar', label: 'मराठी (Marathi)' },
  { code: 'guj', label: 'ગુજરાતી (Gujarati)' },
];

/** The languages to load for a card: English is always read as well, because phone numbers and emails are in it. */
export function ocrLanguages(language: CardLanguage): string {
  return language === 'eng' ? 'eng' : `${language}+eng`;
}

/** What a read of the card returns. */
export interface CardRead {
  /** Every line the engine read, in order. */
  text: string;
  /** Only the lines it was sure of: what names, job titles and companies are taken from. */
  reliable: string;
  /** A second read in sparse-text mode, which often gets an email or web address right where the line read slipped. */
  sparse: string;
  /** How sure the engine is of the whole read, 0 to 100. */
  confidence: number;
}

/** A line the engine is less sure of than this is shown for the person to check, but not used to fill a field. */
export const RELIABLE_LINE = 60;

/** Larger, grey and full-contrast: a phone photo made ready to read. */
async function prepare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = targetScale(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return file;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const gray = stretchContrast(toGray(pixels.data));
    ctx.putImageData(new ImageData(grayToRgba(gray), canvas.width, canvas.height), 0, 0);
    return await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b ?? file), 'image/png'),
    );
  } finally {
    bitmap.close();
  }
}

/** Reads the card twice, as lines and as sparse text, and returns both with how sure the engine is. `onProgress` gets 0 to 1. */
export async function recognizeCard(
  file: File,
  language: CardLanguage = 'eng',
  onProgress?: (fraction: number) => void,
): Promise<CardRead> {
  const { createWorker, PSM } = await import('tesseract.js');
  let phase = 0;
  const worker = await createWorker(ocrLanguages(language), 1, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr/core',
    langPath: '/ocr/lang',
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.((phase + m.progress) / 2);
    },
  });
  try {
    const image = await prepare(file);
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: '1' });
    const { data } = await worker.recognize(image, {}, { text: true, blocks: true });

    const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    const text = data.text ?? '';
    const reliable = lines
      .filter((l) => l.confidence >= RELIABLE_LINE)
      .map((l) => l.text.trim())
      .join('\n');

    // How much of the card the engine was sure of, by text: one clear line of a blurred photo must not pass for a good read.
    const chars = (l: { text: string }) => l.text.replace(/\s/g, '').length;
    const total = lines.reduce((n, l) => n + chars(l), 0);
    const sure = lines
      .filter((l) => l.confidence >= RELIABLE_LINE)
      .reduce((n, l) => n + chars(l), 0);
    const confidence = total > 0 ? Math.round((100 * sure) / total) : (data.confidence ?? 0);

    phase = 1;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const second = await worker.recognize(image);
    let sparse = second.data.text ?? '';

    // Nothing came out of the cleaned-up picture (the clean-up can wash out a soft webcam frame): read the photo as it is.
    let main = text;
    if (!main.trim() && !sparse.trim()) {
      await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
      const raw = await worker.recognize(file);
      main = raw.data.text ?? '';
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      sparse = (await worker.recognize(file)).data.text ?? '';
    }
    // The line read found nothing but the sparse read did: use it as the text.
    if (!main.trim() && sparse.trim()) main = sparse;

    return {
      text: main,
      reliable: lines.length && text.trim() ? reliable : main,
      sparse,
      confidence,
    };
  } finally {
    await worker.terminate();
  }
}
