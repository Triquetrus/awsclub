import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { getRegisterLinkState } from '../lib/registerLink';

const FAQS = [
  {
    q: 'Do I need AWS or cloud experience to join?',
    a: 'No. Beginners are welcome, and no prior AWS experience is required. We start with core fundamentals and learn together through hands-on sessions.',
  },
  {
    q: 'Who is this recruitment round for?',
    a: `This round is open to students at ${siteConfig.institutionFull} (${siteConfig.institutionShort}), with a focus on first-year students looking to learn and build with peers.`,
  },
  {
    q: 'How does registration work?',
    a: 'Clicking any Register button opens our official Google Form directly. There is no coding test or fee.',
  },
  {
    q: 'What happens after I submit the form?',
    a: 'The student recruitment team at RIT reviews submissions and emails applicants with next steps.',
  },
];

export function FaqAndClosing() {
  const register = getRegisterLinkState();

  return (
    <>
      <section id="faq" className="w-full bg-white py-12 sm:py-16 border-b border-slate-200">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-4 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-3">
                  Frequently asked questions
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Straight answers about joining the student-led group at RIT.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <img
                  src="/assets/aistudio/teams_20ded412.png"
                  alt=""
                  aria-hidden="true"
                  width={688}
                  height={387}
                  className="w-full h-auto block object-contain"
                />
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-sm font-bold text-[#161D26] mb-1.5">
                  Verified organizer contact
                </h3>
                {siteConfig.verifiedContact ? (
                  <a
                    href={siteConfig.verifiedContact.href}
                    className="text-sm font-medium text-[#161D26] underline decoration-[#FF9900] underline-offset-4 hover:text-slate-700"
                  >
                    {siteConfig.verifiedContact.label}
                  </a>
                ) : (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Official student organizer contact details will be listed here once verified.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-8">
              <dl className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {FAQS.map((item) => (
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
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="w-full bg-[#161D26] py-12 sm:py-16 text-white">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-medium text-slate-300 mb-2">
              Student-led at {siteConfig.institutionShort}
              <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
              Registration opens Google Forms
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Ready to learn cloud with other students?
            </h2>
          </div>

          <div className="shrink-0">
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
              <span className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-md border border-slate-600 bg-slate-800 text-slate-300 text-base font-semibold whitespace-nowrap shrink-0">
                {register.label}
              </span>
            )}
          </div>
        </div>
      </section>

      <footer className="w-full bg-[#11171E] text-slate-300 py-8 border-t border-white/10">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src="/assets/aistudio/aws-white_69ca3422.png"
              alt="AWS"
              width={30}
              height={18}
              className="h-[18px] w-auto object-contain shrink-0 translate-y-[1px]"
            />
            <span className="font-semibold text-white">Student Builder Group</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Student-led at {siteConfig.institutionFull} ({siteConfig.institutionShort})</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a href="#about" className="inline-flex items-center min-h-[44px] hover:text-white transition-colors">
              About
            </a>
            <a href="#demo" className="inline-flex items-center min-h-[44px] hover:text-white transition-colors">
              3D Demo
            </a>
            <a href="#faq" className="inline-flex items-center min-h-[44px] hover:text-white transition-colors">
              FAQ
            </a>
            {register.isOpen && register.href ? (
              <a
                href={register.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[44px] font-semibold text-[#FF9900] hover:underline underline-offset-4"
              >
                {register.label}
              </a>
            ) : (
              <span className="inline-flex items-center min-h-[44px] font-semibold text-slate-400">
                {register.label}
              </span>
            )}
          </div>
        </div>
      </footer>
    </>
  );
}
