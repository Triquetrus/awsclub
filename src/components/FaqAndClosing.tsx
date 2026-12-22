import { ArrowRight, ChevronDown } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { getRegisterLinkState } from '../lib/registerLink';
import { useRevealOnScroll } from '../lib/useRevealOnScroll';

const PRIMARY_FAQS = [
  {
    q: 'Do I need AWS or cloud experience to join?',
    a: 'No. Beginners are welcome, and no prior AWS experience is required. We start with core fundamentals and learn together through hands-on sessions.',
  },
  {
    q: 'Who is this recruitment round for?',
    a: 'Only second-year RIT students are eligible. All branches are welcome, including non-technical departments.',
  },
  {
    q: 'How are roles and responsibilities assigned?',
    a: 'Roles and responsibilities are assigned based on the interview and each student’s individual contribution.',
  },
  {
    q: 'How does registration work?',
    a: siteConfig.registrationStatus === 'closed' ? 'Registrations for this recruitment round are closed. Thank you to everyone who applied.' : 'Clicking any Register button opens our official Google Form directly. There is no coding test or fee.',
  },
];

const MORE_FAQS = [
  {
    q: 'What happens after I submit the form?',
    a: 'The student recruitment team reviews applications and emails applicants about the next steps.',
  },
];

function parseInstagramContact(url: string | null): { href: string; handle: string } | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const segment = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
    if (!segment) return null;
    const handle = segment.startsWith('@') ? segment : `@${segment}`;
    return { href: parsed.toString(), handle };
  } catch {
    return null;
  }
}

function parseClubEmail(email: string | null): { href: string; address: string } | null {
  if (!email) return null;
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return { href: `mailto:${trimmed}`, address: trimmed };
}

