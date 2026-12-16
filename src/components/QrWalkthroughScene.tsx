import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DEMO_DURATION_SEC,
  DISPLAY_HOST,
  drawPosterQrOnCanvas,
  getChapterIndexForTime,
} from '../lib/posterQr';

export interface QrWalkthroughSceneProps {
  currentTime: number;
  isPlaying: boolean;
  seekVersion: number;
  onTimeChange: (nextTime: number) => void;
  onPlaybackComplete: () => void;
  onWebglUnavailable: () => void;
  onFirstFrameReady?: () => void;
}

interface BrandImages {
  awsWhite: HTMLImageElement | null;
  awsDark: HTMLImageElement | null;
  ritLogo: HTMLImageElement | null;
}

let cachedBrandPromise: Promise<BrandImages> | null = null;
let cachedBrandImages: BrandImages = {
  awsWhite: null,
  awsDark: null,
  ritLogo: null,
};

function loadSingleImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const timer = window.setTimeout(() => done(null), 1200);
    img.onload = () => {
      window.clearTimeout(timer);
      done(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    img.src = src;
  });
}

function preloadBrandImagesOnce(): Promise<BrandImages> {
  if (!cachedBrandPromise) {
    cachedBrandPromise = Promise.all([
      loadSingleImage('/assets/web/aws-white.png'),
      loadSingleImage('/assets/web/aws-dark.png'),
      loadSingleImage('/assets/web/rit-logo.png'),
    ]).then(([awsWhite, awsDark, ritLogo]) => {
      cachedBrandImages = { awsWhite, awsDark, ritLogo };
      return cachedBrandImages;
    });
  }
  return cachedBrandPromise;
}

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

