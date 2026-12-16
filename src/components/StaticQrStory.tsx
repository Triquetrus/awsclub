import React from 'react';
import { siteConfig } from '../config/siteConfig';

export interface StaticQrStoryProps {
  activeStep?: number;
  onSelectStep?: (stepIndex: number) => void;
}

const FRAMES = [
  {
    step: 0,
    timeLabel: '0–3s',
    caption: 'The QR contains a link.',
    detail: 'Scanning the campus poster extracts the public URL and places it in your mobile browser bar.',
  },
  {
    step: 1,
    timeLabel: '3–7s',
    caption: 'Your browser asks the cloud for the page.',
    detail: 'Opening that link sends an HTTPS request from your phone to the cloud host.',
  },
  {
    step: 2,
    timeLabel: '7–12s',
    caption: 'The page opens on your phone.',
    detail: 'The response returns and renders this exact recruitment page with the Register button.',
  },
];

export function StaticQrStory({ activeStep, onSelectStep }: StaticQrStoryProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {FRAMES.map((frame) => {
        const isCurrent = activeStep === frame.step;
        return (
          <div
            key={frame.step}
            onClick={onSelectStep ? () => onSelectStep(frame.step) : undefined}
            className={`rounded-lg border p-5 bg-white transition-colors ${
              isCurrent ? 'border-[#FF9900] ring-1 ring-[#FF9900]' : 'border-slate-200'
            } ${onSelectStep ? 'cursor-pointer hover:border-slate-300' : ''}`}
          >
            <div className="flex items-center justify-between text-xs mb-3">
              <span
                className="font-semibold text-[#161D26]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Step {frame.step + 1} · {frame.timeLabel}
              </span>
              <span
                className="text-slate-500"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Illustration
              </span>
            </div>

            {/* Frame Visual */}
            <div className="mb-4 rounded-md border border-slate-200 bg-slate-50 overflow-hidden">
              {frame.step === 0 && (
                <svg viewBox="0 0 300 175" className="w-full h-auto" role="img" aria-label="Poster QR scanned by phone">
                  <rect x="0" y="0" width="300" height="175" fill="#F8FAFC" />
                  {/* Plinth line */}
                  <rect x="20" y="148" width="260" height="8" rx="2" fill="#E2E8F0" />
                  {/* RIT Poster */}
                  <rect x="38" y="24" width="84" height="124" rx="4" fill="#161D26" />
                  <rect x="46" y="34" width="52" height="6" rx="1" fill="#FF9900" />
                  <rect x="46" y="46" width="66" height="4" rx="1" fill="#CBD5E1" />
                  {/* Non-scannable illustrative QR */}
                  <rect x="52" y="64" width="56" height="56" rx="3" fill="#FFFFFF" />
                  <rect x="57" y="69" width="14" height="14" fill="none" stroke="#161D26" strokeWidth="2.5" />
                  <rect x="89" y="69" width="14" height="14" fill="none" stroke="#161D26" strokeWidth="2.5" />
                  <rect x="57" y="101" width="14" height="14" fill="none" stroke="#161D26" strokeWidth="2.5" />
                  <rect x="76" y="86" width="8" height="8" fill="#161D26" />
                  <rect x="88" y="96" width="10" height="10" fill="#161D26" />
                  {/* Scan brackets */}
                  <path d="M 48 70 L 48 60 L 58 60 M 102 60 L 112 60 L 112 70 M 48 114 L 48 124 L 58 124 M 102 124 L 112 124 L 112 114" fill="none" stroke="#FF9900" strokeWidth="2.5" />

                  {/* URL Ticket arc */}
                  <path d="M 105 74 Q 150 30 198 48" fill="none" stroke="#FF9900" strokeWidth="2" strokeDasharray="4 3" />
                  <rect x="132" y="26" width="78" height="18" rx="3" fill="#FFFFFF" stroke="#FF9900" strokeWidth="1.5" />
                  <text x="140" y="38" fill="#161D26" fontSize="8.5" fontFamily="monospace">
                    rit-club.app/
                  </text>

                  {/* Phone */}
                  <rect x="196" y="34" width="66" height="114" rx="8" fill="#161D26" />
                  <rect x="202" y="42" width="54" height="98" rx="4" fill="#FFFFFF" />
                  <rect x="206" y="48" width="46" height="10" rx="2" fill="#FFF7ED" stroke="#FF9900" strokeWidth="1" />
                </svg>
              )}

              {frame.step === 1 && (
                <svg viewBox="0 0 300 175" className="w-full h-auto" role="img" aria-label="Browser sends request packet to generic Cloud host">
                  <rect x="0" y="0" width="300" height="175" fill="#F8FAFC" />
                  <rect x="20" y="148" width="260" height="8" rx="2" fill="#E2E8F0" />
                  {/* Phone */}
                  <rect x="38" y="34" width="66" height="114" rx="8" fill="#161D26" />
                  <rect x="44" y="42" width="54" height="98" rx="4" fill="#FFFFFF" />
                  <rect x="48" y="48" width="46" height="9" rx="2" fill="#E2E8F0" />
                  <text x="51" y="55" fill="#161D26" fontSize="6.5" fontFamily="monospace">
                    GET /
                  </text>

                  {/* Request packet */}
                  <path d="M 108 82 Q 155 46 202 82" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeDasharray="4 3" />
                  <rect x="146" y="53" width="16" height="12" rx="2" fill="#FF9900" />
                  <polygon points="186,67 195,77 183,79" fill="#FF9900" />

                  {/* Generic Cloud Host */}
                  <rect x="204" y="64" width="62" height="84" rx="5" fill="#161D26" />
                  <rect x="214" y="76" width="42" height="7" rx="1" fill="#334155" />
                  <rect x="214" y="88" width="42" height="7" rx="1" fill="#334155" />
                  <circle cx="249" cy="106" r="3.5" fill="#FF9900" />
                  <text x="235" y="138" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontFamily="monospace">
                    Cloud host
                  </text>
                </svg>
              )}

              {frame.step === 2 && (
                <svg viewBox="0 0 300 175" className="w-full h-auto" role="img" aria-label="Three page layers assemble into the recruitment page on the phone">
                  <rect x="0" y="0" width="300" height="175" fill="#F8FAFC" />
                  <rect x="20" y="148" width="260" height="8" rx="2" fill="#E2E8F0" />
                  {/* Cloud Host on right */}
                  <rect x="218" y="78" width="48" height="70" rx="4" fill="#161D26" opacity="0.85" />
                  <text x="242" y="138" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontFamily="monospace">
                    Cloud host
                  </text>
                  <path d="M 216 92 Q 175 68 134 86" fill="none" stroke="#FF9900" strokeWidth="2" />

                  {/* Phone with miniature of this exact page */}
                  <rect x="52" y="22" width="84" height="126" rx="9" fill="#161D26" />
                  <rect x="58" y="30" width="72" height="110" rx="4" fill="#FFFFFF" />
                  {/* Layer 1: Header */}
                  <rect x="62" y="35" width="64" height="10" rx="1.5" fill="#F1F5F9" />
                  <rect x="65" y="38" width="28" height="4" rx="1" fill="#161D26" />
                  <rect x="108" y="37" width="15" height="6" rx="1.5" fill="#FF9900" />
                  {/* Layer 2: Headline */}
                  <text x="64" y="61" fill="#161D26" fontSize="7.5" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Build with AWS
                  </text>
                  <text x="64" y="71" fill="#161D26" fontSize="7.5" fontWeight="700" fontFamily="system-ui, sans-serif">
                    at {siteConfig.institutionShort}.
                  </text>
                  <rect x="64" y="77" width="54" height="4" rx="1" fill="#94A3B8" />
                  <rect x="64" y="84" width="44" height="4" rx="1" fill="#CBD5E1" />
                  {/* Layer 3: Register CTA */}
                  <rect x="64" y="96" width="42" height="14" rx="2.5" fill="#FF9900" />
                  <text x="85" y="105.5" textAnchor="middle" fill="#161D26" fontSize="6.5" fontWeight="700" fontFamily="system-ui, sans-serif">
                    Register
                  </text>
                </svg>
              )}
            </div>

            <h3 className="text-base font-bold text-[#161D26] mb-1">
              {frame.caption}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {frame.detail}
            </p>
          </div>
        );
      })}
    </div>
  );
}
