import {
  DEMO_CHAPTERS,
  DISPLAY_HOST,
  getPosterQrMatrix,
} from '../lib/posterQr';

export interface StaticQrStoryProps {
  mode: 'animated' | 'reduced-motion' | 'opening-still';
  currentTime: number;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function easeInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOut(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function quadPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
): [number, number] {
  const u = clamp01(t);
  const inv = 1 - u;
  return [
    inv * inv * p0[0] + 2 * inv * u * p1[0] + u * u * p2[0],
    inv * inv * p0[1] + 2 * inv * u * p1[1] + u * u * p2[1],
  ];
}

function RealQrSvg({
  x,
  y,
  size,
}: {
  x: number;
  y: number;
  size: number;
}) {
  const qr = getPosterQrMatrix();
  const scale = size / qr.totalModules;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={0} y={0} width={size} height={size} rx={3} fill="#FFFFFF" />
      <g transform={`scale(${scale})`}>
        <path d={qr.svgPathData} fill="#161D26" />
      </g>
    </g>
  );
}

/**
 * Lightweight opening still shown on first load before Play is tapped (zero Three.js cost).
 * Uses dedicated portrait framing on mobile (<640px) and landscape framing on sm+ so the
 * handoff into Three.js frame 0 stays seamless with zero layout jump.
 */
