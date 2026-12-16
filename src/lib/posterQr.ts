export const POSTER_URL = 'https://awsclub-rit.vercel.app/';
export const DISPLAY_HOST = 'awsclub-rit.vercel.app';
export const DEMO_DURATION_SEC = 14.0;

export interface DemoChapter {
  index: number;
  id: 'scan' | 'request' | 'render';
  label: string;
  timeRange: string;
  jumpTime: number;
  caption: string;
  stillDescription: string;
}

export const DEMO_CHAPTERS: DemoChapter[] = [
  {
    index: 0,
    id: 'scan',
    label: 'Scan',
    timeRange: '0–3s',
    jumpTime: 1.9,
    caption: 'The QR gives your phone the address. Opening it starts the request.',
    stillDescription:
      'Your phone frames the RIT recruitment poster in its camera view, locks onto the QR code, shows awsclub-rit.vercel.app, and opens the link when tapped.',
  },
  {
    index: 1,
    id: 'request',
    label: 'Request',
    timeRange: '3–8s',
    jumpTime: 6.6,
    caption: 'Your browser asks the web host for the homepage over HTTPS.',
    stillDescription:
      'Your browser sends an HTTPS request to the web host on Vercel, which lights its status indicator once and prepares the homepage files.',
  },
  {
    index: 2,
    id: 'render',
    label: 'Response',
    timeRange: '8–14s',
    jumpTime: 12.6,
    caption: 'The host sends back the page files. Your browser uses them to display this site.',
    stillDescription:
      'A cool-white response travels back to your phone, and your browser renders the AWS Student Builder Group at RIT homepage in sequence.',
  },
];

export function getChapterIndexForTime(t: number): number {
  if (t < 3.0) return 0;
  if (t < 8.0) return 1;
  return 2;
}

export interface PosterQrMatrix {
  size: number;
  quietZone: number;
  totalModules: number;
  isDark: (row: number, col: number) => boolean;
  svgPathData: string;
}

/**
 * Precomputed exact 29x29 QR matrix (Version 3, Error Correction Level M, Mask 6)
 * encoding https://awsclub-rit.vercel.app/ — keeps the printed QR bit-for-bit identical
 * while avoiding shipping the runtime QR encoder in the initial homepage bundle.
 */
const POSTER_QR_ROWS: readonly string[] = [
  '11111110101111110100001111111',
  '10000010100101110111001000001',
  '10111010110101100011101011101',
  '10111010011000110100101011101',
  '10111010100111010111001011101',
  '10000010010011100010001000001',
  '11111110101010101010101111111',
  '00000000010100100000000000000',
  '10011111100011111101110010111',
  '01100001001010100011000110110',
  '00100010110100100100101000100',
  '00111100100010110101101111001',
  '01000010010001100000101100001',
  '11111000111100000110111111111',
  '01101011110110110001001100101',
  '01011100100101101010011010101',
  '00001110011010010010000001000',
  '10110000110010000011100010110',
  '11110111111011101001011001001',
  '11111000111101011011101111100',
  '11111010001001001100111111110',
  '00000000110111001010100011000',
  '11111110100001011111101011000',
  '10000010110001010101100010010',
  '10111010110001001001111111000',
  '10111010110111110001000100010',
  '10111010011000011011010110111',
  '10000010001110001011010111101',
  '11111110110101111001100110000',
];

let cachedMatrix: PosterQrMatrix | null = null;

/**
 * Returns the exact QR matrix encoding https://awsclub-rit.vercel.app/
 * with a crisp 4-module white quiet zone preserved around it.
 */
export function getPosterQrMatrix(): PosterQrMatrix {
  if (cachedMatrix) return cachedMatrix;

  const size = POSTER_QR_ROWS.length;
  const quietZone = 4;
  const totalModules = size + quietZone * 2;

  const pathParts: string[] = [];
  for (let r = 0; r < size; r++) {
    const row = POSTER_QR_ROWS[r];
    for (let c = 0; c < size; c++) {
      if (row.charCodeAt(c) === 49) {
        const x = c + quietZone;
        const y = r + quietZone;
        pathParts.push(`M${x} ${y}h1v1h-1z`);
      }
    }
  }

  cachedMatrix = {
    size,
    quietZone,
    totalModules,
    isDark: (row: number, col: number) => POSTER_QR_ROWS[row]?.charCodeAt(col) === 49,
    svgPathData: pathParts.join(''),
  };

  return cachedMatrix;
}

/**
 * Draws the real QR code onto a 2D canvas with crisp pixel-aligned modules
 * and a preserved white quiet-zone margin.
 */
export function drawPosterQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  boxSize: number,
  darkColor = '#161D26',
  lightColor = '#FFFFFF',
): void {
  const { size, quietZone, totalModules, isDark } = getPosterQrMatrix();

  ctx.fillStyle = lightColor;
  ctx.fillRect(x, y, boxSize, boxSize);

  const modSize = boxSize / totalModules;
  ctx.fillStyle = darkColor;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isDark(r, c)) {
        const px = Math.floor(x + (c + quietZone) * modSize);
        const py = Math.floor(y + (r + quietZone) * modSize);
        const pw = Math.ceil(x + (c + quietZone + 1) * modSize) - px;
        const ph = Math.ceil(y + (r + quietZone + 1) * modSize) - py;
        ctx.fillRect(px, py, pw, ph);
      }
    }
  }
}