function easeInOutCubic(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function paintPosterCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  awsWhiteImg: HTMLImageElement | null,
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Dark navy poster header
  ctx.fillStyle = '#161D26';
  ctx.fillRect(0, 0, w, 252);

  // AWS orange accent stripe
  ctx.fillStyle = '#FF9900';
  ctx.fillRect(0, 244, w, 8);

  if (awsWhiteImg && awsWhiteImg.complete && awsWhiteImg.naturalWidth > 0) {
    const logoH = 38;
    const logoW = (awsWhiteImg.naturalWidth / awsWhiteImg.naturalHeight) * logoH;
    ctx.drawImage(awsWhiteImg, 48, 40, logoW, logoH);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('AWS', 48, 70);
  }

  ctx.fillStyle = '#FF9900';
  ctx.font = '600 18px ui-monospace, monospace';
  ctx.fillText('RIT · STUDENT RECRUITMENT', 48, 122);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('AWS Student Builder Group', 48, 174);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Rajarambapu Institute of Technology', 48, 212);

  ctx.fillStyle = '#161D26';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.fillText('Build with AWS at RIT.', 48, 326);

  ctx.fillStyle = '#475569';
  ctx.font = '23px system-ui, -apple-system, sans-serif';
  ctx.fillText('Learn cloud by building. Beginners welcome.', 48, 368);

  // Real pixel-aligned QR code encoding https://awsclub-rit.vercel.app/
  const qrSize = 416;
  const qrX = (w - qrSize) / 2;
  const qrY = 414;

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  roundRectPath(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.stroke();

  drawPosterQrOnCanvas(ctx, qrX, qrY, qrSize, '#161D26', '#FFFFFF');

  ctx.fillStyle = '#161D26';
  ctx.font = '700 23px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(DISPLAY_HOST, w / 2, 902);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px ui-monospace, monospace';
  ctx.fillText('SCAN TO LEARN MORE', w / 2, 944);
  ctx.textAlign = 'left';
}

const PHONE_LOGICAL_W = 512;
const PHONE_LOGICAL_H = 1024;

function paintPhoneScreenCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  posterCanvas: HTMLCanvasElement,
  brand: BrandImages,
) {
  const scaleX = ctx.canvas.width / w;
  const scaleY = ctx.canvas.height / h;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, w, h);

  // ACT 1: Simulated camera viewfinder facing the real RIT poster (0.0s -> 3.00s)
  if (t < 3.0) {
    ctx.fillStyle = '#0B1119';
    ctx.fillRect(0, 0, w, h);

    const alignAlpha = easeOutCubic(THREE.MathUtils.clamp(t / 1.15, 0, 1));
    const offsetX = THREE.MathUtils.lerp(46, 0, alignAlpha);
    const offsetY = THREE.MathUtils.lerp(28, 0, alignAlpha);
    const zoom = THREE.MathUtils.lerp(0.86, 1.0, alignAlpha);

    // Camera live feed viewport
    const feedX = 16;
    const feedY = 90;
    const feedW = w - 32;
    const feedH = h - 208;

    ctx.save();
    roundRectPath(ctx, feedX, feedY, feedW, feedH, 16);
    ctx.clip();

    ctx.fillStyle = '#151E2A';
    ctx.fillRect(feedX, feedY, feedW, feedH);

    // Draw the RIT poster live inside the viewfinder
    const posterDrawW = 392 * zoom;
    const posterDrawH = (posterDrawW / posterCanvas.width) * posterCanvas.height;
    const posterDrawX = (w - posterDrawW) / 2 + offsetX;
    const posterDrawY = feedY + 18 + offsetY;
    ctx.drawImage(posterCanvas, posterDrawX, posterDrawY, posterDrawW, posterDrawH);
    ctx.restore();

    // Settling scan corner brackets aligned directly around the QR inside the poster
    const qrRatioSize = 416 / posterCanvas.width;
    const qrRatioY = 414 / posterCanvas.height;
    const lockedPosterW = 392;
    const lockedPosterH = (lockedPosterW / posterCanvas.width) * posterCanvas.height;
    const boxSize = lockedPosterW * qrRatioSize + 18;
    const bx = (w - boxSize) / 2;
    const by = feedY + 18 + lockedPosterH * qrRatioY - 9;

    const lockAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 0.85) / 0.42, 0, 1));
    const spread = THREE.MathUtils.lerp(24, 0, lockAlpha);
    const cornerLen = 36;

    ctx.strokeStyle = lockAlpha > 0.4 ? '#FF9900' : '#E2E8F0';
    ctx.lineWidth = lockAlpha > 0.4 ? 6 : 4.5;
    ctx.lineCap = 'round';

    const left = bx - spread;
    const right = bx + boxSize + spread;
    const top = by - spread;
    const bottom = by + boxSize + spread;

    ctx.beginPath();
    ctx.moveTo(left, top + cornerLen);
    ctx.lineTo(left, top);
    ctx.lineTo(left + cornerLen, top);

    ctx.moveTo(right - cornerLen, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, top + cornerLen);

    ctx.moveTo(left, bottom - cornerLen);
    ctx.lineTo(left, bottom);
    ctx.lineTo(left + cornerLen, bottom);

    ctx.moveTo(right - cornerLen, bottom);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right, bottom - cornerLen);
    ctx.stroke();

    // Top camera status bar
    ctx.fillStyle = '#0B1119';
    ctx.fillRect(0, 0, w, 90);
    // Subtle dynamic island / speaker notch
    roundRectPath(ctx, (w - 116) / 2, 18, 116, 22, 11);
    ctx.fillStyle = '#05080D';
    ctx.fill();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px ui-monospace, monospace';
    ctx.fillText('CAMERA', 28, 66);
    if (lockAlpha > 0.5) {
      ctx.fillStyle = '#FF9900';
      ctx.textAlign = 'right';
      ctx.fillText('QR DETECTED', w - 28, 66);
      ctx.textAlign = 'left';
    }

    // Bottom camera shutter strip
    ctx.fillStyle = '#0B1119';
    ctx.fillRect(0, h - 118, w, 118);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h - 58, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(w / 2, h - 58, 22, 0, Math.PI * 2);
    ctx.fill();

    // Readable URL chip (appears 1.25s, held clearly until 2.55s, simulated tap 2.55s -> 2.95s)
    if (t >= 1.25) {
      const chipAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 1.25) / 0.28, 0, 1));
      const tapProgress = THREE.MathUtils.clamp((t - 2.55) / 0.4, 0, 1);
      const isPressed = tapProgress > 0.08 && tapProgress < 0.72;
      const chipScale = isPressed ? 0.955 : 1.0;

      ctx.save();
      ctx.globalAlpha = chipAlpha;
      const chipW = 372 * chipScale;
      const chipH = 68 * chipScale;
      const chipX = (w - chipW) / 2;
      const chipY = 678 + (1 - chipAlpha) * 18;

      // Subtle dark drop shadow behind chip for readability over white poster
      ctx.shadowColor = 'rgba(11, 17, 25, 0.45)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      roundRectPath(ctx, chipX, chipY, chipW, chipH, 16);
      ctx.fillStyle = isPressed ? '#FF9900' : '#FFFFFF';
      ctx.fill();
      ctx.shadowColor = 'transparent';

      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FF9900';
      ctx.stroke();

      // Tiny globe / link accent dot
      ctx.fillStyle = isPressed ? '#161D26' : '#FF9900';
      ctx.beginPath();
      ctx.arc(chipX + 32, chipY + chipH / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#161D26';
      ctx.font = 'bold 23px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(DISPLAY_HOST, w / 2 + 10, chipY + chipH * 0.62);
      ctx.textAlign = 'left';

      // Simulated fingertip tap ring on the chip
      if (tapProgress > 0) {
        const tapX = w / 2 + 54;
        const tapY = chipY + chipH / 2;
        const ringRadius = THREE.MathUtils.lerp(14, 56, easeOutCubic(tapProgress));
        ctx.beginPath();
        ctx.arc(tapX, tapY, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.globalAlpha = (1 - tapProgress) * 0.92;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(tapX, tapY, 15, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.globalAlpha = (1 - tapProgress * 0.85) * 0.85;
        ctx.fill();
      }
      ctx.restore();
    }
    return;
  }

  // ACT 2 & 3: Mobile Browser Chrome (3.00s -> 14.00s)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Top browser bar background
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, w, 96);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 94, w, 2);

  // Browser URL bar pill
  roundRectPath(ctx, 20, 26, w - 40, 52, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // HTTPS padlock icon (simple crisp geometry)
  ctx.strokeStyle = '#16A34A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(46, 48, 5.5, Math.PI, 0);
  ctx.stroke();
  roundRectPath(ctx, 39, 49, 14, 11, 2);
  ctx.fillStyle = '#16A34A';
  ctx.fill();

  ctx.fillStyle = '#161D26';
  ctx.font = '600 21px ui-monospace, monospace';
  ctx.fillText(DISPLAY_HOST, 66, 59);

  // Loading state while request & response travel (3.00s -> 10.15s)
  if (t < 10.15) {
    const loadFrac =
      t < 5.85
        ? THREE.MathUtils.lerp(0.12, 0.42, (t - 3.0) / 2.85)
        : t < 8.0
          ? THREE.MathUtils.lerp(0.42, 0.62, (t - 5.85) / 2.15)
          : THREE.MathUtils.lerp(0.62, 0.94, (t - 8.0) / 2.15);

    ctx.fillStyle = '#FF9900';
    ctx.fillRect(0, 91, w * loadFrac, 5);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const statusText =
      t < 5.85
        ? 'Sending HTTPS request…'
        : t < 8.0
          ? 'Waiting for web host…'
          : 'Receiving page files…';
    ctx.fillText(statusText, w / 2, h * 0.46);
    ctx.textAlign = 'left';
    return;
  }

  // Subtle completion bar fade-out right as page begins rendering
  if (t < 10.45) {
    const barFade = 1 - (t - 10.15) / 0.3;
    ctx.save();
    ctx.globalAlpha = barFade;
    ctx.fillStyle = '#FF9900';
    ctx.fillRect(0, 91, w, 5);
    ctx.restore();
  }

  // Sequential reveal of our real RIT mobile homepage (10.15s -> 12.00s, steady hold 12.00s -> 14.00s)
  const headerAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 10.15) / 0.45, 0, 1));
  const headlineAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 10.55) / 0.5, 0, 1));
  const cardsAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 10.95) / 0.55, 0, 1));
  const ctaAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 11.45) / 0.55, 0, 1));

  // 1. Sticky Site Header matching real mobile Header.tsx (RIT | AWS Student Builder Group + Menu + Register)
  if (headerAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = headerAlpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 96, w, 74);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 168, w, 2);

    let brandX = 14;
    if (brand.ritLogo && brand.ritLogo.complete && brand.ritLogo.naturalWidth > 0) {
      const rh = 19;
      const rw = Math.min((brand.ritLogo.naturalWidth / brand.ritLogo.naturalHeight) * rh, 56);
      ctx.drawImage(brand.ritLogo, brandX, 124, rw, rh);
      brandX += rw + 6;
    } else {
      roundRectPath(ctx, brandX, 123, 36, 20, 3);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.fillStyle = '#161D26';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('rit', brandX + 18, 137);
      ctx.textAlign = 'left';
      brandX += 42;
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(brandX, 123, 2, 20);
    brandX += 7;

    if (brand.awsDark && brand.awsDark.complete && brand.awsDark.naturalWidth > 0) {
      const lh = 17;
      const lw = (brand.awsDark.naturalWidth / brand.awsDark.naturalHeight) * lh;
      ctx.drawImage(brand.awsDark, brandX, 125, lw, lh);
      brandX += lw + 5;
    } else {
      ctx.fillStyle = '#161D26';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('aws', brandX, 138);
      brandX += 32;
    }

    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('Student Builder Group', brandX, 138);

    // Compact mobile menu icon (matching Header.tsx md:hidden)
    ctx.strokeStyle = '#161D26';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    const mx = w - 132;
    ctx.beginPath();
    ctx.moveTo(mx, 127);
    ctx.lineTo(mx + 16, 127);
    ctx.moveTo(mx, 133);
    ctx.lineTo(mx + 16, 133);
    ctx.moveTo(mx, 139);
    ctx.lineTo(mx + 16, 139);
    ctx.stroke();

    // Header Register CTA
    roundRectPath(ctx, w - 102, 114, 88, 38, 6);
    ctx.fillStyle = '#FF9900';
    ctx.fill();
    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Register', w - 58, 138);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // 2. Hero Eyebrow, Headline & Subtitle matching HeroSection.tsx
  if (headlineAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = headlineAlpha;
    const topY = 208 + (1 - headlineAlpha) * 12;

    ctx.fillStyle = '#475569';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Student-led at RIT · Student recruitment', 24, topY);

    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
    ctx.fillText('Build with AWS', 24, topY + 56);
    ctx.fillText('at RIT.', 24, topY + 108);

    ctx.fillStyle = '#334155';
    ctx.font = '21px system-ui, -apple-system, sans-serif';
    ctx.fillText('Learn cloud by building with other', 24, topY + 150);
    ctx.fillText('students. Beginners welcome.', 24, topY + 178);
    ctx.restore();
  }

  // 3. "What we're here to do" 3 Objective Cards matching HeroSection.tsx
  if (cardsAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = cardsAlpha;
    const baseY = 434 + (1 - cardsAlpha) * 10;

    ctx.fillStyle = '#475569';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('What we’re here to do', 24, baseY);

    const miniCards = [
      { title: 'Get hands-on', desc: 'Learn cloud fundamentals in guided labs.' },
      { title: 'Solve real problems', desc: 'Turn a campus problem into a prototype.' },
      { title: 'Build with a team', desc: 'Collaborate across RIT departments.' },
    ];
    miniCards.forEach((c, idx) => {
      const cy = baseY + 18 + idx * 84;
      roundRectPath(ctx, 24, cy, w - 48, 72, 10);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#161D26';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.title, 42, cy + 30);

      ctx.fillStyle = '#475569';
      ctx.font = '17px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.desc, 42, cy + 56);
    });
    ctx.restore();
  }

  // 4. Orange Register Button settling into place + helper line
  if (ctaAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = ctaAlpha;
    const settleScale = THREE.MathUtils.lerp(0.96, 1.0, ctaAlpha);
    const btnW = 228 * settleScale;
    const btnH = 62 * settleScale;
    const btnX = 24;
    const btnY = 736 + (1 - ctaAlpha) * 14;

    roundRectPath(ctx, btnX, btnY, btnW, btnH, 8);
    ctx.fillStyle = '#FF9900';
    ctx.fill();

    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
    ctx.fillText('Register  →', btnX + 36, btnY + btnH * 0.63);

    ctx.fillStyle = '#64748B';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Opens the official Google Form.', 24, btnY + btnH + 34);

    // Subtle below-the-fold divider & section cue from our actual homepage
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 888, w, 2);
    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('What you could build', 24, 942);
    ctx.fillStyle = '#64748B';
    ctx.font = '17px system-ui, -apple-system, sans-serif';
    ctx.fillText('Examples of projects and club work.', 24, 976);
    ctx.restore();
  }
}

