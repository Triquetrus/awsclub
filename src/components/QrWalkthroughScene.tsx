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
    const timer = window.setTimeout(() => done(null), 900);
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
  ctx.fillRect(0, 0, w, 250);

  // AWS orange accent bar
  ctx.fillStyle = '#FF9900';
  ctx.fillRect(0, 242, w, 8);

  if (awsWhiteImg && awsWhiteImg.complete && awsWhiteImg.naturalWidth > 0) {
    const logoH = 38;
    const logoW = (awsWhiteImg.naturalWidth / awsWhiteImg.naturalHeight) * logoH;
    ctx.drawImage(awsWhiteImg, 48, 42, logoW, logoH);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('AWS', 48, 72);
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
  ctx.font = '24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Learn cloud by building. Beginners welcome.', 48, 368);

  // Crisp pixel-aligned real QR code with generous white quiet-zone margin
  const qrSize = 408;
  const qrX = (w - qrSize) / 2;
  const qrY = 414;

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  roundRectPath(ctx, qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.stroke();

  drawPosterQrOnCanvas(ctx, qrX, qrY, qrSize, '#161D26', '#FFFFFF');

  ctx.fillStyle = '#161D26';
  ctx.font = '600 22px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(DISPLAY_HOST, w / 2, 892);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px ui-monospace, monospace';
  ctx.fillText('POSTER ILLUSTRATION', w / 2, 938);
  ctx.textAlign = 'left';
}

function paintPhoneScreenCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  posterCanvas: HTMLCanvasElement,
  brand: BrandImages,
) {
  ctx.clearRect(0, 0, w, h);

  // Phase 1: Simulated camera viewfinder framing the actual RIT poster (0.0s -> 3.05s)
  if (t < 3.05) {
    ctx.fillStyle = '#0D131A';
    ctx.fillRect(0, 0, w, h);

    const alignAlpha = easeOutCubic(THREE.MathUtils.clamp(t / 1.15, 0, 1));
    const offsetX = THREE.MathUtils.lerp(42, 0, alignAlpha);
    const offsetY = THREE.MathUtils.lerp(26, 0, alignAlpha);
    const zoom = THREE.MathUtils.lerp(0.88, 1.0, alignAlpha);

    ctx.save();
    ctx.beginPath();
    ctx.rect(18, 92, w - 36, h - 196);
    ctx.clip();

    ctx.fillStyle = '#141D28';
    ctx.fillRect(18, 92, w - 36, h - 196);

    const posterDrawW = 368 * zoom;
    const posterDrawH = (posterDrawW / posterCanvas.width) * posterCanvas.height;
    const posterDrawX = (w - posterDrawW) / 2 + offsetX;
    const posterDrawY = 104 + offsetY;
    ctx.drawImage(posterCanvas, posterDrawX, posterDrawY, posterDrawW, posterDrawH);
    ctx.restore();

    // Viewfinder corner brackets cleanly framing the QR region
    const boxSize = 232;
    const bx = (w - boxSize) / 2;
    const by = 294;
    const lockAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 0.95) / 0.5, 0, 1));
    const spread = THREE.MathUtils.lerp(18, 0, lockAlpha);
    const cornerLen = 34;

    ctx.strokeStyle = lockAlpha > 0.35 ? '#FF9900' : '#E2E8F0';
    ctx.lineWidth = lockAlpha > 0.35 ? 6 : 4;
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

    // Camera header bar
    ctx.fillStyle = '#0D131A';
    ctx.fillRect(0, 0, w, 92);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px ui-monospace, monospace';
    ctx.fillText('CAMERA', 28, 56);
    if (lockAlpha > 0.45) {
      ctx.fillStyle = '#FF9900';
      ctx.textAlign = 'right';
      ctx.fillText('QR DETECTED', w - 28, 56);
      ctx.textAlign = 'left';
    }

    // Camera shutter strip
    ctx.fillStyle = '#0D131A';
    ctx.fillRect(0, h - 104, w, 104);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h - 52, 28, 0, Math.PI * 2);
    ctx.stroke();

    // URL chip with simulated tap
    if (t >= 1.4) {
      const chipAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 1.4) / 0.3, 0, 1));
      const tapProgress = THREE.MathUtils.clamp((t - 2.52) / 0.42, 0, 1);
      const chipScale = tapProgress > 0 && tapProgress < 0.65 ? 0.96 : 1.0;

      ctx.save();
      ctx.globalAlpha = chipAlpha;
      const chipW = 336 * chipScale;
      const chipH = 62 * chipScale;
      const chipX = (w - chipW) / 2;
      const chipY = 610 + (1 - chipAlpha) * 18;

      roundRectPath(ctx, chipX, chipY, chipW, chipH, 14);
      ctx.fillStyle = tapProgress > 0.15 ? '#FF9900' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FF9900';
      ctx.stroke();

      ctx.fillStyle = tapProgress > 0.15 ? '#161D26' : '#0F172A';
      ctx.font = 'bold 22px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(DISPLAY_HOST, w / 2, chipY + chipH * 0.62);
      ctx.textAlign = 'left';

      if (tapProgress > 0) {
        const ringRadius = THREE.MathUtils.lerp(12, 48, easeOutCubic(tapProgress));
        ctx.beginPath();
        ctx.arc(w / 2 + 56, chipY + chipH / 2, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.globalAlpha = (1 - tapProgress) * 0.9;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(w / 2 + 56, chipY + chipH / 2, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();
      }
      ctx.restore();
    }
    return;
  }

  // Phase 2 & 3 Browser Chrome (3.05s -> 12.0s)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, w, 98);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 96, w, 2);

  roundRectPath(ctx, 22, 26, w - 44, 52, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.arc(46, 52, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#161D26';
  ctx.font = '600 20px ui-monospace, monospace';
  ctx.fillText(DISPLAY_HOST, 64, 59);

  if (t < 8.85) {
    const loadFrac =
      t < 6.8
        ? THREE.MathUtils.lerp(0.14, 0.5, (t - 3.05) / 3.75)
        : THREE.MathUtils.lerp(0.5, 0.92, (t - 6.8) / 2.05);

    ctx.fillStyle = '#FF9900';
    ctx.fillRect(0, 93, w * loadFrac, 5);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      t < 6.8 ? 'Requesting homepage...' : 'Receiving page files...',
      w / 2,
      h * 0.48,
    );
    ctx.textAlign = 'left';
    return;
  }

  // Sequential reveal of the updated RIT homepage layout (8.85s -> 10.35s, then steady hold 10.35 -> 12.0s)
  const headerAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 8.85) / 0.35, 0, 1));
  const headlineAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 9.18) / 0.38, 0, 1));
  const cardsAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 9.52) / 0.38, 0, 1));
  const ctaAlpha = easeOutCubic(THREE.MathUtils.clamp((t - 9.88) / 0.35, 0, 1));

  // 1. Sticky Header (RIT | AWS Student Builder Group + Register)
  if (headerAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = headerAlpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 98, w, 78);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 174, w, 2);

    let brandX = 16;
    if (brand.ritLogo && brand.ritLogo.complete && brand.ritLogo.naturalWidth > 0) {
      const rh = 19;
      const rw = (brand.ritLogo.naturalWidth / brand.ritLogo.naturalHeight) * rh;
      ctx.drawImage(brand.ritLogo, brandX, 128, rw, rh);
      brandX += rw + 7;
    } else {
      roundRectPath(ctx, brandX, 127, 36, 20, 3);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.fillStyle = '#161D26';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('rit', brandX + 18, 141);
      ctx.textAlign = 'left';
      brandX += 43;
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(brandX, 127, 2, 20);
    brandX += 8;

    if (brand.awsDark && brand.awsDark.complete && brand.awsDark.naturalWidth > 0) {
      const lh = 17;
      const lw = (brand.awsDark.naturalWidth / brand.awsDark.naturalHeight) * lh;
      ctx.drawImage(brand.awsDark, brandX, 129, lw, lh);
      brandX += lw + 6;
    }

    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('Student Builder Group', brandX, 142);

    roundRectPath(ctx, w - 104, 118, 88, 38, 6);
    ctx.fillStyle = '#FF9900';
    ctx.fill();
    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Register', w - 60, 142);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // 2. Eyebrow, Headline & Welcome Line
  if (headlineAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = headlineAlpha;
    const topY = 216 + (1 - headlineAlpha) * 14;

    ctx.fillStyle = '#475569';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Student-led at RIT · Student recruitment', 24, topY);

    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
    ctx.fillText('Build with AWS', 24, topY + 56);
    ctx.fillText('at RIT.', 24, topY + 106);

    ctx.fillStyle = '#334155';
    ctx.font = '21px system-ui, -apple-system, sans-serif';
    ctx.fillText('Learn cloud by building with other', 24, topY + 148);
    ctx.fillText('students. Beginners welcome.', 24, topY + 176);
    ctx.restore();
  }

  // 3. "What we're here to do" compact cards
  if (cardsAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = cardsAlpha;
    const baseY = 432 + (1 - cardsAlpha) * 12;

    ctx.fillStyle = '#475569';
    ctx.font = '600 17px system-ui, -apple-system, sans-serif';
    ctx.fillText('What we’re here to do', 24, baseY);

    const miniCards = [
      { title: 'Get hands-on', desc: 'Learn cloud fundamentals in guided labs.' },
      { title: 'Solve real problems', desc: 'Turn campus problems into prototypes.' },
      { title: 'Build with a team', desc: 'Collaborate with peers across depts.' },
    ];
    miniCards.forEach((c, idx) => {
      const cy = baseY + 18 + idx * 82;
      roundRectPath(ctx, 24, cy, w - 48, 70, 10);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#161D26';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.title, 42, cy + 29);

      ctx.fillStyle = '#475569';
      ctx.font = '17px system-ui, -apple-system, sans-serif';
      ctx.fillText(c.desc, 42, cy + 54);
    });
    ctx.restore();
  }

  // 4. Register CTA
  if (ctaAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = ctaAlpha;
    const btnY = 720 + (1 - ctaAlpha) * 14;
    roundRectPath(ctx, 24, btnY, 224, 60, 8);
    ctx.fillStyle = '#FF9900';
    ctx.fill();

    ctx.fillStyle = '#161D26';
    ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
    ctx.fillText('Register  →', 58, btnY + 38);

    ctx.fillStyle = '#64748B';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Opens the official Google Form.', 24, btnY + 92);
    ctx.restore();
  }
}

