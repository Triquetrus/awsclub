import React from 'react';
import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';

interface HeroSectionProps {
  onNavigateApply?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function HeroSection({ onNavigateApply }: HeroSectionProps) {
  const statusNote =
    siteConfig.registrationStatus === 'closed'
      ? 'Registration for this round is closed.'
      : siteConfig.registrationStatus === 'coming_soon' || !siteConfig.formResponderUrl
        ? 'Registration link opens via Google Forms once finalized.'
        : 'Opens the official Google Form.';

  return (
    <section className="w-full bg-white pt-7 pb-12 sm:pt-14 sm:pb-20 border-b border-slate-200">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs sm:text-sm font-medium text-slate-600 mb-3 sm:mb-4">
              <span>Student-led at {siteConfig.institutionShort}</span>
              <span aria-hidden="true" className="mx-2 text-slate-400">·</span>
              <span>{siteConfig.recruitmentRound}</span>
              {siteConfig.deadlineIst ? (
                <>
                  <span aria-hidden="true" className="mx-2 text-slate-400">·</span>
                  <span>Closes {siteConfig.deadlineIst}</span>
                </>
              ) : null}
            </p>

            <h1
              className="text-[36px] sm:text-[48px] lg:text-[56px] font-bold tracking-tight text-[#161D26] leading-[1.08] mb-4 sm:mb-5"
              style={{ textWrap: 'balance' }}
            >
              Build with AWS at RIT.
            </h1>

            <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-[54ch] mb-6 sm:mb-8">
              Learn cloud by building with other students. Beginners welcome.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="/apply"
                onClick={onNavigateApply}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-base font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Register</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href="#demo"
                className="inline-flex items-center justify-center min-h-[46px] px-4 py-3 text-sm font-semibold text-[#161D26] hover:text-slate-700 underline underline-offset-4 decoration-slate-300 hover:decoration-[#161D26] whitespace-nowrap shrink-0 transition-colors"
              >
                See how this page loaded
              </a>
            </div>

            <p className="mt-4 text-xs sm:text-sm text-slate-500">
              {statusNote}
            </p>
          </div>

          {/* Editorial campus builder architecture diagram (desktop/tablet accent) */}
          <div className="lg:col-span-5 hidden sm:block">
            <div className="rounded-lg border border-slate-200 bg-[#161D26] p-6 sm:p-7 text-white">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
                <span
                  className="text-[11px] tracking-wide text-slate-300"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {siteConfig.institutionFull}
                </span>
                <span
                  className="text-[11px] font-medium text-[#FF9900]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  /apply
                </span>
              </div>

              <svg
                viewBox="0 0 380 210"
                className="w-full h-auto"
                role="img"
                aria-label="Diagram showing students collaborating on campus sites, workshops, and outreach"
              >
                <rect x="0" y="0" width="380" height="210" fill="#161D26" />
                {/* Subtle grid lines */}
                <line x1="20" y1="52" x2="360" y2="52" stroke="#263140" strokeWidth="1" />
                <line x1="20" y1="105" x2="360" y2="105" stroke="#263140" strokeWidth="1" />
                <line x1="20" y1="158" x2="360" y2="158" stroke="#263140" strokeWidth="1" />

                {/* Node 1: Student Builders */}
                <rect x="24" y="34" width="94" height="58" rx="6" fill="#222D3A" stroke="#39495D" strokeWidth="1.5" />
                <text x="36" y="58" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Builders
                </text>
                <text x="36" y="75" fill="#94A3B8" fontSize="10" fontFamily="system-ui, sans-serif">
                  First-year peers
                </text>

                {/* Path 1 -> 2 */}
                <path d="M 118 63 L 154 63" stroke="#FF9900" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="136" cy="63" r="3.5" fill="#FF9900" />

                {/* Node 2: Hands-on Labs */}
                <rect x="154" y="34" width="102" height="58" rx="6" fill="#222D3A" stroke="#FF9900" strokeWidth="1.5" />
                <text x="166" y="58" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Workshops
                </text>
                <text x="166" y="75" fill="#FF9900" fontSize="10" fontFamily="system-ui, sans-serif">
                  Beginner-friendly
                </text>

                {/* Path 2 -> 3 */}
                <path d="M 256 63 L 284 63 L 284 126" stroke="#FF9900" strokeWidth="2" />
                <circle cx="284" cy="95" r="3.5" fill="#FF9900" />

                {/* Node 3: Campus Sites & Events */}
                <rect x="196" y="126" width="160" height="58" rx="6" fill="#222D3A" stroke="#39495D" strokeWidth="1.5" />
                <text x="210" y="150" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Campus Projects
                </text>
                <text x="210" y="167" fill="#94A3B8" fontSize="10" fontFamily="system-ui, sans-serif">
                  Sites, labs &amp; outreach
                </text>

                {/* Bottom mono tag inside SVG */}
                <rect x="24" y="132" width="144" height="46" rx="6" fill="#1B2430" stroke="#2D3A4B" strokeWidth="1" />
                <text x="36" y="152" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
                  NO EXPERIENCE NEEDED
                </text>
                <text x="36" y="168" fill="#94A3B8" fontSize="10" fontFamily="system-ui, sans-serif">
                  Start from zero
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