function createSignalBadge(
  primary: string,
  secondary: string,
  accentColor: string,
  directionPrefix: string,
  maxAnisotropy: number,
): { sprite: THREE.Sprite; texture: THREE.CanvasTexture; material: THREE.SpriteMaterial } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  roundRectPath(ctx, 16, 12, 480, 120, 22);
  ctx.fillStyle = 'rgba(17, 23, 30, 0.94)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${directionPrefix} ${primary}`.trim(), 256, 66);

  ctx.fillStyle = accentColor;
  ctx.font = '600 24px ui-monospace, monospace';
  ctx.fillText(secondary, 256, 106);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0,
    depthTest: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 20;
  return { sprite, texture, material };
}

function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, 'rgba(6, 10, 16, 0.68)');
  grad.addColorStop(0.55, 'rgba(6, 10, 16, 0.24)');
  grad.addColorStop(1, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStaticFloorGrid(): THREE.BufferGeometry {
  const positions: number[] = [];
  const step = 0.75;
  const minX = -5.25;
  const maxX = 8.25;
  const minZ = -5.25;
  const maxZ = 4.5;
  for (let x = minX; x <= maxX + 0.001; x += step) {
    positions.push(x, 0, minZ, x, 0, maxZ);
  }
  for (let z = minZ; z <= maxZ + 0.001; z += step) {
    positions.push(minX, 0, z, maxX, 0, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

/**
 * Computes a camera position that guarantees a world span (spanH x spanV) centered
 * on target fits cleanly inside the current viewport aspect & FOV with safe margin.
 */
function frameShot(
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3,
  target: readonly [number, number, number],
  viewDir: readonly [number, number, number],
  spanH: number,
  spanV: number,
  aspect: number,
  fovDeg: number,
  paddingFactor = 1.18,
) {
  const fovRad = THREE.MathUtils.degToRad(fovDeg);
  const tanHalfV = Math.tan(fovRad / 2);
  const tanHalfH = tanHalfV * Math.max(aspect, 0.45);

  const distV = (spanV * paddingFactor * 0.5) / tanHalfV;
  const distH = (spanH * paddingFactor * 0.5) / tanHalfH;
  const dist = Math.max(distV, distH, 1.85);

  const dir = _tmpDir.set(viewDir[0], viewDir[1], viewDir[2]).normalize();
  outTarget.set(target[0], target[1], target[2]);
  outPos.copy(outTarget).addScaledVector(dir, dist);
}

// Pre-allocated math helpers (zero GC allocations inside render loop)
const _tmpDir = new THREE.Vector3();
const _poseA = new THREE.Vector3();
const _targetA = new THREE.Vector3();
const _poseB = new THREE.Vector3();
const _targetB = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(-0.32, 0.96, -0.05);
const _pulsePos = new THREE.Vector3();
const _pulseTan = new THREE.Vector3();
const _trackPt = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

export default function QrWalkthroughScene({
  currentTime,
  isPlaying,
  seekVersion,
  onTimeChange,
  onPlaybackComplete,
  onWebglUnavailable,
  onFirstFrameReady,
}: QrWalkthroughSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const timeRef = useRef(currentTime);
  const latestCurrentTimeRef = useRef(currentTime);
  latestCurrentTimeRef.current = currentTime;
  const isPlayingRef = useRef(isPlaying);
  const seekVersionRef = useRef(seekVersion);
  const lastAppliedSeekRef = useRef(seekVersion);
  const isVisibleRef = useRef(true);

  const callbacksRef = useRef({
    onTimeChange,
    onPlaybackComplete,
    onWebglUnavailable,
    onFirstFrameReady,
  });
  callbacksRef.current = {
    onTimeChange,
    onPlaybackComplete,
    onWebglUnavailable,
    onFirstFrameReady,
  };

  useEffect(() => {
    if (!isPlaying) {
      timeRef.current = currentTime;
    }
  }, [currentTime, isPlaying]);

  useEffect(() => {
    timeRef.current = latestCurrentTimeRef.current;
    seekVersionRef.current = seekVersion;
  }, [seekVersion]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = detectSoftwareWebGL();
    if (!probe.supported) {
      callbacksRef.current.onWebglUnavailable();
      return;
    }

    const isSoftwareGl = probe.isSoftwareGl;
    const initialW = Math.max(container.clientWidth, 280);
    const initialH = Math.max(container.clientHeight, 240);
    const initialAspect = initialW / initialH;
    const getFovForAspect = (aspect: number) => (aspect < 1.05 ? 38 : aspect < 1.55 ? 37 : 34);

    // Steady matte navy stage (#161D26) with smooth cyclorama fog falloff
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161d26);
    scene.fog = new THREE.Fog(0x161d26, 5.8, 13.8);

    const camera = new THREE.PerspectiveCamera(
      getFovForAspect(initialAspect),
      initialAspect,
      0.1,
      40,
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacksRef.current.onWebglUnavailable();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x161d26, 1);
    const dprSteps = [2, 1.5, 1.25, 1];
    let dprStepIndex = isSoftwareGl ? dprSteps.length - 1 : 0;
    const getEffectiveDpr = () =>
      Math.min(window.devicePixelRatio || 1, dprSteps[dprStepIndex]);
    renderer.setPixelRatio(getEffectiveDpr());
    renderer.setSize(initialW, initialH);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      callbacksRef.current.onWebglUnavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    // Restrained studio lighting rig + RoomEnvironment reflections for clean separation on matte navy
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.6;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xe0ecff, 0x101824, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.88);
    keyLight.position.set(3.2, 6.2, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -3.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Restrained cool rim light catching the beveled phone frame & rack edges
    const rimLight = new THREE.DirectionalLight(0xb6d4ff, 1.38);
    rimLight.position.set(-3.4, 3.6, -3.6);
    scene.add(rimLight);

    // Calm front fill so phone hardware and server bays stand out cleanly from the matte stage
    const frontFill = new THREE.DirectionalLight(0xe2e8f0, 0.5);
    frontFill.position.set(0.8, 2.2, 5.2);
    scene.add(frontFill);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Shared PBR materials
    const stageFloorMat = track(
      new THREE.MeshStandardMaterial({ color: 0x111720, roughness: 0.98, metalness: 0.0 }),
    );
    const floorGridMat = track(
      new THREE.LineBasicMaterial({
        color: 0x354861,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
    );
    const matteNavyMat = track(
      new THREE.MeshStandardMaterial({ color: 0x243244, roughness: 0.66, metalness: 0.16 }),
    );
    const rackCavityMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0e1520, roughness: 0.85, metalness: 0.12 }),
    );
    const rackBayMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1f2d3f, roughness: 0.48, metalness: 0.36 }),
    );
    const brushedMetalMat = track(
      new THREE.MeshStandardMaterial({ color: 0x96abc4, roughness: 0.22, metalness: 0.84 }),
    );
    const darkPhoneBackMat = track(
      new THREE.MeshStandardMaterial({ color: 0x222e3e, roughness: 0.42, metalness: 0.22 }),
    );
    const phoneGlassBezelMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0b111a, roughness: 0.14, metalness: 0.12 }),
    );
    const lensGlassMat = track(
      new THREE.MeshStandardMaterial({ color: 0x080c14, roughness: 0.08, metalness: 0.9 }),
    );
    const orangeSignalMat = track(
      new THREE.MeshBasicMaterial({ color: 0xff9900, toneMapped: false }),
    );
    const orangeRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffb84d,
        transparent: true,
        opacity: 0.68,
        toneMapped: false,
      }),
    );
    const returnSignalMat = track(
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false }),
    );
    const returnRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.72,
        toneMapped: false,
      }),
    );
    const hostLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.22,
        metalness: 0.15,
        emissive: 0xff9900,
        emissiveIntensity: 0.0,
      }),
    );

    const contactShadowTex = track(createContactShadowTexture());
    const contactShadowMat = track(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.84,
      }),
    );

    // Matte navy stage floor + faint static floor grid
    const stageFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(36, 28)), stageFloorMat);
    stageFloor.rotation.x = -Math.PI / 2;
    stageFloor.receiveShadow = true;
    stageFloor.renderOrder = 0;
    scene.add(stageFloor);

    const floorGrid = new THREE.LineSegments(track(buildStaticFloorGrid()), floorGridMat);
    floorGrid.position.y = 0.004;
    floorGrid.renderOrder = 1;
    scene.add(floorGrid);

    const addShadowPlane = (x: number, z: number, sx: number, sz: number) => {
      const plane = new THREE.Mesh(track(new THREE.PlaneGeometry(sx, sz)), contactShadowMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(x, 0.008, z);
      plane.renderOrder = 1;
      scene.add(plane);
    };

    const brandImages: BrandImages = { ...cachedBrandImages };

    // ------------------------------------------------------------------
    // 1. RIT Recruitment Poster Stand (-1.05, 0, -1.15)
    // ------------------------------------------------------------------
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 768;
    posterCanvas.height = 1060;
    const posterCtx = posterCanvas.getContext('2d')!;
    paintPosterCanvas(posterCtx, posterCanvas.width, posterCanvas.height, brandImages.awsWhite);

    const posterTex = track(new THREE.CanvasTexture(posterCanvas));
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.anisotropy = maxAnisotropy;

    const posterGroup = new THREE.Group();
    posterGroup.position.set(-1.05, 0, -1.15);
    posterGroup.rotation.y = 0.14;

    const posterFoot = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.44)), matteNavyMat);
    posterFoot.position.set(0, 0.03, 0);
    posterFoot.castShadow = true;
    posterFoot.receiveShadow = true;

    const posterFootTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.36, 0.014, 0.02)),
      brushedMetalMat,
    );
    posterFootTrim.position.set(0, 0.06, 0.21);

    const posterFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 2.0, 0.056)), matteNavyMat);
    posterFrame.position.set(0, 1.06, 0);
    posterFrame.castShadow = true;

    const posterFaceMat = track(
      new THREE.MeshBasicMaterial({
        map: posterTex,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const posterFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.36, 1.9)), posterFaceMat);
    posterFace.position.set(0, 1.06, 0.03);
    posterFace.renderOrder = 3;

    posterGroup.add(posterFoot, posterFootTrim, posterFrame, posterFace);
    scene.add(posterGroup);
    addShadowPlane(-1.05, -1.15, 1.95, 1.25);

    // ------------------------------------------------------------------
    // 2. Same Sculpted Smartphone Throughout (0.0, 0, 0.45)
    // ------------------------------------------------------------------
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.0, 0, 0.45);

    const phoneBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.37, 0.028, 32)),
      matteNavyMat,
    );
    phoneBase.position.set(0, 0.014, 0);
    phoneBase.receiveShadow = true;

    const phonePivot = new THREE.Group();
    phonePivot.position.set(0, 0.03, 0);

    // Rounded beveled metallic phone frame (catches restrained rim light cleanly)
    const phoneFrameShape = createRoundedRectShape(0.84, 1.66, 0.095);
    const phoneFrameGeo = track(
      new THREE.ExtrudeGeometry(phoneFrameShape, {
        depth: 0.062,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 3,
      }),
    );
    phoneFrameGeo.center();
    const phoneFrame = new THREE.Mesh(phoneFrameGeo, brushedMetalMat);
    phoneFrame.position.set(0, 0.85, 0);
    phoneFrame.castShadow = true;

    // Matte dark slate rear glass panel
    const phoneBackShape = createRoundedRectShape(0.79, 1.61, 0.082);
    const phoneBackGeo = track(new THREE.ShapeGeometry(phoneBackShape));
    const phoneBack = new THREE.Mesh(phoneBackGeo, darkPhoneBackMat);
    phoneBack.rotation.y = Math.PI;
    phoneBack.position.set(0, 0.85, -0.042);

    // Rear camera plateau + twin optical lenses
    const camIslandShape = createRoundedRectShape(0.28, 0.3, 0.055);
    const camIslandGeo = track(
      new THREE.ExtrudeGeometry(camIslandShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
      }),
    );
    camIslandGeo.center();
    const camIsland = new THREE.Mesh(camIslandGeo, matteNavyMat);
    camIsland.position.set(0.18, 1.43, -0.05);

    const lensRingGeo = track(new THREE.CylinderGeometry(0.052, 0.052, 0.014, 24));
    const lensGlassGeo = track(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 24));

    const lens1Ring = new THREE.Mesh(lensRingGeo, brushedMetalMat);
    lens1Ring.rotation.x = Math.PI / 2;
    lens1Ring.position.set(0.115, 1.495, -0.062);
    const lens1Glass = new THREE.Mesh(lensGlassGeo, lensGlassMat);
    lens1Glass.rotation.x = Math.PI / 2;
    lens1Glass.position.set(0.115, 1.495, -0.063);

    const lens2Ring = new THREE.Mesh(lensRingGeo, brushedMetalMat);
    lens2Ring.rotation.x = Math.PI / 2;
    lens2Ring.position.set(0.245, 1.375, -0.062);
    const lens2Glass = new THREE.Mesh(lensGlassGeo, lensGlassMat);
    lens2Glass.rotation.x = Math.PI / 2;
    lens2Glass.position.set(0.245, 1.375, -0.063);

    // Side power & volume buttons
    const powerBtn = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.014, 0.14, 0.022)),
      brushedMetalMat,
    );
    powerBtn.position.set(0.432, 1.06, 0);
    const volUpBtn = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.014, 0.1, 0.022)),
      brushedMetalMat,
    );
    volUpBtn.position.set(-0.432, 1.18, 0);
    const volDownBtn = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.014, 0.1, 0.022)),
      brushedMetalMat,
    );
    volDownBtn.position.set(-0.432, 1.04, 0);

    // Front glass bezel plate
    const frontGlassShape = createRoundedRectShape(0.81, 1.63, 0.084);
    const frontGlass = new THREE.Mesh(
      track(new THREE.ShapeGeometry(frontGlassShape)),
      phoneGlassBezelMat,
    );
    frontGlass.position.set(0, 0.85, 0.0415);

    // High-resolution dynamic phone screen canvas (768 x 1536 backing store for crisp mobile & desktop legibility)
    const phoneScreenCanvas = document.createElement('canvas');
    phoneScreenCanvas.width = 768;
    phoneScreenCanvas.height = 1536;
    const phoneScreenCtx = phoneScreenCanvas.getContext('2d')!;
    paintPhoneScreenCanvas(
      phoneScreenCtx,
      PHONE_LOGICAL_W,
      PHONE_LOGICAL_H,
      timeRef.current,
      posterCanvas,
      brandImages,
    );

    const phoneScreenTex = track(new THREE.CanvasTexture(phoneScreenCanvas));
    phoneScreenTex.colorSpace = THREE.SRGBColorSpace;
    phoneScreenTex.anisotropy = maxAnisotropy;

    const phoneScreenMat = track(
      new THREE.MeshBasicMaterial({
        map: phoneScreenTex,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const phoneScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.76, 1.52)), phoneScreenMat);
    phoneScreen.position.set(0, 0.85, 0.0435);
    phoneScreen.renderOrder = 3;

    phonePivot.add(
      phoneFrame,
      phoneBack,
      camIsland,
      lens1Ring,
      lens1Glass,
      lens2Ring,
      lens2Glass,
      powerBtn,
      volUpBtn,
      volDownBtn,
      frontGlass,
      phoneScreen,
    );
    phoneGroup.add(phoneBase, phonePivot);
    scene.add(phoneGroup);
    addShadowPlane(0.0, 0.45, 1.32, 1.06);

    // ------------------------------------------------------------------
    // 3. Compact Server Rack labeled "Web host · Vercel" (3.65, 0, -0.35)
    // ------------------------------------------------------------------
    const rackGroup = new THREE.Group();
    rackGroup.position.set(3.65, 0, -0.35);
    rackGroup.rotation.y = -0.22;

    // Ground plinth
    const rackPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 0.08, 0.88)), matteNavyMat);
    rackPlinth.position.set(0, 0.04, 0);
    rackPlinth.castShadow = true;
    rackPlinth.receiveShadow = true;
    rackGroup.add(rackPlinth);

    // Architectural outer cabinet with recessed open front cavity
    const rackSideGeo = track(new THREE.BoxGeometry(0.09, 1.56, 0.78));
    const rackLeftWall = new THREE.Mesh(rackSideGeo, matteNavyMat);
    rackLeftWall.position.set(-0.585, 0.86, 0);
    rackLeftWall.castShadow = true;
    const rackRightWall = new THREE.Mesh(rackSideGeo, matteNavyMat);
    rackRightWall.position.set(0.585, 0.86, 0);
    rackRightWall.castShadow = true;

    const rackTopCap = new THREE.Mesh(track(new THREE.BoxGeometry(1.26, 0.08, 0.78)), matteNavyMat);
    rackTopCap.position.set(0, 1.68, 0);
    rackTopCap.castShadow = true;

    const rackBottomDeck = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.06, 0.76)), matteNavyMat);
    rackBottomDeck.position.set(0, 0.11, 0);

    const rackBackWall = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 1.54, 0.12)), rackCavityMat);
    rackBackWall.position.set(0, 0.86, -0.32);

    // Subtle vertical mounting rails inside front edges
    const railGeo = track(new THREE.BoxGeometry(0.025, 1.48, 0.03));
    const leftRail = new THREE.Mesh(railGeo, brushedMetalMat);
    leftRail.position.set(-0.525, 0.86, 0.34);
    const rightRail = new THREE.Mesh(railGeo, brushedMetalMat);
    rightRail.position.set(0.525, 0.86, 0.34);

    rackGroup.add(rackLeftWall, rackRightWall, rackTopCap, rackBottomDeck, rackBackWall, leftRail, rightRail);

    // Top Header Plate: "Web host · Vercel"
    const rackHeaderTex = track(
      createCanvasTexture(
        512,
        144,
        (ctx, w, h) => {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, w - 4, h - 4);

          // Minimal Vercel triangle mark
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(58, 36);
          ctx.lineTo(84, 82);
          ctx.lineTo(32, 82);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
          ctx.fillText('Web host · Vercel', 108, 68);

          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 20px ui-monospace, monospace';
          ctx.fillText('HTTPS static site host', 108, 108);
        },
        maxAnisotropy,
      ),
    );
    const rackHeaderMat = track(
      new THREE.MeshBasicMaterial({
        map: rackHeaderTex,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const rackHeaderBacking = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.06, 0.28, 0.56)),
      rackBayMat,
    );
    rackHeaderBacking.position.set(0, 1.48, 0.04);
    const rackHeaderSign = new THREE.Mesh(track(new THREE.PlaneGeometry(1.02, 0.28)), rackHeaderMat);
    rackHeaderSign.position.set(0, 1.48, 0.324);
    rackHeaderSign.renderOrder = 3;
    rackGroup.add(rackHeaderBacking, rackHeaderSign);

    // 4 Recessed Server Bays with recessed faceplates, louvers, handles & single status light
    const bayFaceTex = track(
      createCanvasTexture(
        384,
        96,
        (ctx, w, h) => {
          ctx.fillStyle = '#111A27';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#253347';
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, w - 4, h - 4);

          // Intake ventilation slots
          ctx.fillStyle = '#1F2D40';
          for (let i = 0; i < 4; i++) {
            roundRectPath(ctx, 28, 18 + i * 16, 212, 8, 3);
            ctx.fill();
          }
          // Subtle bay divider accent
          ctx.fillStyle = '#28364A';
          ctx.fillRect(264, 20, 3, 56);
        },
        maxAnisotropy,
      ),
    );
    const bayFaceMat = track(
      new THREE.MeshStandardMaterial({
        map: bayFaceTex,
        roughness: 0.6,
        metalness: 0.25,
      }),
    );

    const bayChassisGeo = track(new THREE.BoxGeometry(1.02, 0.23, 0.54));
    const bayFaceGeo = track(new THREE.PlaneGeometry(0.98, 0.2));
    const bayHandleGeo = track(new THREE.BoxGeometry(0.02, 0.14, 0.04));
    const idleLedMat = track(
      new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.35, metalness: 0.25 }),
    );
    const ledPillGeo = track(new THREE.BoxGeometry(0.075, 0.032, 0.025));

    const bayYs = [1.14, 0.85, 0.56, 0.27];
    bayYs.forEach((by, idx) => {
      const bayChassis = new THREE.Mesh(bayChassisGeo, rackBayMat);
      bayChassis.position.set(0, by, 0.0);

      const bayFace = new THREE.Mesh(bayFaceGeo, bayFaceMat);
      bayFace.position.set(0, by, 0.274);

      const handleL = new THREE.Mesh(bayHandleGeo, brushedMetalMat);
      handleL.position.set(-0.46, by, 0.29);
      const handleR = new THREE.Mesh(bayHandleGeo, brushedMetalMat);
      handleR.position.set(0.46, by, 0.29);

      rackGroup.add(bayChassis, bayFace, handleL, handleR);

      if (idx === 0) {
        // Single active status light in the top recessed bay
        const ledBezel = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.11, 0.055, 0.02)),
          brushedMetalMat,
        );
        ledBezel.position.set(0.32, by, 0.278);

        const activeLed = new THREE.Mesh(ledPillGeo, hostLedMat);
        activeLed.position.set(0.32, by, 0.286);
        activeLed.renderOrder = 4;
        rackGroup.add(ledBezel, activeLed);
      } else {
        const idleLed = new THREE.Mesh(ledPillGeo, idleLedMat);
        idleLed.position.set(0.32, by, 0.282);
        rackGroup.add(idleLed);
      }
    });

    // Small "Homepage files" panel revealed briefly above the rack when host responds
    const filesCardTex = track(
      createCanvasTexture(
        512,
        152,
        (ctx, w, h) => {
          roundRectPath(ctx, 8, 8, w - 16, h - 16, 18);
          ctx.fillStyle = '#1B2533';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#FF9900';
          ctx.stroke();

          ctx.fillStyle = '#FF9900';
          roundRectPath(ctx, 30, 32, 10, 88, 4);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
          ctx.fillText('Homepage files', 62, 72);

          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 22px ui-monospace, monospace';
          ctx.fillText('index.html · app.css · app.js', 62, 114);
        },
        maxAnisotropy,
      ),
    );
    const filesCardMat = track(
      new THREE.MeshBasicMaterial({
        map: filesCardTex,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
      }),
    );
    const filesCardMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.22, 0.36)), filesCardMat);
    filesCardMesh.position.set(0.0, 1.94, 0.14);
    filesCardMesh.visible = false;
    filesCardMesh.renderOrder = 6;
    rackGroup.add(filesCardMesh);

    scene.add(rackGroup);
    addShadowPlane(3.65, -0.35, 1.9, 1.38);

    // ------------------------------------------------------------------
    // 4. Clean Signal Line & Directional Pulses
    // ------------------------------------------------------------------
    const pathCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.42, 1.46, 0.45),
      new THREE.Vector3(1.94, 1.44, 0.1),
      new THREE.Vector3(3.38, 1.14, -0.14),
    );
    const pathTubeGeo = track(new THREE.TubeGeometry(pathCurve, 56, 0.011, 8, false));
    const pathTubeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: 0.3,
      }),
    );
    const pathTube = new THREE.Mesh(pathTubeGeo, pathTubeMat);
    pathTube.renderOrder = 4;
    scene.add(pathTube);

    // Outbound Orange Signal (HTTPS / GET /)
    const outboundGroup = new THREE.Group();
    const outboundCapsule = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.052, 0.22, 8, 16)),
      orangeSignalMat,
    );
    const outboundRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.11, 0.013, 10, 28)),
      orangeRingMat,
    );
    outboundRing.rotation.x = Math.PI / 2;
    outboundGroup.add(outboundCapsule, outboundRing);
    outboundGroup.visible = false;
    outboundGroup.renderOrder = 7;
    scene.add(outboundGroup);

    const reqBadge = createSignalBadge('HTTPS', 'GET /', '#FF9900', '→', maxAnisotropy);
    track(reqBadge.texture);
    track(reqBadge.material);
    reqBadge.sprite.visible = false;
    scene.add(reqBadge.sprite);

    // Return Cool-White Signal (Page files)
    const returnGroup = new THREE.Group();
    const returnCapsule = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.052, 0.22, 8, 16)),
      returnSignalMat,
    );
    const returnRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.11, 0.013, 10, 28)),
      returnRingMat,
    );
    returnRing.rotation.x = Math.PI / 2;
    returnGroup.add(returnCapsule, returnRing);
    returnGroup.visible = false;
    returnGroup.renderOrder = 7;
    scene.add(returnGroup);

    const resBadge = createSignalBadge('Page files', 'HTTPS', '#E2E8F0', '←', maxAnisotropy);
    track(resBadge.texture);
    track(resBadge.material);
    resBadge.sprite.visible = false;
    scene.add(resBadge.sprite);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastRenderedPhoneKey = '';
    let lastUiSyncMs = 0;
    let lastReportedChapter = -1;

    /**
     * Filmic, portrait-aware camera choreography across the 14.0s sequence.
     * Portrait screens (aspect < 1.05) get dedicated vertical tight framing rather than a shrunken desktop view.
     */
    function computeFramedCamera(t: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
      const cw = Math.max(container!.clientWidth, 280);
      const ch = Math.max(container!.clientHeight, 240);
      const aspect = cw / ch;
      const isPortrait = aspect < 1.05;
      const fovDeg = getFovForAspect(aspect);

      // Shot A: Over-the-phone's-shoulder facing RIT poster (0.0s -> 1.4s)
      // Shot B: Settled scan with URL chip + simulated tap (1.4s -> 3.0s)
      // Shot C: Push into phone browser bar right on tap (3.0s -> 3.55s)
      // Shot D: Follow orange signal smoothly to compact server rack (3.55s -> 5.85s)
      // Shot E: Hold tight on "Web host · Vercel" + status light + "Homepage files" (5.85s -> 8.0s)
      // Shot F: Follow cool-white return signal smoothly back into phone screen (8.0s -> 10.2s)
      // Shot G: Front-on mobile homepage sequential reveal + 2s steady hold (10.2s -> 14.0s)

      const scanStartTarget: [number, number, number] = isPortrait
        ? [-0.22, 0.94, -0.02]
        : [-0.42, 0.98, -0.14];
      const scanStartDir: [number, number, number] = isPortrait
        ? [0.34, 0.09, 0.94]
        : [0.34, 0.1, 0.93];
      const scanStartSpan: [number, number] = isPortrait ? [1.62, 2.08] : [2.42, 2.04];

      const scanHoldTarget: [number, number, number] = isPortrait
        ? [-0.1, 0.91, 0.16]
        : [-0.26, 0.94, 0.04];
      const scanHoldDir: [number, number, number] = isPortrait
        ? [0.24, 0.07, 0.97]
        : [0.28, 0.08, 0.96];
      const scanHoldSpan: [number, number] = isPortrait ? [1.26, 1.88] : [2.12, 1.92];

      const browserPushTarget: [number, number, number] = isPortrait
        ? [0.16, 1.32, 0.42]
        : [0.28, 1.32, 0.42];
      const browserPushDir: [number, number, number] = isPortrait
        ? [0.12, 0.06, 0.99]
        : [0.14, 0.08, 0.985];
      const browserPushSpan: [number, number] = isPortrait ? [1.18, 1.48] : [1.82, 1.54];

      const rackTarget: [number, number, number] = isPortrait
        ? [3.62, 1.04, -0.28]
        : [3.54, 1.06, -0.26];
      const rackDir: [number, number, number] = isPortrait
        ? [-0.14, 0.08, 0.985]
        : [-0.16, 0.1, 0.98];
      const rackSpan: [number, number] = isPortrait ? [1.72, 2.34] : [2.52, 2.22];
      const rackPadding = 1.2;

      const finalPhoneTarget: [number, number, number] = [0.0, 0.86, 0.45];
      const finalPhoneDir: [number, number, number] = [0.0, 0.02, 1.0];
      const finalPhoneSpan: [number, number] = isPortrait ? [1.0, 1.76] : [1.32, 1.8];
      const finalPhonePadding = isPortrait ? 1.13 : 1.15;

      if (t < 1.4) {
        const p = easeInOutCubic(t / 1.4);
        frameShot(
          _poseA,
          _targetA,
          scanStartTarget,
          scanStartDir,
          scanStartSpan[0],
          scanStartSpan[1],
          aspect,
          fovDeg,
          1.18,
        );
        frameShot(
          _poseB,
          _targetB,
          scanHoldTarget,
          scanHoldDir,
          scanHoldSpan[0],
          scanHoldSpan[1],
          aspect,
          fovDeg,
          1.18,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 3.0) {
        // Gentle micro-push while holding URL chip readable & showing tap
        const p = easeInOutCubic((t - 1.4) / 1.6);
        frameShot(
          _poseA,
          _targetA,
          scanHoldTarget,
          scanHoldDir,
          scanHoldSpan[0],
          scanHoldSpan[1],
          aspect,
          fovDeg,
          1.18,
        );
        frameShot(
          _poseB,
          _targetB,
          [scanHoldTarget[0] + 0.04, scanHoldTarget[1] - 0.01, scanHoldTarget[2] + 0.06],
          [scanHoldDir[0] - 0.03, scanHoldDir[1], scanHoldDir[2]],
          scanHoldSpan[0] * 0.95,
          scanHoldSpan[1] * 0.96,
          aspect,
          fovDeg,
          1.18,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 3.55) {
        // Intentional push toward the phone's browser bar on tap
        const p = easeInOutCubic((t - 3.0) / 0.55);
        frameShot(
          _poseA,
          _targetA,
          [scanHoldTarget[0] + 0.04, scanHoldTarget[1] - 0.01, scanHoldTarget[2] + 0.06],
          [scanHoldDir[0] - 0.03, scanHoldDir[1], scanHoldDir[2]],
          scanHoldSpan[0] * 0.95,
          scanHoldSpan[1] * 0.96,
          aspect,
          fovDeg,
          1.18,
        );
        frameShot(
          _poseB,
          _targetB,
          browserPushTarget,
          browserPushDir,
          browserPushSpan[0],
          browserPushSpan[1],
          aspect,
          fovDeg,
          1.18,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 5.95) {
        // Synchronized tracking: follow the orange signal along the line and slow down on arrival
        const raw = (t - 3.55) / 2.4;
        const p = easeInOutCubic(raw);
        const pulseU = easeInOutCubic(THREE.MathUtils.clamp((t - 3.4) / 2.45, 0, 1));
        pathCurve.getPoint(pulseU, _trackPt);

        const fadeIn = easeInOutCubic(THREE.MathUtils.clamp(raw / 0.22, 0, 1));
        const fadeOut = 1 - easeInOutCubic(THREE.MathUtils.clamp((raw - 0.78) / 0.22, 0, 1));
        const lockWeight = fadeIn * fadeOut;

        const baseX = THREE.MathUtils.lerp(browserPushTarget[0], rackTarget[0], p);
        const baseY = THREE.MathUtils.lerp(browserPushTarget[1], rackTarget[1], p);
        const baseZ = THREE.MathUtils.lerp(browserPushTarget[2], rackTarget[2], p);

        const targetX = THREE.MathUtils.lerp(baseX, _trackPt.x, lockWeight);
        const targetY = THREE.MathUtils.lerp(baseY, _trackPt.y + 0.14, lockWeight);
        const targetZ = THREE.MathUtils.lerp(baseZ, _trackPt.z, lockWeight);

        const dirX = THREE.MathUtils.lerp(browserPushDir[0], rackDir[0], p);
        const dirY = THREE.MathUtils.lerp(browserPushDir[1], rackDir[1], p);
        const dirZ = THREE.MathUtils.lerp(browserPushDir[2], rackDir[2], p);

        const spanW =
          THREE.MathUtils.lerp(browserPushSpan[0], rackSpan[0], p) +
          (isPortrait ? 0.22 * lockWeight : 0);
        const spanH = THREE.MathUtils.lerp(browserPushSpan[1], rackSpan[1], p);
        const pad = THREE.MathUtils.lerp(1.18, rackPadding, p);

        frameShot(
          outPos,
          outTarget,
          [targetX, targetY, targetZ],
          [dirX, dirY, dirZ],
          spanW,
          spanH,
          aspect,
          fovDeg,
          pad,
        );
      } else if (t < 8.0) {
        // Calm, steady rack shot showing status light activation + "Homepage files" panel
        const p = easeOutCubic(THREE.MathUtils.clamp((t - 5.95) / 0.6, 0, 1));
        frameShot(
          _poseA,
          _targetA,
          rackTarget,
          rackDir,
          rackSpan[0],
          rackSpan[1],
          aspect,
          fovDeg,
          rackPadding,
        );
        frameShot(
          _poseB,
          _targetB,
          [rackTarget[0] + 0.02, rackTarget[1] + 0.02, rackTarget[2]],
          rackDir,
          rackSpan[0] * 0.97,
          rackSpan[1] * 0.97,
          aspect,
          fovDeg,
          rackPadding,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 10.2) {
        // Synchronized return tracking: follow the cool-white signal back into the phone screen
        const raw = (t - 8.0) / 2.2;
        const p = easeInOutCubic(raw);
        const pulseU = 1 - easeInOutCubic(THREE.MathUtils.clamp((t - 8.0) / 2.15, 0, 1));
        pathCurve.getPoint(pulseU, _trackPt);

        const fadeIn = easeInOutCubic(THREE.MathUtils.clamp(raw / 0.22, 0, 1));
        const fadeOut = 1 - easeInOutCubic(THREE.MathUtils.clamp((raw - 0.78) / 0.22, 0, 1));
        const lockWeight = fadeIn * fadeOut;

        const startX = rackTarget[0] + 0.02;
        const startY = rackTarget[1] + 0.02;
        const startZ = rackTarget[2];

        const baseX = THREE.MathUtils.lerp(startX, finalPhoneTarget[0], p);
        const baseY = THREE.MathUtils.lerp(startY, finalPhoneTarget[1], p);
        const baseZ = THREE.MathUtils.lerp(startZ, finalPhoneTarget[2], p);

        const targetX = THREE.MathUtils.lerp(baseX, _trackPt.x, lockWeight);
        const targetY = THREE.MathUtils.lerp(baseY, _trackPt.y + 0.14, lockWeight);
        const targetZ = THREE.MathUtils.lerp(baseZ, _trackPt.z, lockWeight);

        const dirX = THREE.MathUtils.lerp(rackDir[0], finalPhoneDir[0], p);
        const dirY = THREE.MathUtils.lerp(rackDir[1], finalPhoneDir[1], p);
        const dirZ = THREE.MathUtils.lerp(rackDir[2], finalPhoneDir[2], p);

        const spanW =
          THREE.MathUtils.lerp(rackSpan[0] * 0.97, finalPhoneSpan[0], p) +
          (isPortrait ? 0.28 * lockWeight : 0);
        const spanH = THREE.MathUtils.lerp(rackSpan[1] * 0.97, finalPhoneSpan[1], p);
        const pad = THREE.MathUtils.lerp(rackPadding, finalPhonePadding, p);

        frameShot(
          outPos,
          outTarget,
          [targetX, targetY, targetZ],
          [dirX, dirY, dirZ],
          spanW,
          spanH,
          aspect,
          fovDeg,
          pad,
        );
      } else {
        // Rock-steady front-on mobile homepage reveal & 2-second hold (12.0s -> 14.0s)
        frameShot(
          outPos,
          outTarget,
          finalPhoneTarget,
          finalPhoneDir,
          finalPhoneSpan[0],
          finalPhoneSpan[1],
          aspect,
          fovDeg,
          finalPhonePadding,
        );
      }
    }

    function applyTimelinePose(t: number, dt: number, snapCamera: boolean) {
      const clampedT = THREE.MathUtils.clamp(t, 0, DEMO_DURATION_SEC);
      const cw = Math.max(container!.clientWidth, 280);
      const ch = Math.max(container!.clientHeight, 240);
      const isPortrait = cw / ch < 1.05;

      // Update dynamic phone screen texture cleanly whenever time advances
      const phoneKey = clampedT.toFixed(2);
      if (phoneKey !== lastRenderedPhoneKey) {
        paintPhoneScreenCanvas(
          phoneScreenCtx,
          PHONE_LOGICAL_W,
          PHONE_LOGICAL_H,
          clampedT,
          posterCanvas,
          brandImages,
        );
        phoneScreenTex.needsUpdate = true;
        lastRenderedPhoneKey = phoneKey;
      }

      // Deterministic phone yaw across the sequence (same phone throughout)
      let targetYaw = 0.24;
      if (clampedT < 1.4) {
        targetYaw = THREE.MathUtils.lerp(0.32, 0.24, easeInOutCubic(clampedT / 1.4));
      } else if (clampedT < 3.0) {
        targetYaw = 0.24;
      } else if (clampedT < 3.8) {
        targetYaw = THREE.MathUtils.lerp(0.24, 0.12, easeInOutCubic((clampedT - 3.0) / 0.8));
      } else if (clampedT < 8.2) {
        targetYaw = 0.12;
      } else if (clampedT < 10.15) {
        targetYaw = THREE.MathUtils.lerp(0.12, 0.0, easeInOutCubic((clampedT - 8.2) / 1.95));
      } else {
        targetYaw = 0.0;
      }
      phonePivot.rotation.y = snapCamera
        ? targetYaw
        : THREE.MathUtils.damp(phonePivot.rotation.y, targetYaw, 7.5, dt);

      // Signal line subtle brightness during transit
      pathTubeMat.opacity = clampedT >= 3.25 && clampedT <= 10.25 ? 0.72 : 0.24;

      // Outbound Orange Signal (3.40s -> 5.85s)
      if (clampedT >= 3.4 && clampedT <= 5.85) {
        const rawU = (clampedT - 3.4) / 2.45;
        const u = easeInOutCubic(rawU);
        outboundGroup.visible = true;
        pathCurve.getPoint(u, _pulsePos);
        pathCurve.getTangent(u, _pulseTan).normalize();
        outboundGroup.position.copy(_pulsePos);
        outboundGroup.quaternion.setFromUnitVectors(_upAxis, _pulseTan);

        const badgeFadeIn = easeOutCubic(THREE.MathUtils.clamp((clampedT - 3.55) / 0.25, 0, 1));
        const badgeFadeOut = 1 - easeOutCubic(THREE.MathUtils.clamp((clampedT - 5.38) / 0.3, 0, 1));
        const badgeOpacity = badgeFadeIn * badgeFadeOut;
        reqBadge.material.opacity = badgeOpacity;
        reqBadge.sprite.visible = badgeOpacity > 0.02;
        if (reqBadge.sprite.visible) {
          reqBadge.sprite.position.copy(_pulsePos);
          reqBadge.sprite.position.y += isPortrait ? 0.29 : 0.28;
          const bw = isPortrait ? 0.94 : 1.1;
          reqBadge.sprite.scale.set(bw, bw * (144 / 512), 1);
        }
      } else {
        outboundGroup.visible = false;
        reqBadge.sprite.visible = false;
        reqBadge.material.opacity = 0;
      }

      // Single-activation Rack Status Light (5.85s -> 8.45s) & "Homepage files" panel (6.15s -> 8.35s)
      if (clampedT >= 5.85 && clampedT <= 8.55) {
        const ledOn = easeOutCubic(THREE.MathUtils.clamp((clampedT - 5.85) / 0.28, 0, 1));
        const ledOff = 1 - easeOutCubic(THREE.MathUtils.clamp((clampedT - 8.1) / 0.42, 0, 1));
        const ledVal = ledOn * ledOff;
        hostLedMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 1.45, ledVal);
        hostLedMat.color.setHex(ledVal > 0.2 ? 0xff9900 : 0x334155);
      } else {
        hostLedMat.emissiveIntensity = 0.0;
        hostLedMat.color.setHex(0x334155);
      }

      if (clampedT >= 6.15 && clampedT <= 8.4) {
        const panelIn = easeOutCubic(THREE.MathUtils.clamp((clampedT - 6.15) / 0.35, 0, 1));
        const panelOut = 1 - easeOutCubic(THREE.MathUtils.clamp((clampedT - 8.0) / 0.38, 0, 1));
        const panelVal = panelIn * panelOut;
        filesCardMesh.visible = panelVal > 0.02;
        filesCardMat.opacity = panelVal;
        filesCardMesh.position.y = THREE.MathUtils.lerp(1.88, 1.97, panelIn);
      } else {
        filesCardMesh.visible = false;
        filesCardMat.opacity = 0.0;
        filesCardMesh.position.y = 1.88;
      }

      // Return Cool-White Signal (8.00s -> 10.15s, travelling opposite direction u: 1 -> 0)
      if (clampedT >= 8.0 && clampedT <= 10.15) {
        const rawU = (clampedT - 8.0) / 2.15;
        const u = 1 - easeInOutCubic(rawU);
        returnGroup.visible = true;
        pathCurve.getPoint(u, _pulsePos);
        pathCurve.getTangent(u, _pulseTan).negate().normalize();
        returnGroup.position.copy(_pulsePos);
        returnGroup.quaternion.setFromUnitVectors(_upAxis, _pulseTan);

        const badgeFadeIn = easeOutCubic(THREE.MathUtils.clamp((clampedT - 8.18) / 0.24, 0, 1));
        const badgeFadeOut = 1 - easeOutCubic(THREE.MathUtils.clamp((clampedT - 9.75) / 0.28, 0, 1));
        const badgeOpacity = badgeFadeIn * badgeFadeOut;
        resBadge.material.opacity = badgeOpacity;
        resBadge.sprite.visible = badgeOpacity > 0.02;
        if (resBadge.sprite.visible) {
          resBadge.sprite.position.copy(_pulsePos);
          resBadge.sprite.position.y += isPortrait ? 0.29 : 0.28;
          const bw = isPortrait ? 0.94 : 1.1;
          resBadge.sprite.scale.set(bw, bw * (144 / 512), 1);
        }
      } else {
        returnGroup.visible = false;
        resBadge.sprite.visible = false;
        resBadge.material.opacity = 0;
      }

      computeFramedCamera(clampedT, _camPos, _camTarget);

      if (snapCamera) {
        camera.position.copy(_camPos);
        _lookCurrent.copy(_camTarget);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 7.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 7.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 7.2, dt);
        _lookCurrent.x = THREE.MathUtils.damp(_lookCurrent.x, _camTarget.x, 7.2, dt);
        _lookCurrent.y = THREE.MathUtils.damp(_lookCurrent.y, _camTarget.y, 7.2, dt);
        _lookCurrent.z = THREE.MathUtils.damp(_lookCurrent.z, _camTarget.z, 7.2, dt);
      }
      camera.lookAt(_lookCurrent);
    }

    let rafId = 0;
    let timerId = 0;
    let pendingSnap = false;
    let lastNow = performance.now();
    let disposed = false;

    function cancelScheduledWork() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (timerId) {
        clearTimeout(timerId);
        timerId = 0;
      }
    }

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 45);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, 45);
      }
    }

    function renderImmediate(snap = false) {
      if (disposed) return;
      applyTimelinePose(timeRef.current, 0.016, snap);
      renderer.render(scene, camera);
    }

    function requestRender(snap = false) {
      if (disposed) return;
      if (snap) pendingSnap = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (disposed) return;
        const doSnap = pendingSnap;
        pendingSnap = false;
        renderImmediate(doSnap);
      });
    }

    let slowFrameStreak = 0;

    function tick() {
      if (disposed) return;
      if (!isPlayingRef.current || !isVisibleRef.current || document.hidden) {
        return;
      }

      const now = performance.now();
      const rawMs = now - lastNow;
      const maxDt = isSoftwareGl ? 0.25 : 0.08;
      const dt = Math.min(Math.max(rawMs / 1000, 0.001), maxDt);
      lastNow = now;

      // Adaptively step down DPR on capable mobile/desktop devices only if playback actually stutters
      if (!isSoftwareGl && dprStepIndex < dprSteps.length - 1) {
        if (rawMs > 48 && rawMs < 350) {
          slowFrameStreak += 1;
          if (slowFrameStreak >= 6) {
            dprStepIndex += 1;
            slowFrameStreak = 0;
            renderer.setPixelRatio(getEffectiveDpr());
          }
        } else {
          slowFrameStreak = 0;
        }
      }

      let nextT = timeRef.current + dt;
      if (nextT >= DEMO_DURATION_SEC) {
        nextT = DEMO_DURATION_SEC;
        timeRef.current = nextT;
        applyTimelinePose(nextT, dt, true);
        renderer.render(scene, camera);
        callbacksRef.current.onTimeChange(nextT);
        callbacksRef.current.onPlaybackComplete();
        return;
      }

      timeRef.current = nextT;
      applyTimelinePose(nextT, dt, false);
      renderer.render(scene, camera);

      const chapter = getChapterIndexForTime(nextT);
      if (now - lastUiSyncMs >= 50 || chapter !== lastReportedChapter) {
        lastUiSyncMs = now;
        lastReportedChapter = chapter;
        callbacksRef.current.onTimeChange(nextT);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    // Load approved brand images ONLY once this 3D scene mounts (after Play/interaction)
    preloadBrandImagesOnce().then((loaded) => {
      if (disposed) return;
      brandImages.awsWhite = loaded.awsWhite;
      brandImages.awsDark = loaded.awsDark;
      brandImages.ritLogo = loaded.ritLogo;
      paintPosterCanvas(posterCtx, posterCanvas.width, posterCanvas.height, brandImages.awsWhite);
      posterTex.needsUpdate = true;
      lastRenderedPhoneKey = '';
      if (!isPlayingRef.current && isVisibleRef.current) {
        renderImmediate(true);
      }
    });

    // Draw initial frame synchronously and notify DemoSection so the opening still hands off cleanly
    renderImmediate(true);
    callbacksRef.current.onFirstFrameReady?.();

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = entry ? entry.isIntersecting : true;
        isVisibleRef.current = visible;
        if (!visible) {
          cancelScheduledWork();
          return;
        }
        if (isPlayingRef.current && !document.hidden) {
          lastNow = performance.now();
          cancelScheduledWork();
          tick();
        } else {
          requestRender(true);
        }
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelScheduledWork();
      } else if (isPlayingRef.current && isVisibleRef.current) {
        lastNow = performance.now();
        cancelScheduledWork();
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const syncStageSize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 240);
      const aspect = w / h;
      const nextFov = getFovForAspect(aspect);
      renderer.setPixelRatio(getEffectiveDpr());
      camera.fov = nextFov;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (isVisibleRef.current) {
        renderImmediate(true);
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncStageSize)
        : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', syncStageSize);

    const onSyncEvent = () => {
      const didSeek = seekVersionRef.current !== lastAppliedSeekRef.current;
      if (didSeek) {
        lastAppliedSeekRef.current = seekVersionRef.current;
        // Reset cached screen key so replay/seek always repaints fresh without stale frames
        lastRenderedPhoneKey = '';
      }
      cancelScheduledWork();
      if (isPlayingRef.current && isVisibleRef.current && !document.hidden) {
        lastNow = performance.now();
        if (didSeek || timeRef.current <= 0.02) {
          renderImmediate(true);
        }
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      } else if (isVisibleRef.current) {
        requestRender(didSeek);
      }
    };
    container.addEventListener('demo-sync', onSyncEvent);

    // If mounted already in playing state (e.g. user tapped Play before lazy chunk finished), start smoothly
    if (isPlayingRef.current && isVisibleRef.current && !document.hidden) {
      lastNow = performance.now();
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelScheduledWork();
      io.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', syncStageSize);
      container.removeEventListener('demo-sync', onSyncEvent);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Trigger sync strictly on play/pause or explicit seek/replay, never on time readout ticks
  useEffect(() => {
    const container = mountRef.current;
    if (container) {
      container.dispatchEvent(new CustomEvent('demo-sync'));
    }
  }, [isPlaying, seekVersion]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative select-none bg-[#161D26]"
      aria-label="3D walkthrough illustration showing a phone scanning the RIT poster QR, sending an HTTPS request to the Vercel web host, and displaying this recruitment site"
    />
  );
}
