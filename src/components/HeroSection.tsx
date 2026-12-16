import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { getRegisterLinkState } from '../lib/registerLink';

const OBJECTIVES = [
  {
    title: 'Get hands-on',
    description: 'Learn cloud fundamentals in guided labs.',
  },
  {
    title: 'Solve real problems',
    description: 'Turn a campus or community problem into a working prototype.',
  },
  {
    title: 'Build with a team',
    description: 'Collaborate with peers across departments.',
  },
];

export function HeroSection() {
  const register = getRegisterLinkState();

  const statusNote =
    siteConfig.registrationStatus === 'closed'
      ? 'Registration for this round is closed.'
      : register.isOpen
        ? 'Opens the official Google Form.'
        : 'Registration link coming soon.';

  return (
    <section className="w-full bg-white pt-7 pb-12 sm:pt-12 sm:pb-16 border-b border-slate-200">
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
              className="text-[36px] sm:text-[48px] lg:text-[54px] font-bold tracking-tight text-[#161D26] leading-[1.08] mb-3.5 sm:mb-4"
              style={{ textWrap: 'balance' }}
            >
              Build with AWS at RIT.
            </h1>

            <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-[54ch] mb-5 sm:mb-6">
              Learn cloud by building with other students. Beginners welcome.
            </p>

            <div className="mb-6 sm:mb-7">
              <h2 className="text-xs font-semibold tracking-wide text-slate-600 mb-2.5">
                What we’re here to do
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {OBJECTIVES.map((item) => (
                  <li
                    key={item.title}
                    className="rounded-lg border border-slate-200/90 bg-slate-50/90 shadow-[0_1px_2px_rgba(22,29,38,0.04)] px-3.5 py-3"
                  >
                    <h3 className="text-sm font-bold text-[#161D26] mb-1">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-snug">
                      {item.description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {register.isOpen && register.href ? (
                <a
                  href={register.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-base font-bold whitespace-nowrap shrink-0 btn-interactive"
                >
                  <span>{register.label}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <span className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-md border border-slate-300 bg-slate-100 text-slate-600 text-base font-semibold whitespace-nowrap shrink-0">
                  {register.label}
                </span>
              )}
            </div>

            <p className="mt-3.5 text-xs sm:text-sm text-slate-500">
              {statusNote}
            </p>
          </div>

          {/* Navy hero illustration without duplicate club heading, extra logos, or student-led tag */}
          <div className="lg:col-span-5 hidden sm:block">
            <div className="rounded-lg border border-slate-800/80 bg-[#161D26] p-5 sm:p-6 shadow-[0_16px_36px_-14px_rgba(22,29,38,0.32)]">
              <svg
                viewBox="0 0 380 216"
                className="w-full h-auto block"
                role="img"
                aria-label="Illustration showing RIT students joining beginner-friendly workshops and collaborating on campus projects"
              >
                <rect x="0" y="0" width="380" height="216" fill="#161D26" />
                <line x1="16" y1="42" x2="364" y2="42" stroke="#263140" strokeWidth="1" />
                <line x1="16" y1="108" x2="364" y2="108" stroke="#263140" strokeWidth="1" />
                <line x1="16" y1="174" x2="364" y2="174" stroke="#263140" strokeWidth="1" />

                <rect x="16" y="24" width="106" height="62" rx="8" fill="#222D3A" stroke="#39495D" strokeWidth="1.5" />
                <text x="30" y="50" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Builders
                </text>
                <text x="30" y="68" fill="#CBD5E1" fontSize="10.5" fontFamily="system-ui, sans-serif">
                  RIT students
                </text>

                <path d="M 122 55 L 158 55" stroke="#FF9900" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="140" cy="55" r="3.5" fill="#FF9900" />

                <rect x="158" y="24" width="114" height="62" rx="8" fill="#222D3A" stroke="#FF9900" strokeWidth="1.5" />
                <text x="172" y="50" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Workshops
                </text>
                <text x="172" y="68" fill="#FF9900" fontSize="10.5" fontFamily="system-ui, sans-serif">
                  Beginner-friendly
                </text>

                <path d="M 272 55 L 298 55 L 298 128" fill="none" stroke="#FF9900" strokeWidth="2" />
                <circle cx="298" cy="91" r="3.5" fill="#FF9900" />

                <rect x="192" y="128" width="172" height="64" rx="8" fill="#222D3A" stroke="#39495D" strokeWidth="1.5" />
                <text x="208" y="154" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">
                  Campus Projects
                </text>
                <text x="208" y="172" fill="#CBD5E1" fontSize="10.5" fontFamily="system-ui, sans-serif">
                  Sites, labs &amp; outreach
                </text>

                <rect x="16" y="134" width="154" height="54" rx="8" fill="#1B2430" stroke="#2D3A4B" strokeWidth="1" />
                <text x="30" y="157" fill="#E2E8F0" fontSize="11" fontWeight="600" fontFamily="system-ui, sans-serif">
                  No experience needed
                </text>
                <text x="30" y="174" fill="#94A3B8" fontSize="10.5" fontFamily="system-ui, sans-serif">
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
