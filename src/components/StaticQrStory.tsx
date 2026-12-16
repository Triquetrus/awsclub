import {
  DEMO_CHAPTERS,
  DISPLAY_HOST,
  getPosterQrMatrix,
} from '../lib/posterQr';

export interface StaticQrStoryProps {
  mode: 'animated' | 'reduced-motion';
  currentTime: number;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function easeInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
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

function SingleSceneSvg({
  t,
  ariaLabel,
}: {
  t: number;
  ariaLabel: string;
}) {
  const isScanPhase = t < 3.05;
  const lockAlpha = clamp01((t - 0.95) / 0.5);
  const chipAlpha = clamp01((t - 1.45) / 0.3);
  const tapProgress = clamp01((t - 2.52) / 0.42);

  const isOutbound = t >= 3.1 && t <= 5.65;
  const outboundPos = quadPoint(
    easeInOut((t - 3.1) / 2.55),
    [352, 165],
    [455, 86],
    [556, 168],
  );

  const hostLit = t >= 5.65 && t <= 9.0;

  const isReturn = t >= 6.85 && t <= 8.85;
  const returnPos = quadPoint(
    1 - easeInOut((t - 6.85) / 2.0),
    [352, 165],
    [455, 86],
    [556, 168],
  );

  const showPage = t >= 8.85;
  const headerAlpha = clamp01((t - 8.85) / 0.35);
  const headlineAlpha = clamp01((t - 9.2) / 0.38);
  const cardsAlpha = clamp01((t - 9.55) / 0.38);
  const ctaAlpha = clamp01((t - 9.9) / 0.38);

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
      <ellipse cx="360" cy="348" rx="310" ry="38" fill="#1E2835" />
      <ellipse cx="122" cy="344" rx="76" ry="12" fill="#0B1016" opacity="0.7" />
      <ellipse cx="305" cy="348" rx="64" ry="11" fill="#0B1016" opacity="0.7" />
      <ellipse cx="596" cy="342" rx="78" ry="12" fill="#0B1016" opacity="0.7" />

      {/* 1. RIT Recruitment Poster (Left) */}
      <g transform="translate(54, 72)">
        <rect x="0" y="0" width="136" height="266" rx="6" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="6" y="6" width="124" height="254" rx="4" fill="#FFFFFF" />
        <rect x="6" y="6" width="124" height="58" rx="4" fill="#161D26" />
        <rect x="6" y="60" width="124" height="4" fill="#FF9900" />
        <text x="14" y="25" fill="#FF9900" fontSize="7.5" fontWeight="700" fontFamily="ui-monospace, monospace">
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
        <text x="68" y="216" textAnchor="middle" fill="#161D26" fontSize="7.5" fontWeight="600" fontFamily="ui-monospace, monospace">
          {DISPLAY_HOST}
        </text>
        <text x="68" y="238" textAnchor="middle" fill="#64748B" fontSize="6.5" fontFamily="ui-monospace, monospace">
          POSTER ILLUSTRATION
        </text>
      </g>

      {/* Route curve between Phone and Vercel Host */}
      <path
        d="M 352 165 Q 455 86 556 168"
        fill="none"
        stroke={t >= 3.0 && t <= 9.2 ? '#475569' : '#263140'}
        strokeWidth="3"
        strokeDasharray="6 5"
      />

      {/* 2. Phone (Center) */}
      <g transform="translate(232, 64)">
        <rect x="0" y="0" width="146" height="282" rx="16" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
        <rect x="8" y="10" width="130" height="262" rx="10" fill={isScanPhase ? '#0D131A' : '#FFFFFF'} />

        {isScanPhase ? (
          <g>
            {/* Camera Viewfinder showing real QR of poster */}
            <text x="16" y="28" fill="#94A3B8" fontSize="7.5" fontWeight="700" fontFamily="ui-monospace, monospace">
              CAMERA
            </text>
            {lockAlpha > 0.45 && (
              <text x="130" y="28" textAnchor="end" fill="#FF9900" fontSize="7" fontWeight="700" fontFamily="ui-monospace, monospace">
                QR LOCKED
              </text>
            )}
            <rect x="18" y="38" width="110" height="176" rx="4" fill="#141D28" />
            {/* Mini poster view inside phone camera */}
            <rect x="28" y="46" width="90" height="132" rx="3" fill="#FFFFFF" />
            <rect x="28" y="46" width="90" height="26" rx="3" fill="#161D26" />
            <text x="34" y="62" fill="#FFFFFF" fontSize="6.5" fontWeight="700" fontFamily="system-ui, sans-serif">
              Build with AWS at RIT.
            </text>
            <RealQrSvg x={39} y={82} size={68} />

            {/* 4 Corner Brackets around QR inside phone */}
            <g
              stroke={lockAlpha > 0.35 ? '#FF9900' : '#E2E8F0'}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            >
              <path d="M 36 92 L 36 80 L 48 80" />
              <path d="M 98 80 L 110 80 L 110 92" />
              <path d="M 36 140 L 36 152 L 48 152" />
              <path d="M 98 152 L 110 152 L 110 140" />
            </g>

            {/* Native URL Chip */}
            {chipAlpha > 0 && (
              <g opacity={chipAlpha}>
                <rect
                  x="18"
                  y="174"
                  width="110"
                  height="24"
                  rx="6"
                  fill={tapProgress > 0.15 ? '#FF9900' : '#FFFFFF'}
                  stroke="#FF9900"
                  strokeWidth="1.5"
                />
                <text
                  x="73"
                  y="189"
                  textAnchor="middle"
                  fill="#161D26"
                  fontSize="7.5"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {DISPLAY_HOST}
                </text>
                {tapProgress > 0 && (
                  <circle
                    cx="92"
                    cy="186"
                    r={6 + tapProgress * 12}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    opacity={1 - tapProgress}
                  />
                )}
              </g>
            )}

            <circle cx="73" cy="244" r="11" fill="none" stroke="#334155" strokeWidth="2" />
          </g>
        ) : (
          <g>
            {/* Mobile Browser Chrome */}
            <rect x="8" y="10" width="130" height="28" rx="6" fill="#F1F5F9" />
            <rect x="14" y="16" width="118" height="16" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <circle cx="22" cy="24" r="2.5" fill="#16A34A" />
            <text x="29" y="26.5" fill="#161D26" fontSize="6.5" fontWeight="600" fontFamily="ui-monospace, monospace">
              {DISPLAY_HOST}
            </text>

            {!showPage ? (
              <g>
                <rect
                  x="8"
                  y="36"
                  width={t < 6.8 ? 54 : 108}
                  height="2.5"
                  fill="#FF9900"
                />
                <text x="73" y="152" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="system-ui, sans-serif">
                  {t < 6.8 ? 'Requesting homepage...' : 'Receiving page files...'}
                </text>
              </g>
            ) : (
              <g>
                {/* 1. Sticky header with RIT | AWS Student Builder Group + Register */}
                <g opacity={headerAlpha}>
                  <rect x="8" y="38" width="130" height="24" fill="#FFFFFF" />
                  <line x1="8" y1="62" x2="138" y2="62" stroke="#E2E8F0" strokeWidth="1" />
                  <rect x="13" y="44" width="16" height="10" rx="1.5" fill="#FACC15" />
                  <text x="21" y="51.5" textAnchor="middle" fill="#161D26" fontSize="5" fontWeight="800" fontFamily="system-ui, sans-serif">
                    rit
                  </text>
                  <line x1="32" y1="44" x2="32" y2="55" stroke="#CBD5E1" strokeWidth="1" />
                  <text x="36" y="52.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Student Builder Group
                  </text>
                  <rect x="105" y="43" width="28" height="13" rx="3" fill="#FF9900" />
                  <text x="119" y="52" textAnchor="middle" fill="#161D26" fontSize="5.8" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Register
                  </text>
                </g>

                {/* 2. Eyebrow & Headline */}
                <g opacity={headlineAlpha}>
                  <text x="15" y="75" fill="#475569" fontSize="5.2" fontWeight="600" fontFamily="system-ui, sans-serif">
                    Student-led at RIT · Student recruitment
                  </text>
                  <text x="15" y="94" fill="#161D26" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                    Build with AWS
                  </text>
                  <text x="15" y="109" fill="#161D26" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                    at RIT.
                  </text>
                  <text x="15" y="122" fill="#475569" fontSize="6.5" fontFamily="system-ui, sans-serif">
                    Learn cloud by building with students.
                  </text>
                </g>

                {/* 3. What we're here to do (3 compact cards) */}
                <g opacity={cardsAlpha}>
                  <text x="15" y="137" fill="#64748B" fontSize="5.2" fontWeight="700" fontFamily="system-ui, sans-serif">
                    What we’re here to do
                  </text>
                  <rect x="15" y="142" width="116" height="18" rx="3" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
                  <text x="20" y="153.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Get hands-on · Guided labs
                  </text>
                  <rect x="15" y="163" width="116" height="18" rx="3" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
                  <text x="20" y="174.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Solve real problems · Prototypes
                  </text>
                  <rect x="15" y="184" width="116" height="18" rx="3" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
                  <text x="20" y="195.5" fill="#161D26" fontSize="6" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Build with a team · Peers
                  </text>
                </g>

                {/* 4. Orange Register button */}
                <g opacity={ctaAlpha}>
                  <rect x="15" y="212" width="76" height="22" rx="4" fill="#FF9900" />
                  <text x="53" y="226" textAnchor="middle" fill="#161D26" fontSize="8" fontWeight="800" fontFamily="system-ui, sans-serif">
                    Register →
                  </text>
                  <text x="15" y="246" fill="#64748B" fontSize="5.5" fontFamily="system-ui, sans-serif">
                    Opens the official Google Form.
                  </text>
                </g>
              </g>
            )}
          </g>
        )}
      </g>

      {/* 3. Cloud Host · Vercel (Right) */}
      <g transform="translate(534, 138)">
        <g opacity={hostLit ? 1 : 0.45}>
          <rect x="-4" y="-44" width="132" height="36" rx="6" fill="#1E293B" stroke="#FF9900" strokeWidth={hostLit ? 2 : 1} />
          <rect x="6" y="-35" width="4" height="18" rx="1" fill="#FF9900" />
          <text x="18" y="-26" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
            Homepage files
          </text>
          <text x="18" y="-14" fill="#CBD5E1" fontSize="7.5" fontFamily="ui-monospace, monospace">
            HTML · CSS · JS
          </text>
        </g>

        <rect x="0" y="6" width="124" height="190" rx="8" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        <rect x="12" y="20" width="100" height="82" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
        <polygon points="62,32 76,56 48,56" fill="#FFFFFF" />
        <text x="62" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="system-ui, sans-serif">
          Cloud host
        </text>
        <text x="62" y="90" textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontWeight="700" fontFamily="system-ui, sans-serif">
          Vercel
        </text>

        <circle
          cx="62"
          cy="128"
          r="9"
          fill={hostLit ? '#FF9900' : '#334155'}
          stroke={hostLit ? '#FDE68A' : '#475569'}
          strokeWidth="2"
        />
      </g>

      {/* Outbound Orange Pulse: HTTPS request / GET / */}
      {isOutbound && (
        <g transform={`translate(${outboundPos[0]}, ${outboundPos[1]})`}>
          <circle cx="0" cy="0" r="14" fill="#FF9900" opacity="0.28" />
          <circle cx="0" cy="0" r="8" fill="#FF9900" stroke="#FFFFFF" strokeWidth="1.5" />
          <g transform="translate(-106, -68)">
            <rect x="0" y="0" width="124" height="36" rx="6" fill="#11171E" stroke="#FF9900" strokeWidth="2" />
            <text x="62" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">
              → HTTPS request
            </text>
            <text x="62" y="29" textAnchor="middle" fill="#FF9900" fontSize="9" fontWeight="700" fontFamily="ui-monospace, monospace">
              GET /
            </text>
          </g>
        </g>
      )}

      {/* Return Cool-White Pulse: Page files / 200 OK */}
      {isReturn && (
        <g transform={`translate(${returnPos[0]}, ${returnPos[1]})`}>
          <circle cx="0" cy="0" r="14" fill="#F8FAFC" opacity="0.28" />
          <polygon points="0,-10 10,0 0,10 -10,0" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <g transform="translate(-58, -52)">
            <rect x="0" y="0" width="116" height="36" rx="6" fill="#11171E" stroke="#E2E8F0" strokeWidth="2" />
            <text x="58" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">
              ← Page files
            </text>
            <text x="58" y="29" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontWeight="700" fontFamily="ui-monospace, monospace">
              200 OK
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}

const STILL_TIMES = [2.25, 5.75, 11.2];

export function StaticQrStory({
  mode,
  currentTime,
}: StaticQrStoryProps) {
  if (mode === 'animated') {
    return (
      <div className="w-full h-full bg-[#161D26]">
        <SingleSceneSvg
          t={currentTime}
          ariaLabel="Illustrated walkthrough showing a phone scanning the RIT poster QR, requesting the homepage from Vercel, and drawing this recruitment page"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {DEMO_CHAPTERS.map((chapter, idx) => (
        <article
          key={chapter.id}
          className="rounded-lg border border-slate-200 p-4 sm:p-5 bg-white shadow-[0_1px_2px_rgba(22,29,38,0.03)]"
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

          <div className="mb-4 rounded-md border border-slate-800 bg-[#161D26] overflow-hidden aspect-[16/9]">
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
