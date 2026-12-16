import { siteConfig } from '../config/siteConfig';
import { getRegisterLinkState } from '../lib/registerLink';

export function Header() {
  const register = getRegisterLinkState();

  return (
    <header className="w-full bg-white border-b border-slate-200">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-x-4 sm:gap-x-8 gap-y-2.5">
        {/* Zone 1: Single-line approved brandmark + club identity wordmark */}
        <a
          href="/"
          className="inline-flex items-center gap-2 min-h-[44px] text-[14px] sm:text-base font-bold tracking-tight text-[#161D26] whitespace-nowrap shrink-0 hover:text-[#222D3A] transition-colors"
          aria-label={`${siteConfig.clubName} at ${siteConfig.institutionShort}`}
        >
          <img
            src="/assets/aistudio/aws_94d3bee1.png"
            alt="AWS"
            width={36}
            height={22}
            className="h-[18px] sm:h-[21px] w-auto object-contain shrink-0 translate-y-[1px]"
          />
          <span>Student Builder Group</span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-between sm:justify-center gap-4 sm:gap-6 border-t border-slate-100 sm:border-t-0 pt-1.5 sm:pt-0 text-sm font-medium text-slate-700"
        >
          <a
            href="#about"
            className="inline-flex items-center min-h-[44px] px-1 hover:text-[#161D26] hover:underline underline-offset-4 decoration-[#FF9900] decoration-2 whitespace-nowrap shrink-0 transition-colors"
          >
            About
          </a>
          <a
            href="#demo"
            className="inline-flex items-center min-h-[44px] px-1 hover:text-[#161D26] hover:underline underline-offset-4 decoration-[#FF9900] decoration-2 whitespace-nowrap shrink-0 transition-colors"
          >
            Cloud Demo
          </a>
          <a
            href="#faq"
            className="inline-flex items-center min-h-[44px] px-1 hover:text-[#161D26] hover:underline underline-offset-4 decoration-[#FF9900] decoration-2 whitespace-nowrap shrink-0 transition-colors"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="order-2 sm:order-3 shrink-0">
          {register.isOpen && register.href ? (
            <a
              href={register.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[44px] px-4 sm:px-5 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              {register.label}
            </a>
          ) : (
            <span className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-md border border-slate-300 bg-slate-100 text-slate-600 text-sm font-semibold whitespace-nowrap shrink-0">
              {register.label}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