function createSpriteBadge(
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

  roundRectPath(ctx, 8, 8, 496, 128, 20);
  ctx.fillStyle = 'rgba(22, 29, 38, 0.95)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${directionPrefix} ${primary}`.trim(), 256, 66);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.fillText(secondary, 256, 108);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 20;
  return { sprite, texture, material };
}

function createLabelTexture(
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
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(6, 10, 16, 0.62)');
  grad.addColorStop(0.55, 'rgba(6, 10, 16, 0.22)');
  grad.addColorStop(1, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Computes a camera position that guarantees a world span (spanH x spanV) centered
 * on target fits inside the current viewport aspect & FOV with safe padding.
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
  paddingFactor = 1.24,
) {
  const fovRad = THREE.MathUtils.degToRad(fovDeg);
  const tanHalfV = Math.tan(fovRad / 2);
  const tanHalfH = tanHalfV * Math.max(aspect, 0.5);

  const distV = (spanV * paddingFactor * 0.5) / tanHalfV;
  const distH = (spanH * paddingFactor * 0.5) / tanHalfH;
  const dist = Math.max(distV, distH, 2.2);

  const dir = _tmpDir.set(viewDir[0], viewDir[1], viewDir[2]).normalize();
  outTarget.set(target[0], target[1], target[2]);
  outPos.copy(outTarget).addScaledVector(dir, dist);
}

const _tmpDir = new THREE.Vector3();
const _poseA = new THREE.Vector3();
const _targetA = new THREE.Vector3();
const _poseB = new THREE.Vector3();
const _targetB = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(-0.6, 1.06, 0.0);

export default function QrWalkthroughScene({
  currentTime,
  isPlaying,
  seekVersion,
  onTimeChange,
  onPlaybackComplete,
  onWebglUnavailable,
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
  });
  callbacksRef.current = {
    onTimeChange,
    onPlaybackComplete,
    onWebglUnavailable,
  };

  // Only sync external currentTime when explicitly seeking or paused;
  // during active playback tick() owns timeRef continuously.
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
    const initialW = Math.max(container.clientWidth, 300);
    const initialH = Math.max(container.clientHeight, 240);
    const initialAspect = initialW / initialH;
    const isNarrowInitial = initialAspect < 1.45;

    // Unified matte navy stage (#161D26)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161d26);
    scene.fog = new THREE.Fog(0x161d26, 13, 28);

    const camera = new THREE.PerspectiveCamera(
      isNarrowInitial ? 42 : 36,
      initialAspect,
      0.1,
      45,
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
    renderer.toneMappingExposure = 1.06;
    renderer.setClearColor(0x161d26, 1);
    const maxDpr = isSoftwareGl ? 1 : initialW < 640 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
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

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    // Subtle studio lighting
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(3.8, 6.8, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-4.5, 4.2, -3.5);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Materials
    const stageFloorMat = track(
      new THREE.MeshStandardMaterial({ color: 0x161d26, roughness: 0.94, metalness: 0.04 }),
    );
    const stagePlinthMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1d2734, roughness: 0.82, metalness: 0.1 }),
    );
    const navyTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0x222d3a, roughness: 0.55, metalness: 0.2 }),
    );
    const metalMat = track(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.85 }),
    );
    const darkPhoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.45 }),
    );
    const orangeGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff9900,
        roughness: 0.25,
        metalness: 0.1,
        emissive: 0xff9900,
        emissiveIntensity: 0.8,
      }),
    );
    const returnGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.08,
        emissive: 0xe2e8f0,
        emissiveIntensity: 0.78,
      }),
    );
    const hostLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.25,
        metalness: 0.2,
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
        opacity: 0.82,
      }),
    );

    // Matte navy stage floor + subtle ground plinth
    const stageFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(32, 24)), stageFloorMat);
    stageFloor.rotation.x = -Math.PI / 2;
    stageFloor.receiveShadow = true;
    stageFloor.renderOrder = 0;
    scene.add(stageFloor);

    const stageDeck = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.14, 3.6)), stagePlinthMat);
    stageDeck.position.set(0.7, -0.07, 0.0);
    stageDeck.receiveShadow = true;
    stageDeck.renderOrder = 0;
    scene.add(stageDeck);

    const addShadowPlane = (x: number, z: number, sx: number, sz: number) => {
      const plane = new THREE.Mesh(track(new THREE.PlaneGeometry(sx, sz)), contactShadowMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(x, 0.014, z);
      plane.renderOrder = 1;
      scene.add(plane);
    };

    const brandImages: BrandImages = { ...cachedBrandImages };

    // 1. RIT Recruitment Poster (-1.28, 0, -0.42)
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 768;
    posterCanvas.height = 1060;
    const posterCtx = posterCanvas.getContext('2d')!;
    paintPosterCanvas(posterCtx, posterCanvas.width, posterCanvas.height, brandImages.awsWhite);

    const posterTex = track(new THREE.CanvasTexture(posterCanvas));
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.anisotropy = maxAnisotropy;

    const posterGroup = new THREE.Group();
    posterGroup.position.set(-1.28, 0, -0.42);
    posterGroup.rotation.y = 0.30;

    const posterFoot = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.08, 0.56)), navyTrimMat);
    posterFoot.position.set(0, 0.04, 0);
    posterFoot.castShadow = true;
    posterFoot.renderOrder = 2;

    const posterBackFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 2.08, 0.08)), darkPhoneMat);
    posterBackFrame.position.set(0, 1.12, 0);
    posterBackFrame.castShadow = true;
    posterBackFrame.renderOrder = 2;

    const posterFaceMat = track(
      new THREE.MeshBasicMaterial({
        map: posterTex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const posterFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.42, 1.96)), posterFaceMat);
    posterFace.position.set(0, 1.12, 0.042);
    posterFace.renderOrder = 3;

    posterGroup.add(posterFoot, posterBackFrame, posterFace);
    scene.add(posterGroup);
    addShadowPlane(-1.28, -0.42, 1.95, 1.25);

    // 2. Smartphone (0.28, 0, 0.45)
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.28, 0, 0.45);

    const phoneStand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.42, 0.04, 28)), navyTrimMat);
    phoneStand.position.set(0, 0.02, 0);
    phoneStand.receiveShadow = true;
    phoneStand.renderOrder = 2;

    const phonePivot = new THREE.Group();
    phonePivot.position.set(0, 0.04, 0);

    const phoneBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 1.62, 0.076)), darkPhoneMat);
    phoneBody.position.set(0, 0.85, 0);
    phoneBody.castShadow = true;
    phoneBody.renderOrder = 2;

    const phoneBezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.87, 1.65, 0.044)), metalMat);
    phoneBezel.position.set(0, 0.85, -0.006);
    phoneBezel.renderOrder = 2;

    const cameraBump = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.32, 0.03)), navyTrimMat);
    cameraBump.position.set(0.18, 1.43, -0.052);
    const lens1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 20)), metalMat);
    lens1.rotation.x = Math.PI / 2;
    lens1.position.set(0.11, 1.49, -0.064);
    const lens2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 20)), metalMat);
    lens2.rotation.x = Math.PI / 2;
    lens2.position.set(0.25, 1.37, -0.064);

    const phoneScreenCanvas = document.createElement('canvas');
    phoneScreenCanvas.width = 512;
    phoneScreenCanvas.height = 980;
    const phoneScreenCtx = phoneScreenCanvas.getContext('2d')!;
    paintPhoneScreenCanvas(phoneScreenCtx, 512, 980, timeRef.current, posterCanvas, brandImages);

    const phoneScreenTex = track(new THREE.CanvasTexture(phoneScreenCanvas));
    phoneScreenTex.colorSpace = THREE.SRGBColorSpace;
    phoneScreenTex.anisotropy = maxAnisotropy;

    const phoneScreenMat = track(
      new THREE.MeshBasicMaterial({
        map: phoneScreenTex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const phoneScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.77, 1.48)), phoneScreenMat);
    phoneScreen.position.set(0, 0.85, 0.040);
    phoneScreen.renderOrder = 3;

    phonePivot.add(phoneBody, phoneBezel, cameraBump, lens1, lens2, phoneScreen);
    phoneGroup.add(phoneStand, phonePivot);
    scene.add(phoneGroup);
    addShadowPlane(0.28, 0.45, 1.25, 1.05);

    // 3. Cloud host · Vercel (2.88, 0, -0.22)
    const hostGroup = new THREE.Group();
    hostGroup.position.set(2.88, 0, -0.22);
    hostGroup.rotation.y = -0.32;

    const hostBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.1, 1.0)), navyTrimMat);
    hostBase.position.set(0, 0.05, 0);
    hostBase.castShadow = true;
    hostBase.renderOrder = 2;

    const hostTower = new THREE.Mesh(track(new THREE.BoxGeometry(1.14, 1.24, 0.72)), darkPhoneMat);
    hostTower.position.set(0, 0.72, 0);
    hostTower.castShadow = true;
    hostTower.renderOrder = 2;

    const hostSignTex = track(
      createLabelTexture(
        384,
        150,
        (ctx, w, h) => {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, w - 4, h - 4);

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(w / 2, 20);
          ctx.lineTo(w / 2 + 24, 62);
          ctx.lineTo(w / 2 - 24, 62);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Cloud host · Vercel', w / 2, 114);
        },
        maxAnisotropy,
      ),
    );
    const hostSignMat = track(
      new THREE.MeshBasicMaterial({
        map: hostSignTex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const hostSign = new THREE.Mesh(track(new THREE.PlaneGeometry(0.98, 0.38)), hostSignMat);
    hostSign.position.set(0, 0.52, 0.362);
    hostSign.renderOrder = 3;

    const hostLed = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 20, 16)), hostLedMat);
    hostLed.position.set(0, 1.12, 0.366);
    hostLed.renderOrder = 4;

    const filesCardTex = track(
      createLabelTexture(
        384,
        128,
        (ctx, w, h) => {
          roundRectPath(ctx, 4, 4, w - 8, h - 8, 14);
          ctx.fillStyle = '#1E293B';
          ctx.fill();
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#FF9900';
          ctx.stroke();

          ctx.fillStyle = '#FF9900';
          ctx.fillRect(28, 30, 10, 68);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
          ctx.fillText('Homepage files', 56, 62);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 20px ui-monospace, monospace';
          ctx.fillText('HTML · CSS · JS', 56, 98);
        },
        maxAnisotropy,
      ),
    );
    const filesCardMat = track(
      new THREE.MeshBasicMaterial({ map: filesCardTex, transparent: true, opacity: 0.0 }),
    );
    const filesCardMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.16, 0.39)), filesCardMat);
    filesCardMesh.position.set(0.05, 1.68, 0.14);
    filesCardMesh.visible = false;
    filesCardMesh.renderOrder = 4;

    hostGroup.add(hostBase, hostTower, hostSign, hostLed, filesCardMesh);
    scene.add(hostGroup);
    addShadowPlane(2.88, -0.22, 1.85, 1.35);

    // 4. Route curve between phone and front face of Cloud host · Vercel (strictly in front of hostTower)
    const pathCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.46, 1.38, 0.48),
      new THREE.Vector3(1.64, 1.74, 0.34),
      new THREE.Vector3(2.68, 1.12, 0.16),
    );
    const pathTubeGeo = track(new THREE.TubeGeometry(pathCurve, 44, 0.02, 8, false));
    const pathTubeMat = track(
      new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.45 }),
    );
    const pathTube = new THREE.Mesh(pathTubeGeo, pathTubeMat);
    pathTube.renderOrder = 4;
    scene.add(pathTube);

    // Outbound Orange Pulse (HTTPS request / GET /)
    const outboundGroup = new THREE.Group();
    const outboundSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.135, 22, 18)), orangeGlowMat);
    const outboundRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.20, 0.026, 12, 32)), orangeGlowMat);
    outboundGroup.add(outboundSphere, outboundRing);
    outboundGroup.visible = false;
    outboundGroup.renderOrder = 6;
    scene.add(outboundGroup);

    const reqBadge = createSpriteBadge('HTTPS request', 'GET /', '#FF9900', '→', maxAnisotropy);
    track(reqBadge.texture);
    track(reqBadge.material);
    reqBadge.sprite.visible = false;
    scene.add(reqBadge.sprite);

    // Return Cool-White Pulse (Page files / 200 OK)
    const returnGroup = new THREE.Group();
    const returnCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.145, 0)), returnGlowMat);
    const returnRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.21, 0.026, 12, 32)), returnGlowMat);
    returnGroup.add(returnCore, returnRing);
    returnGroup.visible = false;
    returnGroup.renderOrder = 6;
    scene.add(returnGroup);

    const resBadge = createSpriteBadge('Page files', '200 OK', '#E2E8F0', '←', maxAnisotropy);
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

    function computeFramedCamera(t: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
      const cw = Math.max(container!.clientWidth, 300);
      const ch = Math.max(container!.clientHeight, 240);
      const aspect = cw / ch;
      const fovDeg = aspect < 1.45 ? 42 : 36;

      if (t < 1.55) {
        // Opening over-the-shoulder -> Dual scan angle
        const p = easeInOutCubic(t / 1.55);
        frameShot(
          _poseA,
          _targetA,
          [-0.56, 1.05, 0.0],
          [0.12, 0.14, 0.98],
          2.92,
          2.28,
          aspect,
          fovDeg,
          1.22,
        );
        frameShot(
          _poseB,
          _targetB,
          [-0.48, 1.04, 0.02],
          [0.44, 0.11, 0.89],
          2.55,
          2.26,
          aspect,
          fovDeg,
          1.22,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 3.05) {
        // Hold crisp Scan dual view (poster + phone camera screen + URL chip + tap)
        const p = easeInOutCubic((t - 1.55) / 1.5);
        frameShot(
          _poseA,
          _targetA,
          [-0.48, 1.04, 0.02],
          [0.44, 0.11, 0.89],
          2.55,
          2.26,
          aspect,
          fovDeg,
          1.22,
        );
        frameShot(
          _poseB,
          _targetB,
          [-0.40, 1.02, 0.06],
          [0.42, 0.10, 0.90],
          2.45,
          2.22,
          aspect,
          fovDeg,
          1.22,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 6.85) {
        // Smooth transition from scan view to Request overview (Phone + HTTPS pulse + Cloud host · Vercel)
        const p = easeInOutCubic(THREE.MathUtils.clamp((t - 3.05) / 1.65, 0, 1));
        frameShot(
          _poseA,
          _targetA,
          [-0.40, 1.02, 0.06],
          [0.42, 0.10, 0.90],
          2.45,
          2.22,
          aspect,
          fovDeg,
          1.22,
        );
        frameShot(
          _poseB,
          _targetB,
          [1.64, 1.05, 0.16],
          [-0.04, 0.15, 0.988],
          3.96,
          2.36,
          aspect,
          fovDeg,
          1.28,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else if (t < 9.1) {
        // Track return pulse smoothly back to front-on phone
        const p = easeInOutCubic((t - 6.85) / 2.25);
        frameShot(
          _poseA,
          _targetA,
          [1.64, 1.05, 0.16],
          [-0.04, 0.15, 0.988],
          3.96,
          2.36,
          aspect,
          fovDeg,
          1.28,
        );
        frameShot(
          _poseB,
          _targetB,
          [0.28, 0.87, 0.45],
          [0.0, 0.04, 1.0],
          1.25,
          1.86,
          aspect,
          fovDeg,
          1.26,
        );
        outPos.lerpVectors(_poseA, _poseB, p);
        outTarget.lerpVectors(_targetA, _targetB, p);
      } else {
        // Steady front-on phone reveal & hold
        frameShot(
          outPos,
          outTarget,
          [0.28, 0.87, 0.45],
          [0.0, 0.04, 1.0],
          1.25,
          1.86,
          aspect,
          fovDeg,
          1.26,
        );
      }
    }

    function applyTimelinePose(t: number, dt: number, snapCamera: boolean) {
      const clampedT = THREE.MathUtils.clamp(t, 0, DEMO_DURATION_SEC);
      const cw = Math.max(container!.clientWidth, 300);
      const ch = Math.max(container!.clientHeight, 240);
      const isNarrow = cw / ch < 1.45;

      // Update dynamic phone screen texture when time moves
      const phoneKey = clampedT.toFixed(2);
      if (phoneKey !== lastRenderedPhoneKey) {
        paintPhoneScreenCanvas(
          phoneScreenCtx,
          phoneScreenCanvas.width,
          phoneScreenCanvas.height,
          clampedT,
          posterCanvas,
          brandImages,
        );
        phoneScreenTex.needsUpdate = true;
        lastRenderedPhoneKey = phoneKey;
      }

      // Phone orientation
      let targetYaw = 0.42;
      if (clampedT < 1.55) {
        const orbitAlpha = easeInOutCubic(clampedT / 1.55);
        targetYaw = THREE.MathUtils.lerp(1.32, 0.42, orbitAlpha);
      } else if (clampedT >= 7.0) {
        const frontAlpha = easeInOutCubic(THREE.MathUtils.clamp((clampedT - 7.0) / 1.9, 0, 1));
        targetYaw = THREE.MathUtils.lerp(0.42, 0.0, frontAlpha);
      }
      phonePivot.rotation.y = snapCamera
        ? targetYaw
        : THREE.MathUtils.damp(phonePivot.rotation.y, targetYaw, 6.5, dt);

      pathTubeMat.opacity = clampedT >= 2.95 && clampedT <= 9.1 ? 0.72 : 0.22;

      // Outbound Orange Pulse (3.1s -> 5.65s)
      if (clampedT >= 3.1 && clampedT <= 5.65) {
        const u = easeInOutCubic((clampedT - 3.1) / 2.55);
        outboundGroup.visible = true;
        pathCurve.getPoint(u, outboundGroup.position);
        outboundRing.rotation.y = u * Math.PI * 2;
        outboundRing.rotation.x = 0.35;

        reqBadge.sprite.visible = true;
        reqBadge.sprite.position.copy(outboundGroup.position);
        reqBadge.sprite.position.x = THREE.MathUtils.clamp(outboundGroup.position.x, 0.85, 1.72);
        reqBadge.sprite.position.y += isNarrow ? 0.36 : 0.34;
        const badgeW = isNarrow ? 1.54 : 1.38;
        reqBadge.sprite.scale.set(badgeW, badgeW * (144 / 512), 1);
      } else {
        outboundGroup.visible = false;
        reqBadge.sprite.visible = false;
      }

      // Host indicator & "Homepage files" card light up right when pulse arrives (5.65s)
      if (clampedT >= 5.65 && clampedT <= 9.0) {
        const litAlpha = easeOutCubic(THREE.MathUtils.clamp((clampedT - 5.65) / 0.35, 0, 1));
        const fadeOut = clampedT > 8.4 ? 1 - (clampedT - 8.4) / 0.6 : 1;
        const intensity = litAlpha * fadeOut;
        hostLedMat.emissiveIntensity = THREE.MathUtils.lerp(0.05, 1.5, intensity);
        hostLedMat.color.setHex(intensity > 0.2 ? 0xff9900 : 0x334155);
        filesCardMesh.visible = intensity > 0.02;
        filesCardMat.opacity = intensity;
        filesCardMesh.position.y = THREE.MathUtils.lerp(1.62, 1.70, intensity);
      } else {
        hostLedMat.emissiveIntensity = 0.0;
        hostLedMat.color.setHex(0x334155);
        filesCardMesh.visible = false;
        filesCardMat.opacity = 0.0;
        filesCardMesh.position.y = 1.62;
      }

      // Return Cool-White Pulse (6.85s -> 8.85s)
      if (clampedT >= 6.85 && clampedT <= 8.85) {
        const u = 1 - easeInOutCubic((clampedT - 6.85) / 2.0);
        returnGroup.visible = true;
        pathCurve.getPoint(u, returnGroup.position);
        returnCore.rotation.y = u * Math.PI * 3;
        returnRing.rotation.x = 0.35;

        resBadge.sprite.visible = true;
        resBadge.sprite.position.copy(returnGroup.position);
        resBadge.sprite.position.x = THREE.MathUtils.clamp(returnGroup.position.x, 0.85, 1.58);
        resBadge.sprite.position.y += isNarrow ? 0.36 : 0.34;
        const badgeW = isNarrow ? 1.50 : 1.32;
        resBadge.sprite.scale.set(badgeW, badgeW * (144 / 512), 1);
      } else {
        returnGroup.visible = false;
        resBadge.sprite.visible = false;
      }

      computeFramedCamera(clampedT, _camPos, _camTarget);

      if (snapCamera) {
        camera.position.copy(_camPos);
        _lookCurrent.copy(_camTarget);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 6.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 6.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 6.2, dt);
        _lookCurrent.x = THREE.MathUtils.damp(_lookCurrent.x, _camTarget.x, 6.2, dt);
        _lookCurrent.y = THREE.MathUtils.damp(_lookCurrent.y, _camTarget.y, 6.2, dt);
        _lookCurrent.z = THREE.MathUtils.damp(_lookCurrent.z, _camTarget.z, 6.2, dt);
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
            timerId = window.setTimeout(poll, 4);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 8);
          }
        };
        timerId = window.setTimeout(poll, 4);
      } else {
        timerId = window.setTimeout(cb, 8);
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

    function tick() {
      if (disposed) return;
      if (!isPlayingRef.current || !isVisibleRef.current || document.hidden) {
        return;
      }

      const now = performance.now();
      const maxDt = isSoftwareGl ? 0.25 : 0.1;
      const dt = Math.min(Math.max((now - lastNow) / 1000, 0.001), maxDt);
      lastNow = now;

      let nextT = timeRef.current + dt;
      if (nextT >= DEMO_DURATION_SEC) {
        nextT = DEMO_DURATION_SEC;
        timeRef.current = nextT;
        applyTimelinePose(nextT, dt, false);
        renderer.render(scene, camera);
        callbacksRef.current.onTimeChange(nextT);
        callbacksRef.current.onPlaybackComplete();
        return;
      }

      timeRef.current = nextT;
      applyTimelinePose(nextT, dt, false);
      renderer.render(scene, camera);

      const chapter = getChapterIndexForTime(nextT);
      if (now - lastUiSyncMs >= 45 || chapter !== lastReportedChapter) {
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

    // Load approved brand images once and update poster/screen cleanly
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

    // Draw initial frame synchronously so canvas is never blank
    renderImmediate(true);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = entry ? entry.isIntersecting : true;
        isVisibleRef.current = visible;
        if (!visible) {
          cancelScheduledWork();
          return;
        }
        if (isPlayingRef.current) {
          lastNow = performance.now();
          cancelScheduledWork();
          tick();
        } else {
          requestRender(true);
        }
      },
      { threshold: 0.08 },
    );
    io.observe(container);

    const onVisibilityChange = () => {
      if (!document.hidden && isPlayingRef.current && isVisibleRef.current) {
        lastNow = performance.now();
        cancelScheduledWork();
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const syncStageSize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 240);
      const aspect = w / h;
      const nextFov = aspect < 1.45 ? 42 : 36;
      const dprLimit = isSoftwareGl ? 1 : w < 640 ? 1.5 : 2;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprLimit));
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
      }
      cancelScheduledWork();
      if (isPlayingRef.current && isVisibleRef.current && !document.hidden) {
        lastNow = performance.now();
        if (didSeek) {
          renderImmediate(true);
        }
        tick();
      } else if (isVisibleRef.current) {
        requestRender(didSeek);
      }
    };
    container.addEventListener('demo-sync', onSyncEvent);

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

  // IMPORTANT: Trigger sync ONLY on play/pause or explicit seek/replay, NEVER on time readout updates.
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
      aria-label="3D walkthrough illustration showing a phone scanning the RIT poster QR, requesting the homepage from Vercel, and rendering this recruitment page"
    />
  );
}