export function FaqAndClosing() {
  const register = getRegisterLinkState();
  const { ref: faqRevealRef, revealClass: faqRevealClass } = useRevealOnScroll<HTMLDivElement>();
  const instagramContact = parseInstagramContact(siteConfig.officialContacts.instagramUrl);
  const emailContact = parseClubEmail(siteConfig.officialContacts.clubEmail);
  const hasOfficialContacts = Boolean(instagramContact || emailContact);

  return (
    <>
      <section
        id="faq"
        className="scroll-mt-20 w-full section-glass-backdrop py-12 sm:py-16 border-b border-slate-200/90"
      >
        <div ref={faqRevealRef} className={`mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 ${faqRevealClass}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-4 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-3">
                  Frequently asked questions
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Straight answers about joining the group at RIT.
                </p>
              </div>

              <div className="surface-card-light p-4">
                <img
                  src="/assets/web/teams.png"
                  alt=""
                  aria-hidden="true"
                  width={960}
                  height={540}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block object-contain"
                />
              </div>

              {siteConfig.verifiedContact ? (
                <div className="surface-card-light p-5">
                  <h3 className="text-sm font-bold text-[#161D26] mb-1.5">
                    Verified organizer contact
                  </h3>
                  <a
                    href={siteConfig.verifiedContact.href}
                    className="text-sm font-medium text-[#161D26] underline decoration-[#FF9900] underline-offset-4 hover:text-slate-700"
                  >
                    {siteConfig.verifiedContact.label}
                  </a>
                </div>
              ) : null}
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="surface-card-light px-5 sm:px-6">
                <dl className="divide-y divide-slate-200/80">
                  {PRIMARY_FAQS.map((item) => (
                    <div key={item.q} className="py-5">
                      <dt className="text-base font-bold text-[#161D26] mb-1.5">
                        {item.q}
                      </dt>
                      <dd className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        {item.a}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <details className="surface-card-light group overflow-hidden">
                <summary className="list-none cursor-pointer select-none px-5 sm:px-6 py-4 min-h-[48px] flex items-center justify-between gap-3 text-sm sm:text-base font-bold text-[#161D26] hover:bg-slate-50/80 btn-interactive">
                  <span>More FAQs</span>
                  <ChevronDown
                    className="w-4 h-4 text-slate-500 transition-transform duration-200 group-open:rotate-180 shrink-0"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-5 sm:px-6 border-t border-slate-200/80">
                  <dl className="divide-y divide-slate-200/80">
                    {MORE_FAQS.map((item) => (
                      <div key={item.q} className="py-4 sm:py-5">
                        <dt className="text-base font-bold text-[#161D26] mb-1.5">
                          {item.q}
                        </dt>
                        <dd className="text-sm sm:text-base text-slate-600 leading-relaxed">
                          {item.a}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* Final Register call-to-action above the footer */}
      <section className="w-full bg-[#161D26] py-12 sm:py-16 text-white">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-medium text-slate-300 mb-2">
              {siteConfig.recruitmentRound}
              <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
              {siteConfig.registrationStatus === 'closed' ? 'Registrations Closed' : 'Registration opens Google Forms'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {siteConfig.registrationStatus === 'closed' ? 'Thank you for your interest in our club!' : 'Ready to learn cloud with other students?'}
            </h2>
          </div>

          <div className="shrink-0">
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
            ) : siteConfig.registrationStatus === 'closed' ? null : (
              <span className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-md border border-slate-600 bg-slate-800 text-slate-300 text-base font-semibold whitespace-nowrap shrink-0">
                {register.label}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Compact solid-navy footer with 3 groups: Club identity, Explore, Contact */}
      <footer className="w-full bg-[#11171E] text-slate-300 pt-8 pb-7 sm:pt-10 sm:pb-8 border-t border-white/10">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 text-xs sm:text-sm">
            {/* Group 1: Club identity */}
            <div className={`${hasOfficialContacts ? 'md:col-span-6' : 'md:col-span-8'} space-y-2.5`}>
              <div className="flex flex-wrap items-center gap-2.5">
                {siteConfig.ritLogoSrc ? (
                  <>
                    <img
                      src={siteConfig.ritLogoSrc}
                      alt={siteConfig.institutionFull}
                      width={720}
                      height={279}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-[18px] w-auto object-contain rounded-[2px] shrink-0"
                    />
                    <span aria-hidden="true" className="h-4 w-px bg-white/20 shrink-0" />
                  </>
                ) : null}
                <img
                  src="/assets/web/aws-white.png"
                  alt="AWS"
                  width={360}
                  height={215}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-[18px] w-auto object-contain shrink-0 translate-y-[1px]"
                />
                <span className="font-semibold text-white">
                  {siteConfig.clubName}
                </span>
              </div>
              <p className="text-slate-400">
                {siteConfig.institutionFull}
              </p>
            </div>

            {/* Group 2: Explore */}
            <div className={`${hasOfficialContacts ? 'md:col-span-3' : 'md:col-span-4'} space-y-2`}>
              <h3 className="text-xs font-semibold text-slate-400">
                Explore
              </h3>
              <ul className="flex flex-wrap md:flex-col gap-x-5 gap-y-1">
                <li>
                  <a
                    href="#about"
                    className="inline-flex items-center min-h-[36px] text-slate-200 hover:text-white transition-colors"
                  >
                    About
                  </a>
                </li>
                <li>
                  <a
                    href="#demo"
                    className="inline-flex items-center min-h-[36px] text-slate-200 hover:text-white transition-colors"
                  >
                    Cloud Demo
                  </a>
                </li>
                <li>
                  <a
                    href="#faq"
                    className="inline-flex items-center min-h-[36px] text-slate-200 hover:text-white transition-colors"
                  >
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            {/* Group 3: Contact */}
            {hasOfficialContacts ? (
              <div className="md:col-span-3 space-y-2">
                <h3 className="text-xs font-semibold text-slate-400">
                  Contact
                </h3>
                <ul className="space-y-1">
                  {emailContact ? (
                    <li>
                      <a
                        href={emailContact.href}
                        className="inline-flex items-center min-h-[36px] text-slate-200 hover:text-white underline decoration-[#FF9900]/70 underline-offset-4 transition-colors"
                      >
                        Email: {emailContact.address}
                      </a>
                    </li>
                  ) : null}
                  {instagramContact ? (
                    <li>
                      <a
                        href={instagramContact.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center min-h-[36px] text-slate-200 hover:text-white underline decoration-[#FF9900]/70 underline-offset-4 transition-colors"
                      >
                        Instagram: {instagramContact.handle}
                      </a>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="mt-7 pt-5 border-t border-white/10">
            <p className="text-xs text-slate-500">
              Website by Triquetrus
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
