import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const DEMO_DURATION_SEC = 13.5;

export interface QrWalkthroughSceneProps {
  currentTime: number;
  isPlaying: boolean;
  onTimeChange: (nextTime: number) => void;
  onPlaybackComplete: () => void;
  onWebglUnavailable: () => void;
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

function createPosterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 700;
  const ctx = canvas.getContext('2d')!;

  // White card background with navy top band
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 700);

  ctx.fillStyle = '#161D26';
  ctx.fillRect(0, 0, 512, 190);

  // Orange accent bar
  ctx.fillStyle = '#FF9900';
  ctx.fillRect(36, 40, 84, 8);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('AWS Student', 36, 94);
  ctx.fillText('Builder Group', 36, 130);

  ctx.fillStyle = '#FF9900';
  ctx.font = '600 18px monospace';
  ctx.fillText('RIT · CAMPUS POSTER', 36, 165);

  ctx.fillStyle = '#161D26';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Build with AWS at RIT.', 36, 244);

  ctx.fillStyle = '#475569';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Scan to open recruitment page', 36, 280);

  // Non-scannable illustrative QR grid (intentionally simplified 5x5 block motif)
  const qrX = 126;
  const qrY = 324;
  const qrSize = 260;
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.fillRect(qrX, qrY, qrSize, qrSize);
  ctx.strokeRect(qrX, qrY, qrSize, qrSize);

  const cell = 36;
  const pad = 22;
  const pattern = [
    [1, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 0, 1],
    [0, 0, 1, 1, 0, 0],
    [1, 0, 1, 0, 1, 0],
    [1, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1, 1],
  ];
  ctx.fillStyle = '#161D26';
  for (let r = 0; r < pattern.length; r++) {
    for (let c = 0; c < pattern[r].length; c++) {
      if (pattern[r][c]) {
        ctx.fillRect(qrX + pad + c * cell, qrY + pad + r * cell, cell - 6, cell - 6);
      }
    }
  }
  // Orange center mark so it clearly reads as an illustration
  ctx.fillStyle = '#FF9900';
  ctx.fillRect(qrX + pad + 2 * cell, qrY + pad + 2 * cell, cell - 6, cell - 6);

  ctx.fillStyle = '#64748B';
  ctx.font = '16px monospace';
  ctx.fillText('ILLUSTRATIVE QR', 175, 626);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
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
  grad.addColorStop(0, 'rgba(22, 29, 38, 0.28)');
  grad.addColorStop(0.6, 'rgba(22, 29, 38, 0.10)');
  grad.addColorStop(1, 'rgba(22, 29, 38, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reusable math helpers outside render loop
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(0, 0.85, 0);

export default function QrWalkthroughScene({
  currentTime,
  isPlaying,
  onTimeChange,
  onPlaybackComplete,
  onWebglUnavailable,
}: QrWalkthroughSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const timeRef = useRef(currentTime);
  const isPlayingRef = useRef(isPlaying);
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

  useEffect(() => {
    timeRef.current = currentTime;
  }, [currentTime]);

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
    const isMobile = window.innerWidth < 768;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f6f9);
    scene.fog = new THREE.Fog(0xf4f6f9, 12, 24);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(-0.2, 2.25, 6.4);
    camera.lookAt(_lookCurrent);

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
    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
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

    // Studio environment map for crisp metallic and matte highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0xeef4ff, 0xd8dee9, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.55);
    keyLight.position.set(4.5, 7.5, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.75);
    rimLight.position.set(-5.0, 4.0, -4.5);
    scene.add(rimLight);

    // Shared materials (varied roughness & metalness)
    const disposables: Array<{ dispose: () => void }> = [envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const plinthMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.04 }),
    );
    const plinthTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.15 }),
    );
    const navyMat = track(
      new THREE.MeshStandardMaterial({ color: 0x161d26, roughness: 0.42, metalness: 0.25 }),
    );
    const metalRimMat = track(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.24, metalness: 0.85 }),
    );
    const orangeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff9900,
        roughness: 0.32,
        metalness: 0.12,
        emissive: 0xff9900,
        emissiveIntensity: 0.14,
      }),
    );
    const screenBaseMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.05 }),
    );
    const cloudCanopyMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, metalness: 0.05 }),
    );

    const contactShadowTex = track(createContactShadowTexture());
    const contactShadowMat = track(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );

    // 1. White Display Plinth (grounded at y = 0 top surface)
    const plinthGroup = new THREE.Group();
    const plinthTop = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.24, 3.2)), plinthMat);
    plinthTop.position.set(0, -0.12, 0);
    plinthTop.receiveShadow = true;
    const plinthBase = new THREE.Mesh(track(new THREE.BoxGeometry(7.4, 0.12, 3.4)), plinthTrimMat);
    plinthBase.position.set(0, -0.3, 0);
    plinthBase.receiveShadow = true;
    plinthGroup.add(plinthTop, plinthBase);
    scene.add(plinthGroup);

    const addShadowPlane = (x: number, z: number, sx: number, sz: number) => {
      const plane = new THREE.Mesh(track(new THREE.PlaneGeometry(sx, sz)), contactShadowMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(x, 0.004, z);
      scene.add(plane);
    };

    // 2. RIT Sample Poster (x = -2.35)
    const posterGroup = new THREE.Group();
    posterGroup.position.set(-2.35, 0, 0.05);
    posterGroup.rotation.y = 0.28;

    const standFoot = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.08, 0.65)), navyMat);
    standFoot.position.set(0, 0.04, 0);
    standFoot.castShadow = true;
    const standStrut = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.9, 0.14)), metalRimMat);
    standStrut.position.set(0, 0.55, -0.18);
    standStrut.rotation.x = 0.22;

    const posterFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 1.76, 0.08)), navyMat);
    posterFrame.position.set(0, 1.0, 0);
    posterFrame.castShadow = true;

    const posterTex = track(createPosterTexture(maxAnisotropy));
    const posterFaceMat = track(
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.65, metalness: 0.0 }),
    );
    const posterFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.18, 1.62)), posterFaceMat);
    posterFace.position.set(0, 1.0, 0.043);

    // 4 orange scan brackets around QR region
    const bracketGroup = new THREE.Group();
    bracketGroup.position.set(0, 0.8, 0.052);
    const bracketGeo = track(new THREE.BoxGeometry(0.14, 0.032, 0.02));
    const bracketVertGeo = track(new THREE.BoxGeometry(0.032, 0.14, 0.02));
    const corners: Array<[number, number, number, number]> = [
      [-0.28, 0.28, 1, -1],
      [0.28, 0.28, -1, -1],
      [-0.28, -0.28, 1, 1],
      [0.28, -0.28, -1, 1],
    ];
    const bracketParts: THREE.Group[] = [];
    corners.forEach(([cx, cy, sx, sy]) => {
      const cg = new THREE.Group();
      const hBar = new THREE.Mesh(bracketGeo, orangeMat);
      hBar.position.set(sx * 0.054, 0, 0);
      const vBar = new THREE.Mesh(bracketVertGeo, orangeMat);
      vBar.position.set(0, sy * 0.054, 0);
      cg.add(hBar, vBar);
      cg.position.set(cx, cy, 0);
      cg.userData = { baseX: cx, baseY: cy };
      bracketGroup.add(cg);
      bracketParts.push(cg);
    });

    posterGroup.add(standFoot, standStrut, posterFrame, posterFace, bracketGroup);
    scene.add(posterGroup);
    addShadowPlane(-2.35, 0.05, 1.7, 1.2);

    // 3. Smartphone (x = -0.35)
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(-0.35, 0, 0.25);

    const phoneDock = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 24)), plinthTrimMat);
    phoneDock.position.set(0, 0.03, 0);

    const phonePivot = new THREE.Group();
    phonePivot.position.set(0, 0.06, 0);

    const phoneBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 1.56, 0.08)), navyMat);
    phoneBody.position.set(0, 0.84, 0);
    phoneBody.castShadow = true;

    const phoneRim = new THREE.Mesh(track(new THREE.BoxGeometry(0.87, 1.59, 0.05)), metalRimMat);
    phoneRim.position.set(0, 0.84, 0);

    const cameraBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.12, 0.02)), metalRimMat);
    cameraBar.position.set(0.16, 1.44, -0.048);

    const screenBase = new THREE.Mesh(track(new THREE.PlaneGeometry(0.76, 1.44)), screenBaseMat);
    screenBase.position.set(0, 0.84, 0.042);

    // Browser bar inside phone
    const urlBarTex = track(
      createLabelTexture(
        256,
        44,
        (ctx, w, h) => {
          ctx.fillStyle = '#F1F5F9';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 3;
          ctx.strokeRect(2, 2, w - 4, h - 4);
          ctx.fillStyle = '#161D26';
          ctx.font = 'bold 18px monospace';
          ctx.fillText('rit-cloud.page/', 18, 28);
        },
        maxAnisotropy,
      ),
    );
    const urlBarMat = track(
      new THREE.MeshBasicMaterial({ map: urlBarTex, transparent: true, opacity: 0.25 }),
    );
    const urlBarMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.11)), urlBarMat);
    urlBarMesh.position.set(0, 1.46, 0.045);

    // Three clean miniature page layers that snap onto the phone screen
    const layer1Tex = track(
      createLabelTexture(
        256,
        56,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(0, h - 3, w, 3);
          ctx.fillStyle = '#161D26';
          ctx.font = 'bold 14px system-ui, sans-serif';
          ctx.fillText('AWS Student Builder', 10, 34);
          ctx.fillStyle = '#FF9900';
          ctx.fillRect(184, 14, 62, 26);
          ctx.fillStyle = '#161D26';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.fillText('Register', 190, 31);
        },
        maxAnisotropy,
      ),
    );
    const layer2Tex = track(
      createLabelTexture(
        256,
        150,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#64748B';
          ctx.font = '600 12px system-ui, sans-serif';
          ctx.fillText('Student-led at RIT', 14, 24);
          ctx.fillStyle = '#161D26';
          ctx.font = 'bold 26px system-ui, sans-serif';
          ctx.fillText('Build with AWS', 14, 62);
          ctx.fillText('at RIT.', 14, 92);
          ctx.fillStyle = '#475569';
          ctx.font = '14px system-ui, sans-serif';
          ctx.fillText('Beginners welcome.', 14, 126);
        },
        maxAnisotropy,
      ),
    );
    const layer3Tex = track(
      createLabelTexture(
        256,
        88,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#FF9900';
          ctx.fillRect(14, 14, 140, 44);
          ctx.fillStyle = '#161D26';
          ctx.font = 'bold 20px system-ui, sans-serif';
          ctx.fillText('Register', 44, 43);
        },
        maxAnisotropy,
      ),
    );

    const layer1Mat = track(new THREE.MeshBasicMaterial({ map: layer1Tex, transparent: true, opacity: 0 }));
    const layer2Mat = track(new THREE.MeshBasicMaterial({ map: layer2Tex, transparent: true, opacity: 0 }));
    const layer3Mat = track(new THREE.MeshBasicMaterial({ map: layer3Tex, transparent: true, opacity: 0 }));

    const layer1Mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.15)), layer1Mat);
    const layer2Mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.42)), layer2Mat);
    const layer3Mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.25)), layer3Mat);

    layer1Mesh.position.set(0, 1.30, 0.048);
    layer2Mesh.position.set(0, 0.99, 0.048);
    layer3Mesh.position.set(0, 0.62, 0.048);

    phonePivot.add(
      phoneBody,
      phoneRim,
      cameraBar,
      screenBase,
      urlBarMesh,
      layer1Mesh,
      layer2Mesh,
      layer3Mesh,
    );
    phoneGroup.add(phoneDock, phonePivot);
    scene.add(phoneGroup);
    addShadowPlane(-0.35, 0.25, 1.3, 1.0);

    // 4. Simplified Generic Cloud Host (x = 2.35)
    const hostGroup = new THREE.Group();
    hostGroup.position.set(2.35, 0, -0.05);
    hostGroup.rotation.y = -0.25;

    const hostBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.12, 1.0)), plinthTrimMat);
    hostBase.position.set(0, 0.06, 0);
    hostBase.castShadow = true;

    const serverTower = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 1.05, 0.72)), navyMat);
    serverTower.position.set(0, 0.64, 0);
    serverTower.castShadow = true;

    const serverAccent = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.05, 0.03)), orangeMat);
    serverAccent.position.set(0, 0.94, 0.365);

    const serverLouver1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.06, 0.03)), metalRimMat);
    serverLouver1.position.set(0, 0.76, 0.365);
    const serverLouver2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.06, 0.03)), metalRimMat);
    serverLouver2.position.set(0, 0.62, 0.365);

    // Low-poly cloud canopy atop host
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(0, 1.48, 0);
    const puff1 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.28, 1)), cloudCanopyMat);
    puff1.position.set(0, 0.06, 0);
    const puff2 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.21, 1)), cloudCanopyMat);
    puff2.position.set(-0.24, -0.02, 0.02);
    const puff3 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.22, 1)), cloudCanopyMat);
    puff3.position.set(0.25, -0.01, -0.02);
    puff1.castShadow = true;
    cloudGroup.add(puff1, puff2, puff3);

    const hostSignTex = track(
      createLabelTexture(
        256,
        72,
        (ctx, w, h) => {
          ctx.fillStyle = '#161D26';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, w - 4, h - 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 28px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Cloud host', w / 2, 46);
        },
        maxAnisotropy,
      ),
    );
    const hostSignMat = track(new THREE.MeshBasicMaterial({ map: hostSignTex }));
    const hostSign = new THREE.Mesh(track(new THREE.PlaneGeometry(0.84, 0.24)), hostSignMat);
    hostSign.position.set(0, 0.32, 0.365);

    hostGroup.add(hostBase, serverTower, serverAccent, serverLouver1, serverLouver2, cloudGroup, hostSign);
    scene.add(hostGroup);
    addShadowPlane(2.35, -0.05, 1.8, 1.4);

    // 5. URL Ticket (lifts from QR to phone browser bar in 0–3s)
    const ticketTex = track(
      createLabelTexture(
        256,
        72,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#FF9900';
          ctx.lineWidth = 6;
          ctx.strokeRect(3, 3, w - 6, h - 6);
          ctx.fillStyle = '#161D26';
          ctx.font = 'bold 22px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('rit-cloud.page/', w / 2, 44);
        },
        maxAnisotropy,
      ),
    );
    const ticketMat = track(new THREE.MeshBasicMaterial({ map: ticketTex, side: THREE.DoubleSide, transparent: true }));
    const urlTicket = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.19)), ticketMat);
    urlTicket.visible = false;
    scene.add(urlTicket);

    // 6. Orange Request/Response Packet
    const packetMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.14, 0.14)), orangeMat);
    packetMesh.visible = false;
    packetMesh.castShadow = true;
    scene.add(packetMesh);

    // Subtle arc guide line from phone to cloud host
    const pathCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.15, 1.45, 0.25),
      new THREE.Vector3(1.05, 2.25, 0.1),
      new THREE.Vector3(2.25, 1.35, 0.05),
    );
    const pathPoints = pathCurve.getPoints(32);
    const pathGeo = track(new THREE.BufferGeometry().setFromPoints(pathPoints));
    const pathMat = track(
      new THREE.LineDashedMaterial({ color: 0x94a3b8, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.55 }),
    );
    const pathLine = new THREE.Line(pathGeo, pathMat);
    pathLine.computeLineDistances();
    scene.add(pathLine);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Apply timeline pose at time t (0..13.5s) with exponential damping
    function applyTimelinePose(t: number, dt: number, snapCamera: boolean) {
      const clampedT = THREE.MathUtils.clamp(t, 0, DEMO_DURATION_SEC);

      // Step 1 (0 - 3.0s): Phone swings toward poster, brackets lock, URL ticket docks
      let targetPhoneYaw = 0.05;
      if (clampedT < 3.0) {
        const swingIn = easeInOutCubic(Math.min(clampedT / 1.1, 1));
        const swingBack = clampedT > 2.4 ? easeInOutCubic((clampedT - 2.4) / 0.6) : 0;
        targetPhoneYaw = THREE.MathUtils.lerp(-0.15, -0.92, swingIn);
        targetPhoneYaw = THREE.MathUtils.lerp(targetPhoneYaw, 0.12, swingBack);
      } else if (clampedT < 7.0) {
        targetPhoneYaw = 0.14;
      } else {
        const settle = easeInOutCubic(Math.min((clampedT - 7.0) / 1.4, 1));
        targetPhoneYaw = THREE.MathUtils.lerp(0.14, 0.0, settle);
      }
      phonePivot.rotation.y = snapCamera
        ? targetPhoneYaw
        : THREE.MathUtils.damp(phonePivot.rotation.y, targetPhoneYaw, 7, dt);

      // Scan brackets tighten on QR from 0.8s -> 1.8s
      const lockAlpha = clampedT < 3.2 ? easeOutCubic(THREE.MathUtils.clamp((clampedT - 0.6) / 0.9, 0, 1)) : 0;
      const bracketScale = THREE.MathUtils.lerp(1.45, 1.0, lockAlpha);
      bracketParts.forEach((cg) => {
        cg.position.x = cg.userData.baseX * bracketScale;
        cg.position.y = cg.userData.baseY * bracketScale;
      });
      bracketGroup.visible = clampedT < 3.2;

      // URL ticket moves from poster QR (-2.2, 0.85, 0.15) to phone bar (-0.35, 1.52, 0.35) during 1.4s -> 2.8s
      if (clampedT >= 1.3 && clampedT <= 2.95) {
        const u = easeInOutCubic((clampedT - 1.3) / 1.5);
        urlTicket.visible = true;
        urlTicket.position.x = THREE.MathUtils.lerp(-2.22, -0.35, u);
        urlTicket.position.y = THREE.MathUtils.lerp(0.86, 1.52, u) + Math.sin(u * Math.PI) * 0.55;
        urlTicket.position.z = THREE.MathUtils.lerp(0.18, 0.34, u);
        urlTicket.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.72, u));
        ticketMat.opacity = u > 0.88 ? THREE.MathUtils.lerp(1, 0, (u - 0.88) / 0.12) : 1;
      } else {
        urlTicket.visible = false;
      }

      urlBarMat.opacity = clampedT >= 2.65 ? 1.0 : 0.25;

      // Step 2 (3.2 - 6.8s): Request packet phone -> Cloud host
      // Step 3 (7.0 - 9.2s): Response packet Cloud host -> phone
      if (clampedT >= 3.2 && clampedT <= 6.8) {
        const u = easeInOutCubic((clampedT - 3.2) / 3.6);
        packetMesh.visible = true;
        pathCurve.getPoint(u, packetMesh.position);
        packetMesh.rotation.y = u * Math.PI * 2;
      } else if (clampedT >= 7.0 && clampedT <= 9.2) {
        const u = 1 - easeInOutCubic((clampedT - 7.0) / 2.2);
        packetMesh.visible = true;
        pathCurve.getPoint(u, packetMesh.position);
        packetMesh.rotation.y = u * Math.PI * 2;
      } else {
        packetMesh.visible = false;
      }

      // Path guide visibility
      pathMat.opacity = clampedT >= 3.0 && clampedT <= 9.6 ? 0.65 : 0.18;

      // Step 3 (9.0 - 10.6s): Three page layers snap together onto phone screen; hold until 13.5s
      const l1 = easeOutCubic(THREE.MathUtils.clamp((clampedT - 9.0) / 0.55, 0, 1));
      const l2 = easeOutCubic(THREE.MathUtils.clamp((clampedT - 9.35) / 0.6, 0, 1));
      const l3 = easeOutCubic(THREE.MathUtils.clamp((clampedT - 9.7) / 0.65, 0, 1));

      layer1Mat.opacity = l1;
      layer1Mesh.position.z = THREE.MathUtils.lerp(0.28, 0.048, l1);
      layer2Mat.opacity = l2;
      layer2Mesh.position.z = THREE.MathUtils.lerp(0.36, 0.048, l2);
      layer3Mat.opacity = l3;
      layer3Mesh.position.z = THREE.MathUtils.lerp(0.44, 0.048, l3);

      // Smooth 1-shot camera choreography across the 3 phases
      if (clampedT < 3.0) {
        const p = easeInOutCubic(clampedT / 3.0);
        _camPos.set(
          THREE.MathUtils.lerp(-1.35, -1.1, p),
          THREE.MathUtils.lerp(1.95, 2.05, p),
          THREE.MathUtils.lerp(5.2, 5.4, p),
        );
        _camTarget.set(
          THREE.MathUtils.lerp(-1.35, -1.15, p),
          1.0,
          0.1,
        );
      } else if (clampedT < 7.2) {
        const p = easeInOutCubic((clampedT - 3.0) / 4.2);
        _camPos.set(
          THREE.MathUtils.lerp(-1.1, 1.05, p),
          THREE.MathUtils.lerp(2.05, 2.35, p),
          THREE.MathUtils.lerp(5.4, 6.2, p),
        );
        _camTarget.set(
          THREE.MathUtils.lerp(-1.15, 1.0, p),
          0.95,
          0.05,
        );
      } else {
        const p = easeInOutCubic(Math.min((clampedT - 7.2) / 2.6, 1));
        _camPos.set(
          THREE.MathUtils.lerp(1.05, -0.35, p),
          THREE.MathUtils.lerp(2.35, 1.52, p),
          THREE.MathUtils.lerp(6.2, 3.78, p),
        );
        _camTarget.set(
          THREE.MathUtils.lerp(1.0, -0.35, p),
          THREE.MathUtils.lerp(0.95, 0.92, p),
          THREE.MathUtils.lerp(0.05, 0.25, p),
        );
      }

      if (snapCamera) {
        camera.position.copy(_camPos);
        _lookCurrent.copy(_camTarget);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 4.5, dt);
        _lookCurrent.x = THREE.MathUtils.damp(_lookCurrent.x, _camTarget.x, 4.5, dt);
        _lookCurrent.y = THREE.MathUtils.damp(_lookCurrent.y, _camTarget.y, 4.5, dt);
        _lookCurrent.z = THREE.MathUtils.damp(_lookCurrent.z, _camTarget.z, 4.5, dt);
      }
      camera.lookAt(_lookCurrent);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastNow = performance.now();
    let disposed = false;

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
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender(snap = false) {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        applyTimelinePose(timeRef.current, 0.016, snap);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender(false);
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function tick() {
      if (disposed) return;
      if (!isPlayingRef.current || !isVisibleRef.current || document.hidden) {
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.1);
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
      callbacksRef.current.onTimeChange(nextT);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Initial render at t=0
    applyTimelinePose(timeRef.current, 0.016, true);
    requestRender(true);

    // Pause when offscreen
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisibleRef.current = entry ? entry.isIntersecting : true;
        if (isVisibleRef.current && isPlayingRef.current) {
          lastNow = performance.now();
          tick();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(container);

    const onVisibilityChange = () => {
      if (!document.hidden && isPlayingRef.current && isVisibleRef.current) {
        lastNow = performance.now();
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender(true);
    };
    window.addEventListener('resize', handleResize);

    // Expose imperative trigger via custom event on container for play/seek sync
    const onSyncEvent = () => {
      if (isPlayingRef.current && isVisibleRef.current && !document.hidden) {
        lastNow = performance.now();
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        tick();
      } else {
        requestRender(true);
      }
    };
    container.addEventListener('demo-sync', onSyncEvent);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('demo-sync', onSyncEvent);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Trigger render/play whenever React props change
  useEffect(() => {
    const container = mountRef.current;
    if (container) {
      container.dispatchEvent(new CustomEvent('demo-sync'));
    }
  }, [isPlaying, currentTime]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative select-none"
      aria-label="3D illustration showing a phone scanning the RIT poster QR, requesting the page from a Cloud host, and rendering this recruitment page"
    />
  );
}
