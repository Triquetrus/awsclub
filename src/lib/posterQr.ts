import QRCode from 'qrcode';

export const POSTER_URL = 'https://awsclub-rit.vercel.app/';
export const DISPLAY_HOST = 'awsclub-rit.vercel.app';
export const DEMO_DURATION_SEC = 12.0;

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
    caption: 'The camera reads the link. Tapping it opens your browser.',
    stillDescription:
      'Your phone frames the campus poster artwork, locks onto the QR code, shows awsclub-rit.vercel.app, and opens the browser when tapped.',
  },
  {
    index: 1,
    id: 'request',
    label: 'Request',
    timeRange: '3–7s',
    jumpTime: 5.2,
    caption: 'Your browser asks the host for the homepage.',
    stillDescription:
      'Your browser sends an HTTPS request to the cloud host on Vercel, which lights up and readies the homepage files.',
  },
  {
    index: 2,
    id: 'render',
    label: 'Response',
    timeRange: '7–12s',
    jumpTime: 10.6,
    caption: 'The host sends back the page files. Your browser uses them to display this site.',
    stillDescription:
      'A distinct return pulse brings the page files back to the phone, and your browser renders the RIT AWS Student Builder Group homepage.',
  },
];

export function getChapterIndexForTime(t: number): number {
  if (t < 3.05) return 0;
  if (t < 7.0) return 1;
  return 2;
}

export interface PosterQrMatrix {
  size: number;
  quietZone: number;
  totalModules: number;
  isDark: (row: number, col: number) => boolean;
  svgPathData: string;
}

let cachedMatrix: PosterQrMatrix | null = null;

/**
 * Generates the real QR matrix encoding https://awsclub-rit.vercel.app/
 * with a crisp 4-module white quiet zone preserved around it.
 */
export function getPosterQrMatrix(): PosterQrMatrix {
  if (cachedMatrix) return cachedMatrix;

  const qr = QRCode.create(POSTER_URL, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const quietZone = 4;
  const totalModules = size + quietZone * 2;

  const pathParts: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) {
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
    isDark: (row: number, col: number) => Boolean(qr.modules.get(row, col)),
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
