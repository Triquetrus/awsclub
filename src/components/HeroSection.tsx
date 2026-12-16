import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { getRegisterLinkState } from '../lib/registerLink';

export function HeroSection() {
  const register = getRegisterLinkState();

  const statusNote =
    siteConfig.registrationStatus === 'closed'
      ? 'Registration for this round is closed.'
      : register.isOpen
        ? 'Opens the official Google Form.'
        : 'Registration link coming soon.';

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
              {register.isOpen && register.href ? (
                <a
                  href={register.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-base font-bold whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>{register.label}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <span className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-md border border-slate-300 bg-slate-100 text-slate-600 text-base font-semibold whitespace-nowrap shrink-0">
                  {register.label}
                </span>
              )}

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

          {/* Editorial campus builder panel with approved navy banner and white brandmark */}
          <div className="lg:col-span-5 hidden sm:block">
            <div className="rounded-lg border border-slate-200 bg-[#161D26] p-6 text-white space-y-5">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/assets/aistudio/aws-white_69ca3422.png"
                    alt="AWS"
                    width={34}
                    height={20}
                    className="h-5 w-auto object-contain shrink-0"
                  />
                  <span
                    className="text-[11px] tracking-wide text-slate-300 truncate"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {siteConfig.institutionFull}
                  </span>
                </div>
                <span
                  className="text-[11px] font-medium text-[#FF9900] shrink-0"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  Student-led
                </span>
              </div>

              <div className="rounded-md overflow-hidden border border-white/10 bg-[#161D26]">
                <img
                  src="/assets/aistudio/club-navy_bf278215.png"
                  alt="AWS Student Builder Group"
                  width={3000}
                  height={750}
                  className="w-full h-auto block"
                />
              </div>

              <svg
                viewBox="0 0 380 190"
                className="w-full h-auto block"
                role="img"
                aria-label="Diagram showing students collaborating on campus sites, workshops, and outreach"
              >
                <rect x="0" y="0" width="380" height="190" fill="#161D26" />
                <line x1="20" y1="45" x2="360" y2="45" stroke="#263140" strokeWidth="1" />
                <line x1="20" y1="95" x2="360" y2="95" stroke="#263140" strokeWidth="1" />
                <line x1="20" y1="145" x2="360" y2="145" stroke="#263140" strokeWidth="1" />

                <rect x="20" y="24" width="98" height="56" rx="6" fill="#222D3A" stroke="#39495D" strokeWidth="1.5" />
                <text x="32" y="48" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Builders
                </text>
                <text x="32" y="65" fill="#94A3B8" fontSize="10" fontFamily="system-ui, sans-serif">
                  First-year peers
                </text>

                <path d="M 118 52 L 154 52" stroke="#FF9900" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="136" cy="52" r="3.5" fill="#FF9900" />

                <rect x="154" y="24" width="104" height="56" rx="6" fill="#222D3A" stroke="#FF9900" strokeWidth="1.5" />
                <text x="166" y="48" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Workshops
                </text>
                <text x="166" y="65" fill="#FF9900" fontSize="10" fontFamily="system-ui, sans-serif">
                  Beginner-friendly
                </text>

                <path d="M 258 52 L 284 52 L 284 114" stroke="#FF9900" strokeWidth="2" />
                <circle cx="284" cy="83" r="3.5" fill="#FF9900" />

                <rect x="196" y="114" width="164" height="56" rx="6" fill="#222D3A" stroke="#39495D" strokeWidth="1.5" />
                <text x="210" y="138" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Campus Projects
                </text>
                <text x="210" y="155" fill="#94A3B8" fontSize="10" fontFamily="system-ui, sans-serif">
                  Sites, labs &amp; outreach
                </text>

                <rect x="20" y="118" width="148" height="48" rx="6" fill="#1B2430" stroke="#2D3A4B" strokeWidth="1" />
                <text x="32" y="139" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
                  NO EXPERIENCE NEEDED
                </text>
                <text x="32" y="155" fill="#94A3B8" fontSize="10" fontFamily="system-ui, sans-serif">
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
