import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { siteConfig, type RegistrationStatus } from '../config/siteConfig';
import { resolveApplyAction } from '../lib/applyRedirect';

interface ApplyPageProps {
  onBackHome: (e?: React.MouseEvent<HTMLAnchorElement>) => void;
}

type PreviewMode = 'live' | 'open' | 'closed' | 'missing' | 'invalid';

const PREVIEW_TEST_CASES: Record<
  Exclude<PreviewMode, 'live'>,
  { label: string; status: RegistrationStatus; url: string | null }
> = {
  open: {
    label: 'Open (valid responder URL)',
    status: 'open',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeSampleResponderTestFormUrl/viewform',
  },
  closed: {
    label: 'Closed',
    status: 'closed',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeSampleResponderTestFormUrl/viewform',
  },
  missing: {
    label: 'Missing URL',
    status: 'open',
    url: null,
  },
  invalid: {
    label: 'Invalid (/edit or bad host)',
    status: 'open',
    url: 'https://docs.google.com/forms/d/1SampleEditUrlShouldBeRejected/edit',
  },
};

export function ApplyPage({ onBackHome }: ApplyPageProps) {
  const [previewMode, setPreviewMode] = useState<PreviewMode>('live');

  const resolution = useMemo(() => {
    if (previewMode === 'live') {
      return resolveApplyAction(siteConfig);
    }
    const testCase = PREVIEW_TEST_CASES[previewMode];
    return resolveApplyAction(siteConfig, { status: testCase.status, url: testCase.url });
  }, [previewMode]);

  // Only auto-redirect in live mode when not explicitly inspecting /apply?preview=1
  useEffect(() => {
    const isPreviewInspect = new URLSearchParams(window.location.search).get('preview') === '1';
    if (!isPreviewInspect && previewMode === 'live' && resolution.kind === 'redirect') {
      window.location.replace(resolution.location);
    }
  }, [previewMode, resolution]);

  return (
    <main className="min-h-[calc(100vh-140px)] bg-slate-50 py-12 sm:py-20">
      <div className="mx-auto max-w-[640px] px-4 sm:px-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
            <span
              className="text-xs font-medium text-slate-500"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              /apply · {siteConfig.institutionShort} Recruitment
            </span>
            <span
              className="text-xs font-semibold text-[#161D26]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              HTTP {resolution.statusCode} · {resolution.cacheControl}
            </span>
          </div>

          {resolution.kind === 'redirect' ? (
            <>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-3">
                Opening Google Forms
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mb-6">
                {resolution.message}
              </p>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 mb-6">
                <p
                  className="text-xs text-slate-500 mb-1"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  Validated responder target (302 Location):
                </p>
                <p
                  className="text-xs sm:text-sm text-[#161D26] break-all"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {resolution.location}
                </p>
              </div>
              {previewMode === 'live' ? (
                <a
                  href={resolution.location}
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-sm font-bold transition-colors"
                >
                  <span>Continue to Google Form</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-sm text-slate-600">
                  Preview check: in production, <code className="font-mono">/apply</code> responds with{' '}
                  <code className="font-mono">302 Found</code> and{' '}
                  <code className="font-mono">Cache-Control: no-store</code> to this responder URL.
                </p>
              )}
            </>
          ) : (
            <>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-3">
                {resolution.headline}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mb-6">
                {resolution.message}
              </p>
            </>
          )}

          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <a
              href="/"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#161D26] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to event page</span>
            </a>
          </div>
        </div>

        {/* Organizer state check tool in preview when live URL is not yet configured */}
        <section
          aria-label="Preview /apply state tester"
          className="mt-6 rounded-lg border border-slate-200 bg-white p-5"
        >
          <p className="text-xs font-bold text-[#161D26] mb-1">
            Preview check: /apply configuration states
          </p>
          <p className="text-xs text-slate-600 mb-3">
            Exercise how <code className="font-mono">/apply</code> behaves for each config state. Production server redirects (HTTP 302) execute on Cloudflare Worker or Vercel after deployment.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode('live')}
              className={`min-h-[44px] px-3.5 py-2 rounded-md text-xs font-semibold border ${
                previewMode === 'live'
                  ? 'bg-[#161D26] text-white border-[#161D26]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Current config
            </button>
            {(Object.keys(PREVIEW_TEST_CASES) as Array<Exclude<PreviewMode, 'live'>>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setPreviewMode(key)}
                className={`min-h-[44px] px-3.5 py-2 rounded-md text-xs font-semibold border ${
                  previewMode === key
                    ? 'bg-[#161D26] text-white border-[#161D26]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {PREVIEW_TEST_CASES[key].label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
