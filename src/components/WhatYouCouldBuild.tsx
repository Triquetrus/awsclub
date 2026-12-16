import React from 'react';
import { useRevealOnScroll } from '../lib/useRevealOnScroll';

interface ExampleItem {
  number: string;
  title: string;
  description: string;
  illustration: React.ReactNode;
}

const EXAMPLES: ExampleItem[] = [
  {
    number: '01.',
    title: 'Deploy a campus event site',
    description:
      'Put together a clean registration or schedule page for an RIT technical session and ship it live.',
    illustration: (
      <svg viewBox="0 0 280 120" className="w-full h-28" aria-hidden="true">
        <rect x="12" y="12" width="256" height="96" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="12" y="12" width="256" height="22" rx="6" fill="#161D26" />
        <circle cx="28" cy="23" r="3" fill="#FF9900" />
        <rect x="40" y="20" width="92" height="6" rx="2" fill="#475569" />
        <rect x="28" y="48" width="128" height="10" rx="2" fill="#161D26" />
        <rect x="28" y="66" width="104" height="6" rx="2" fill="#94A3B8" />
        <rect x="28" y="82" width="64" height="14" rx="3" fill="#FF9900" />
        <rect x="180" y="48" width="70" height="46" rx="4" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M 194 78 L 210 62 L 222 72 L 236 58" fill="none" stroke="#161D26" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    number: '02.',
    title: 'Help run a beginner cloud workshop',
    description:
      'Test step-by-step lab guides ahead of time and help fellow students through hands-on sessions.',
    illustration: (
      <svg viewBox="0 0 280 120" className="w-full h-28" aria-hidden="true">
        <rect x="12" y="12" width="256" height="96" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* Step cards */}
        <rect x="26" y="28" width="66" height="64" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="34" y="38" width="22" height="6" rx="2" fill="#FF9900" />
        <rect x="34" y="52" width="48" height="6" rx="2" fill="#161D26" />
        <rect x="34" y="64" width="38" height="6" rx="2" fill="#94A3B8" />

        <path d="M 94 60 L 106 60" stroke="#FF9900" strokeWidth="2" />

        <rect x="108" y="28" width="66" height="64" rx="4" fill="#FFFFFF" stroke="#161D26" strokeWidth="1.5" />
        <rect x="116" y="38" width="22" height="6" rx="2" fill="#FF9900" />
        <rect x="116" y="52" width="48" height="6" rx="2" fill="#161D26" />
        <rect x="116" y="64" width="42" height="6" rx="2" fill="#94A3B8" />

        <path d="M 176 60 L 188 60" stroke="#FF9900" strokeWidth="2" />

        <rect x="190" y="28" width="64" height="64" rx="4" fill="#161D26" />
        <rect x="198" y="38" width="24" height="6" rx="2" fill="#FF9900" />
        <rect x="198" y="52" width="46" height="6" rx="2" fill="#FFFFFF" />
        <rect x="198" y="64" width="36" height="6" rx="2" fill="#94A3B8" />
      </svg>
    ),
  },
  {
    number: '03.',
    title: 'Design or publicize a campus event',
    description:
      'Create clear posters, session visuals, and campus outreach so students know where and when to join.',
    illustration: (
      <svg viewBox="0 0 280 120" className="w-full h-28" aria-hidden="true">
        <rect x="12" y="12" width="256" height="96" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* Poster card */}
        <rect x="32" y="22" width="78" height="76" rx="4" fill="#161D26" />
        <rect x="42" y="32" width="58" height="8" rx="2" fill="#FF9900" />
        <rect x="42" y="46" width="46" height="5" rx="2" fill="#CBD5E1" />
        <rect x="42" y="56" width="52" height="5" rx="2" fill="#94A3B8" />
        <rect x="42" y="70" width="22" height="20" rx="2" fill="#FFFFFF" />
        <rect x="46" y="74" width="6" height="6" fill="#161D26" />
        <rect x="54" y="80" width="6" height="6" fill="#161D26" />

        {/* Outreach wave lines */}
        <path d="M 132 60 L 238 60" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="152" cy="60" r="10" fill="#FFFFFF" stroke="#FF9900" strokeWidth="2" />
        <circle cx="195" cy="46" r="10" fill="#FFFFFF" stroke="#161D26" strokeWidth="2" />
        <circle cx="234" cy="72" r="10" fill="#FF9900" />
      </svg>
    ),
  },
];

export function WhatYouCouldBuild() {
  const { ref, revealClass } = useRevealOnScroll<HTMLDivElement>();

  return (
    <section
      id="about"
      className="scroll-mt-20 w-full bg-white py-12 sm:py-16 border-b border-slate-200"
    >
      <div ref={ref} className={`mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 ${revealClass}`}>
        <div className="flex items-start gap-4 max-w-2xl mb-8 sm:mb-10">
          <img
            src="/assets/web/builder-blue.png"
            alt=""
            aria-hidden="true"
            width={192}
            height={192}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 mt-0.5"
          />
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-2">
              What you could build
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Examples of student-led work in the group—meant to show how you can contribute, not fixed project commitments.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {EXAMPLES.map((item) => (
            <article
              key={item.number}
              className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(22,29,38,0.03)]"
            >
              <div className="mb-5">{item.illustration}</div>
              <h3 className="text-lg font-bold text-[#161D26] mb-2">
                <span
                  className="text-[#FF9900] mr-2 font-semibold"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {item.number}
                </span>
                {item.title}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