function OpeningStillSvg() {
  return (
    <>
      {/* Portrait-framed opening still for mobile screens (360px / 390px) */}
      <svg
        viewBox="0 0 360 440"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block sm:hidden"
        role="img"
        aria-label="Opening frame showing a smartphone aimed at the AWS Student Builder Group at RIT recruitment poster with its QR code visible in the viewfinder"
      >
        <defs>
          <radialGradient id="still-p-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#070B11" stopOpacity="0.72" />
            <stop offset="65%" stopColor="#070B11" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#070B11" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="360" height="440" fill="#161D26" />
        <g stroke="#2B394D" strokeWidth="1" opacity="0.22">
          <line x1="0" y1="354" x2="360" y2="354" />
          <line x1="0" y1="392" x2="360" y2="392" />
          <line x1="90" y1="320" x2="20" y2="440" />
          <line x1="180" y1="320" x2="180" y2="440" />
          <line x1="270" y1="320" x2="340" y2="440" />
        </g>

        <ellipse cx="186" cy="402" rx="108" ry="15" fill="url(#still-p-shadow)" />

        {/* RIT poster positioned behind phone's upper-left shoulder */}
        <g transform="translate(12, 54)">
          <rect x="0" y="0" width="166" height="252" rx="6" fill="#1F2A38" stroke="#334155" strokeWidth="1.8" />
          <rect x="7" y="7" width="152" height="238" rx="3" fill="#FFFFFF" />
          <rect x="7" y="7" width="152" height="58" rx="3" fill="#161D26" />
          <rect x="7" y="62" width="152" height="3.5" fill="#FF9900" />
          <text x="16" y="24" fill="#FF9900" fontSize="6.8" fontWeight="700" fontFamily="ui-monospace, monospace">
            RIT · RECRUITMENT
          </text>
          <text x="16" y="40" fill="#FFFFFF" fontSize="10.2" fontWeight="700" fontFamily="system-ui, sans-serif">
            AWS Student Builder
          </text>
          <text x="16" y="54" fill="#CBD5E1" fontSize="7.4" fontFamily="system-ui, sans-serif">
            Rajarambapu Institute
          </text>
          <text x="16" y="84" fill="#161D26" fontSize="11.2" fontWeight="800" fontFamily="system-ui, sans-serif">
            Build with AWS at RIT.
          </text>
          <RealQrSvg x={34} y={96} size={98} />
          <text x="83" y="214" textAnchor="middle" fill="#161D26" fontSize="7.4" fontWeight="700" fontFamily="ui-monospace, monospace">
            {DISPLAY_HOST}
          </text>
        </g>

        {/* Smartphone filling foreground portrait frame */}
        <g transform="translate(110, 42)">
          <rect x="-2" y="-2" width="186" height="356" rx="24" fill="none" stroke="#93C5FD" strokeOpacity="0.28" strokeWidth="2" />
          <rect x="0" y="0" width="182" height="352" rx="22" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
          <rect x="10" y="12" width="162" height="328" rx="14" fill="#0B1119" />

          <text x="22" y="34" fill="#94A3B8" fontSize="8" fontWeight="700" fontFamily="ui-monospace, monospace">
            CAMERA
          </text>
          <rect x="72" y="22" width="38" height="7" rx="3.5" fill="#1E293B" />

          {/* Live poster inside viewfinder */}
          <rect x="18" y="44" width="146" height="238" rx="6" fill="#141E2B" />
          <g transform="translate(29, 56)">
            <rect x="0" y="0" width="124" height="190" rx="4" fill="#FFFFFF" />
            <rect x="0" y="0" width="124" height="44" rx="4" fill="#161D26" />
            <rect x="0" y="41" width="124" height="3" fill="#FF9900" />
            <text x="8" y="16" fill="#FF9900" fontSize="5.6" fontWeight="700" fontFamily="ui-monospace, monospace">
              RIT · RECRUITMENT
            </text>
            <text x="8" y="30" fill="#FFFFFF" fontSize="7.8" fontWeight="700" fontFamily="system-ui, sans-serif">
              AWS Student Builder Group
            </text>
            <text x="8" y="60" fill="#161D26" fontSize="8.8" fontWeight="800" fontFamily="system-ui, sans-serif">
              Build with AWS at RIT.
            </text>
            <RealQrSvg x={20} y={70} size={84} />
            <text x="62" y="172" textAnchor="middle" fill="#161D26" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace, monospace">
              {DISPLAY_HOST}
            </text>
          </g>

          {/* Corner scan brackets around QR */}
          <g stroke="#E2E8F0" strokeWidth="2.6" fill="none" strokeLinecap="round">
            <path d="M 45 138 L 45 122 L 61 122" />
            <path d="M 121 122 L 137 122 L 137 138" />
            <path d="M 45 198 L 45 214 L 61 214" />
            <path d="M 121 214 L 137 214 L 137 198" />
          </g>

          <circle cx="91" cy="310" r="14" fill="none" stroke="#475569" strokeWidth="2.4" />
          <circle cx="91" cy="310" r="10" fill="#1E293B" />
        </g>
      </svg>

      {/* Landscape-framed opening still for tablet/desktop screens (sm+) */}
      <svg
        viewBox="0 0 800 480"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full hidden sm:block"
        role="img"
        aria-label="Opening frame showing a smartphone aimed at the AWS Student Builder Group at RIT recruitment poster with its QR code visible in the viewfinder"
      >
        <defs>
          <radialGradient id="still-floor-glow" cx="50%" cy="84%" r="54%">
            <stop offset="0%" stopColor="#1E2836" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#161D26" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="still-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#070B11" stopOpacity="0.72" />
            <stop offset="65%" stopColor="#070B11" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#070B11" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Matte navy stage */}
        <rect x="0" y="0" width="800" height="480" fill="#161D26" />
        <rect x="0" y="250" width="800" height="230" fill="url(#still-floor-glow)" />

        {/* Faint static perspective floor grid */}
        <g stroke="#2B394D" strokeWidth="1" opacity="0.24">
          <line x1="60" y1="364" x2="740" y2="364" />
          <line x1="20" y1="402" x2="780" y2="402" />
          <line x1="0" y1="444" x2="800" y2="444" />
          <line x1="210" y1="340" x2="90" y2="480" />
          <line x1="335" y1="340" x2="275" y2="480" />
          <line x1="465" y1="340" x2="525" y2="480" />
          <line x1="590" y1="340" x2="710" y2="480" />
        </g>

        {/* Soft floor contact shadows */}
        <ellipse cx="298" cy="396" rx="116" ry="18" fill="url(#still-shadow)" />
        <ellipse cx="478" cy="422" rx="92" ry="15" fill="url(#still-shadow)" />

        {/* RIT Recruitment Poster standing ahead on the left */}
        <g transform="translate(186, 66)">
          <rect x="26" y="320" width="166" height="10" rx="3" fill="#222D3A" />
          <rect x="0" y="0" width="218" height="324" rx="8" fill="#1F2A38" stroke="#334155" strokeWidth="2" />
          <rect x="9" y="9" width="200" height="306" rx="4" fill="#FFFFFF" />
          <rect x="9" y="9" width="200" height="74" rx="4" fill="#161D26" />
          <rect x="9" y="79" width="200" height="4" fill="#FF9900" />
          <text x="20" y="30" fill="#FF9900" fontSize="8.2" fontWeight="700" fontFamily="ui-monospace, monospace">
            RIT · STUDENT RECRUITMENT
          </text>
          <text x="20" y="50" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="system-ui, sans-serif">
            AWS Student Builder Group
          </text>
          <text x="20" y="67" fill="#CBD5E1" fontSize="9.2" fontFamily="system-ui, sans-serif">
            Rajarambapu Institute of Technology
          </text>

          <text x="20" y="106" fill="#161D26" fontSize="14.5" fontWeight="800" fontFamily="system-ui, sans-serif">
            Build with AWS at RIT.
          </text>
          <text x="20" y="122" fill="#475569" fontSize="8.4" fontFamily="system-ui, sans-serif">
            Learn cloud by building. Beginners welcome.
          </text>

          <rect x="41" y="136" width="136" height="136" rx="6" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <RealQrSvg x={49} y={144} size={120} />

          <text x="109" y="294" textAnchor="middle" fill="#161D26" fontSize="9.5" fontWeight="700" fontFamily="ui-monospace, monospace">
            {DISPLAY_HOST}
          </text>
        </g>

        {/* Smartphone in foreground right, facing the poster over the phone's shoulder */}
        <g transform="translate(386, 74)">
          <rect x="-2" y="-2" width="190" height="352" rx="24" fill="none" stroke="#93C5FD" strokeOpacity="0.28" strokeWidth="2" />
          <rect x="0" y="0" width="186" height="348" rx="22" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
          <rect x="10" y="12" width="166" height="324" rx="14" fill="#0B1119" />

          <text x="22" y="34" fill="#94A3B8" fontSize="8.5" fontWeight="700" fontFamily="ui-monospace, monospace">
            CAMERA
          </text>
          <rect x="74" y="22" width="38" height="7" rx="3.5" fill="#1E293B" />

          {/* Simulated live viewfinder showing the RIT poster inside the phone */}
          <rect x="18" y="44" width="150" height="236" rx="6" fill="#141E2B" />
          <g transform="translate(30, 56)">
            <rect x="0" y="0" width="126" height="190" rx="4" fill="#FFFFFF" />
            <rect x="0" y="0" width="126" height="44" rx="4" fill="#161D26" />
            <rect x="0" y="41" width="126" height="3" fill="#FF9900" />
            <text x="8" y="16" fill="#FF9900" fontSize="5.8" fontWeight="700" fontFamily="ui-monospace, monospace">
              RIT · RECRUITMENT
            </text>
            <text x="8" y="30" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="system-ui, sans-serif">
              AWS Student Builder Group
            </text>
            <text x="8" y="60" fill="#161D26" fontSize="9" fontWeight="800" fontFamily="system-ui, sans-serif">
              Build with AWS at RIT.
            </text>
            <RealQrSvg x={21} y={70} size={84} />
            <text x="63" y="172" textAnchor="middle" fill="#161D26" fontSize="6.5" fontWeight="700" fontFamily="ui-monospace, monospace">
              {DISPLAY_HOST}
            </text>
          </g>

          <g stroke="#E2E8F0" strokeWidth="2.6" fill="none" strokeLinecap="round">
            <path d="M 46 138 L 46 122 L 62 122" />
            <path d="M 124 122 L 140 122 L 140 138" />
            <path d="M 46 198 L 46 214 L 62 214" />
            <path d="M 124 214 L 140 214 L 140 198" />
          </g>

          <circle cx="93" cy="307" r="14" fill="none" stroke="#475569" strokeWidth="2.5" />
          <circle cx="93" cy="307" r="10" fill="#1E293B" />
        </g>
      </svg>
    </>
  );
}

