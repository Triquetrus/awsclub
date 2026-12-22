import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { getRegisterLinkState } from '../lib/registerLink';

const NAV_ITEMS = [
  { href: '#about', label: 'About' },
  { href: '#demo', label: 'Cloud Demo' },
  { href: '#faq', label: 'FAQ' },
];

export function Header() {
  const register = getRegisterLinkState();
  const [ritLogoFailed, setRitLogoFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-white/95 supports-[backdrop-filter]:bg-white/85 supports-[backdrop-filter]:backdrop-blur-md border-b border-slate-200/90 ${
        scrolled ? 'shadow-[0_4px_16px_-4px_rgba(22,29,38,0.08)]' : 'shadow-none'
      }`}
    >
      <div className="mx-auto max-w-[1160px] px-3 sm:px-6 lg:px-8 h-[60px] sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Left-aligned combined brand group: RIT mark | AWS Student Builder Group */}
        <a
          href="/"
          className="inline-flex items-center gap-1.5 sm:gap-2.5 min-h-[44px] min-w-0 text-[#161D26] hover:text-[#222D3A] whitespace-nowrap"
          aria-label={`${siteConfig.clubName} at ${siteConfig.institutionFull}`}
        >
          {siteConfig.ritLogoSrc && !ritLogoFailed ? (
            <img
              src={siteConfig.ritLogoSrc}
              alt={siteConfig.institutionFull}
              width={720}
              height={279}
              referrerPolicy="no-referrer"
              onError={() => setRitLogoFailed(true)}
              className="h-[16px] sm:h-[21px] w-auto object-contain rounded-[2px] border border-slate-200/80 shrink-0"
            />
          ) : (
            <span className="text-[11px] sm:text-xs font-semibold text-slate-700 truncate max-w-[110px] sm:max-w-[240px]">
              {siteConfig.institutionFull}
            </span>
          )}

          <span
            aria-hidden="true"
            className="inline-block h-4 sm:h-5 w-px bg-slate-300/80 shrink-0"
          />

          <span className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
            <img
              src="/assets/web/aws-dark.png"
              alt="AWS"
              width={360}
              height={215}
              referrerPolicy="no-referrer"
              className="h-[16px] sm:h-[21px] w-auto object-contain shrink-0 translate-y-[1px]"
            />
            <span className="text-[11.5px] sm:text-[15px] font-bold tracking-tight leading-none">
              Student Builder Group
            </span>
          </span>
        </a>

        {/* Desktop navigation + Primary Register CTA + Mobile toggle */}
        <div className="flex items-center gap-1 sm:gap-6 shrink-0">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center min-h-[44px] px-1 hover:text-[#161D26] hover:underline underline-offset-4 decoration-[#FF9900] decoration-2 whitespace-nowrap shrink-0 btn-interactive"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center min-w-[40px] min-h-[44px] px-2 rounded-md text-[#161D26] hover:bg-slate-100 border border-transparent hover:border-slate-200 btn-interactive"
          >
            {menuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          {register.isOpen && register.href ? (
            <a
              href={register.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[44px] px-3 sm:px-5 py-2 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-[13px] sm:text-sm font-bold whitespace-nowrap shrink-0 btn-interactive"
            >
              {register.label}
            </a>
          ) : siteConfig.registrationStatus === 'closed' ? null : (
            <span className="inline-flex items-center justify-center min-h-[44px] px-3 sm:px-4 py-2 rounded-md border border-slate-300 bg-slate-100 text-slate-600 text-[13px] sm:text-sm font-semibold whitespace-nowrap shrink-0">
              {register.label}
            </span>
          )}
        </div>
      </div>

      {/* Collapsible mobile navigation drawer (no duplicate Register link) */}
      {menuOpen ? (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-2"
        >
          <ul className="flex flex-col divide-y divide-slate-100">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-[44px] py-2 text-sm font-semibold text-[#161D26] hover:text-[#E68A00] btn-interactive"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