/**
 * Lightweight interactive SVG walkthrough for no-WebGL environments and reduced-motion stills.
 * Matches the 14.0s product-film timeline: 0-3s Scan, 3-8s Request + Rack reveal, 8-14s Payoff.
 */
function SingleSceneSvg({
  t,
  ariaLabel,
}: {
  t: number;
  ariaLabel: string;
}) {
  const isScanPhase = t < 3.0;
  const alignAlpha = easeOut(clamp01(t / 1.15));
  const lockAlpha = easeOut(clamp01((t - 0.9) / 0.4));
  const chipAlpha = easeOut(clamp01((t - 1.25) / 0.3));
  const tapProgress = clamp01((t - 2.55) / 0.4);

  const isOutbound = t >= 3.4 && t <= 5.85;
  const outboundPos = quadPoint(
    easeInOut((t - 3.4) / 2.45),
    [354, 152],
    [454, 108],
    [544, 156],
  );

  const hostLit = t >= 5.85 && t <= 8.45;
  const filesPanelAlpha =
    t >= 6.15 && t <= 8.4
      ? easeOut(clamp01((t - 6.15) / 0.35)) * (t > 8.0 ? 1 - clamp01((t - 8.0) / 0.4) : 1)
      : 0;

  const isReturn = t >= 8.0 && t <= 10.15;
  const returnPos = quadPoint(
    1 - easeInOut((t - 8.0) / 2.15),
    [354, 152],
    [454, 108],
    [544, 156],
  );

  const showPage = t >= 10.15;
  const headerAlpha = easeOut(clamp01((t - 10.15) / 0.45));
  const headlineAlpha = easeOut(clamp01((t - 10.55) / 0.5));
  const cardsAlpha = easeOut(clamp01((t - 10.95) / 0.55));
  const ctaAlpha = easeOut(clamp01((t - 11.45) / 0.55));

  const viewOffset = (1 - alignAlpha) * 8;
  const bracketSpread = (1 - lockAlpha) * 6;

  return (
    <svg
      viewBox="0 0 720 405"
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full block"
      role="img"
      aria-label={ariaLabel}
    >
      {/* Matte navy stage matching #161D26 */}
      <rect x="0" y="0" width="720" height="405" fill="#161D26" />
      <ellipse cx="360" cy="350" rx="320" ry="38" fill="#1C2633" />

      {/* Faint static floor grid */}
      <g stroke="#2B394D" strokeWidth="1" opacity="0.24">
        <line x1="60" y1="332" x2="660" y2="332" />
        <line x1="30" y1="360" x2="690" y2="360" />
        <line x1="180" y1="318" x2="110" y2="386" />
        <line x1="360" y1="318" x2="360" y2="386" />
        <line x1="540" y1="318" x2="610" y2="386" />
      </g>

      {/* Soft contact shadows */}
      <ellipse cx="118" cy="348" rx="74" ry="11" fill="#080C12" opacity="0.7" />
      <ellipse cx="304" cy="352" rx="68" ry="11" fill="#080C12" opacity="0.7" />
      <ellipse cx="602" cy="346" rx="78" ry="12" fill="#080C12" opacity="0.7" />

      {/* 1. RIT Recruitment Poster (Left) */}
      <g transform="translate(50, 76)">
        <rect x="0" y="0" width="136" height="266" rx="6" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="6" y="6" width="124" height="254" rx="4" fill="#FFFFFF" />
        <rect x="6" y="6" width="124" height="58" rx="4" fill="#161D26" />
        <rect x="6" y="60" width="124" height="4" fill="#FF9900" />
        <text x="14" y="25" fill="#FF9900" fontSize="7.2" fontWeight="700" fontFamily="ui-monospace, monospace">
          RIT · STUDENT
        </text>
        <text x="14" y="40" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="system-ui, sans-serif">
          AWS Student
        </text>
        <text x="14" y="52" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="system-ui, sans-serif">
          Builder Group
        </text>
        <text x="14" y="82" fill="#161D26" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
          Build with AWS
        </text>
        <text x="14" y="94" fill="#161D26" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
          at RIT.
        </text>
        <RealQrSvg x={23} y={108} size={90} />
        <text x="68" y="216" textAnchor="middle" fill="#161D26" fontSize="7.4" fontWeight="600" fontFamily="ui-monospace, monospace">
          {DISPLAY_HOST}
        </text>
      </g>

      {/* Clean signal line between Phone browser bar and Web host · Vercel */}
      <path
        d="M 354 152 Q 454 108 544 156"
        fill="none"
        stroke={t >= 3.2 && t <= 10.3 ? '#475569' : '#263140'}
        strokeWidth="2.5"
      />

      {/* 2. Phone (Center) */}
      <g transform="translate(230, 62)">
        <rect x="-1.5" y="-1.5" width="151" height="287" rx="17" fill="none" stroke="#93C5FD" strokeOpacity="0.22" strokeWidth="1.5" />
        <rect x="0" y="0" width="148" height="284" rx="16" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
        <rect x="8" y="10" width="132" height="264" rx="10" fill={isScanPhase ? '#0D131A' : '#FFFFFF'} />

        {isScanPhase ? (
          <g>
            {/* Camera Viewfinder showing RIT poster + real QR */}
            <text x="16" y="28" fill="#94A3B8" fontSize="7.2" fontWeight="700" fontFamily="ui-monospace, monospace">
              CAMERA
            </text>
            {lockAlpha > 0.5 && (
              <text x="132" y="28" textAnchor="end" fill="#FF9900" fontSize="6.8" fontWeight="700" fontFamily="ui-monospace, monospace">
                QR READY
              </text>
            )}
            <rect x="18" y="36" width="112" height="178" rx="4" fill="#141D28" />
            <g transform={`translate(${28 + viewOffset}, ${45 + viewOffset * 0.5})`}>
              <rect x="0" y="0" width="92" height="136" rx="3" fill="#FFFFFF" />
              <rect x="0" y="0" width="92" height="28" rx="3" fill="#161D26" />
              <rect x="0" y="26" width="92" height="2" fill="#FF9900" />
              <text x="6" y="17" fill="#FFFFFF" fontSize="6.3" fontWeight="700" fontFamily="system-ui, sans-serif">
                Build with AWS at RIT.
              </text>
              <RealQrSvg x={12} y={36} size={68} />
            </g>

            {/* 4 Settling Corner Brackets around QR */}
            <g
              stroke={lockAlpha > 0.35 ? '#FF9900' : '#E2E8F0'}
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            >
              <path d={`M ${37 - bracketSpread} ${91 - bracketSpread} L ${37 - bracketSpread} ${79 - bracketSpread} L ${49 - bracketSpread} ${79 - bracketSpread}`} />
              <path d={`M ${99 + bracketSpread} ${79 - bracketSpread} L ${111 + bracketSpread} ${79 - bracketSpread} L ${111 + bracketSpread} ${91 - bracketSpread}`} />
              <path d={`M ${37 - bracketSpread} ${141 + bracketSpread} L ${37 - bracketSpread} ${153 + bracketSpread} L ${49 - bracketSpread} ${153 + bracketSpread}`} />
              <path d={`M ${99 + bracketSpread} ${153 + bracketSpread} L ${111 + bracketSpread} ${153 + bracketSpread} L ${111 + bracketSpread} ${141 + bracketSpread}`} />
            </g>

            {/* Readable URL Chip + simulated tap */}
            {chipAlpha > 0 && (
              <g opacity={chipAlpha}>
                <rect
                  x="17"
                  y="176"
                  width="114"
                  height="24"
                  rx="7"
                  fill={tapProgress > 0.15 ? '#FF9900' : '#FFFFFF'}
                  stroke="#FF9900"
                  strokeWidth="1.6"
                />
                <text
                  x="74"
                  y="191"
                  textAnchor="middle"
                  fill="#161D26"
                  fontSize="7.4"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {DISPLAY_HOST}
                </text>
                {tapProgress > 0 && (
                  <g>
                    <circle
                      cx="94"
                      cy="188"
                      r={5 + tapProgress * 13}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      opacity={1 - tapProgress}
                    />
                    <circle
                      cx="94"
                      cy="188"
                      r="4.5"
                      fill="#FFFFFF"
                      opacity={(1 - tapProgress) * 0.85}
                    />
                  </g>
                )}
              </g>
            )}

            <circle cx="74" cy="245" r="11" fill="none" stroke="#334155" strokeWidth="2" />
          </g>
        ) : (
          <g>
            {/* Mobile Browser Chrome */}
            <rect x="8" y="10" width="132" height="28" rx="6" fill="#F1F5F9" />
            <rect x="14" y="16" width="120" height="16" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <circle cx="22" cy="24" r="2.4" fill="#16A34A" />
            <text x="29" y="26.5" fill="#161D26" fontSize="6.5" fontWeight="600" fontFamily="ui-monospace, monospace">
              {DISPLAY_HOST}
            </text>

            {!showPage ? (
              <g>
                <rect
                  x="8"
                  y="36"
                  width={t < 8.0 ? 52 : 112}
                  height="2.5"
                  fill="#FF9900"
                />
                <text x="74" y="152" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="system-ui, sans-serif">
                  {t < 8.0 ? 'Requesting homepage...' : 'Receiving page files...'}
                </text>
              </g>
            ) : (
              <g>
                {/* 1. Sticky header matching real mobile Header.tsx */}
                <g opacity={headerAlpha}>
                  <rect x="8" y="38" width="132" height="24" fill="#FFFFFF" />
                  <line x1="8" y1="62" x2="140" y2="62" stroke="#E2E8F0" strokeWidth="1" />
                  <rect x="13" y="45" width="15" height="10" rx="1.5" fill="#FACC15" />
                  <text x="20.5" y="52" textAnchor="middle" fill="#161D26" fontSize="4.8" fontWeight="800" fontFamily="system-ui, sans-serif">
                    rit
                  </text>
                  <line x1="31" y1="45" x2="31" y2="55" stroke="#CBD5E1" strokeWidth="1" />
                  <text x="35" y="52.5" fill="#161D26" fontSize="5.4" fontWeight="700" fontFamily="system-ui, sans-serif">
                    AWS · Student Builder
                  </text>
                  <rect x="108" y="43.5" width="27" height="13" rx="3" fill="#FF9900" />
                  <text x="121.5" y="52" textAnchor="middle" fill="#161D26" fontSize="5.5" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Register
                  </text>
                </g>

                {/* 2. Eyebrow & Headline */}
                <g opacity={headlineAlpha}>
                  <text x="15" y="75" fill="#475569" fontSize="5.1" fontWeight="600" fontFamily="system-ui, sans-serif">
                    Student-led at RIT · Student recruitment
                  </text>
                  <text x="15" y="94" fill="#161D26" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                    Build with AWS
                  </text>
                  <text x="15" y="109" fill="#161D26" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                    at RIT.
                  </text>
                  <text x="15" y="122" fill="#475569" fontSize="6.2" fontFamily="system-ui, sans-serif">
                    Learn cloud by building. Beginners welcome.
                  </text>
                </g>

                {/* 3. What we're here to do (3 compact cards) */}
                <g opacity={cardsAlpha}>
                  <text x="15" y="137" fill="#64748B" fontSize="5.2" fontWeight="700" fontFamily="system-ui, sans-serif">
                    What we’re here to do
                  </text>
                  <rect x="15" y="142" width="118" height="18" rx="3" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
                  <text x="20" y="153.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Get hands-on · Guided labs
                  </text>
                  <rect x="15" y="163" width="118" height="18" rx="3" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
                  <text x="20" y="174.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Solve real problems · Prototypes
                  </text>
                  <rect x="15" y="184" width="118" height="18" rx="3" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
                  <text x="20" y="195.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Build with a team · Peers
                  </text>
                </g>

                {/* 4. Orange Register button */}
                <g opacity={ctaAlpha}>
                  <rect x="15" y="213" width="76" height="22" rx="4" fill="#FF9900" />
                  <text x="53" y="227" textAnchor="middle" fill="#161D26" fontSize="8" fontWeight="800" fontFamily="system-ui, sans-serif">
                    Register →
                  </text>
                  <text x="15" y="247" fill="#64748B" fontSize="5.4" fontFamily="system-ui, sans-serif">
                    Opens the official Google Form.
                  </text>
                </g>
              </g>
            )}
          </g>
        )}
      </g>

      {/* 3. Compact Server Rack labeled "Web host · Vercel" with recessed bays */}
      <g transform="translate(534, 134)">
        {/* Small "Homepage files" panel revealed briefly when host responds */}
        {filesPanelAlpha > 0.01 && (
          <g opacity={filesPanelAlpha} transform={`translate(0, ${(1 - filesPanelAlpha) * 8})`}>
            <rect x="-4" y="-48" width="136" height="38" rx="6" fill="#1E293B" stroke="#FF9900" strokeWidth="1.8" />
            <rect x="6" y="-39" width="4" height="20" rx="1" fill="#FF9900" />
            <text x="18" y="-29" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
              Homepage files
            </text>
            <text x="18" y="-17" fill="#CBD5E1" fontSize="7.2" fontFamily="ui-monospace, monospace">
              index.html · css · js
            </text>
          </g>
        )}

        {/* Rack outer cabinet */}
        <rect x="0" y="2" width="130" height="206" rx="7" fill="#1C2634" stroke="#334155" strokeWidth="2" />
        {/* Top label plate: Web host · Vercel */}
        <rect x="10" y="12" width="110" height="36" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <polygon points="24,22 31,34 17,34" fill="#FFFFFF" />
        <text x="38" y="28" fill="#FFFFFF" fontSize="8.2" fontWeight="700" fontFamily="system-ui, sans-serif">
          Web host · Vercel
        </text>
        <text x="38" y="40" fill="#94A3B8" fontSize="6.3" fontFamily="ui-monospace, monospace">
          HTTPS static host
        </text>

        {/* 4 Recessed Server Bays */}
        {[0, 1, 2, 3].map((bay) => {
          const by = 56 + bay * 34;
          const isActiveBay = bay === 0;
          return (
            <g key={bay} transform={`translate(10, ${by})`}>
              <rect x="0" y="0" width="110" height="28" rx="3" fill="#0F172A" stroke="#283548" strokeWidth="1.2" />
              {/* Recessed intake louver slots */}
              <line x1="10" y1="9" x2="64" y2="9" stroke="#263345" strokeWidth="2" />
              <line x1="10" y1="14" x2="64" y2="14" stroke="#263345" strokeWidth="2" />
              <line x1="10" y1="19" x2="64" y2="19" stroke="#263345" strokeWidth="2" />
              {/* Side handle bars */}
              <rect x="4" y="6" width="2.5" height="16" rx="1" fill="#475569" />
              <rect x="103.5" y="6" width="2.5" height="16" rx="1" fill="#475569" />
              {/* Single status light in top bay */}
              {isActiveBay ? (
                <circle
                  cx="88"
                  cy="14"
                  r="4.8"
                  fill={hostLit ? '#FF9900' : '#334155'}
                  stroke={hostLit ? '#FDE68A' : '#475569'}
                  strokeWidth="1.2"
                />
              ) : (
                <circle cx="88" cy="14" r="3" fill="#1E293B" stroke="#334155" strokeWidth="1" />
              )}
            </g>
          );
        })}

        {/* Plinth foot */}
        <rect x="-4" y="204" width="138" height="8" rx="2" fill="#263242" />
      </g>

      {/* Outbound Orange Signal: HTTPS (GET /) */}
      {isOutbound && (
        <g transform={`translate(${outboundPos[0]}, ${outboundPos[1]})`}>
          <circle cx="0" cy="0" r="13" fill="#FF9900" opacity="0.24" />
          <circle cx="0" cy="0" r="7" fill="#FF9900" stroke="#FFF7ED" strokeWidth="1.4" />
          <g transform="translate(-56, -50)">
            <rect x="0" y="0" width="112" height="34" rx="6" fill="#11171E" stroke="#FF9900" strokeWidth="1.8" />
            <text x="56" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="9.8" fontWeight="700" fontFamily="system-ui, sans-serif">
              → HTTPS
            </text>
            <text x="56" y="27" textAnchor="middle" fill="#FF9900" fontSize="8" fontWeight="600" fontFamily="ui-monospace, monospace">
              GET /
            </text>
          </g>
        </g>
      )}

      {/* Return Cool-White Signal: Page files */}
      {isReturn && (
        <g transform={`translate(${returnPos[0]}, ${returnPos[1]})`}>
          <circle cx="0" cy="0" r="13" fill="#F1F5F9" opacity="0.24" />
          <circle cx="0" cy="0" r="7" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
          <g transform="translate(-54, -50)">
            <rect x="0" y="0" width="108" height="34" rx="6" fill="#11171E" stroke="#E2E8F0" strokeWidth="1.8" />
            <text x="54" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="9.8" fontWeight="700" fontFamily="system-ui, sans-serif">
              ← Page files
            </text>
            <text x="54" y="27" textAnchor="middle" fill="#CBD5E1" fontSize="7.8" fontWeight="600" fontFamily="ui-monospace, monospace">
              HTTPS
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}

const STILL_TIMES = [2.1, 6.8, 12.8];

export function StaticQrStory({
  mode,
  currentTime,
}: StaticQrStoryProps) {
  if (mode === 'opening-still') {
    return (
      <div className="w-full h-full bg-[#161D26]">
        <OpeningStillSvg />
      </div>
    );
  }

  if (mode === 'animated') {
    return (
      <div className="w-full h-full bg-[#161D26]">
        <SingleSceneSvg
          t={currentTime}
          ariaLabel="Illustrated walkthrough showing a phone scanning the RIT poster QR, requesting the homepage from the Vercel web host over HTTPS, and rendering this recruitment site"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {DEMO_CHAPTERS.map((chapter, idx) => (
        <article
          key={chapter.id}
          className="surface-card-light p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs mb-3">
            <span
              className="font-semibold text-[#161D26]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {chapter.label} · {chapter.timeRange}
            </span>
            <span
              className="text-slate-500"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Illustration
            </span>
          </div>

          <div className="mb-4 rounded-[10px] border border-slate-700/80 bg-[#161D26] overflow-hidden aspect-[16/9]">
            <SingleSceneSvg
              t={STILL_TIMES[idx]}
              ariaLabel={`${chapter.label}: ${chapter.caption}`}
            />
          </div>

          <h3 className="text-base font-bold text-[#161D26] mb-1">
            {chapter.caption}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {chapter.stillDescription}
          </p>
        </article>
      ))}
    </div>
  );
}
