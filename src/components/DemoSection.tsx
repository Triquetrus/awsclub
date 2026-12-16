import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { getRegisterLinkState } from '../lib/registerLink';
import { StaticQrStory } from './StaticQrStory';

const LazyQrWalkthroughScene = lazy(() => import('./QrWalkthroughScene'));
const DEMO_DURATION = 13.5;

const STEPS = [
  {
    index: 0,
    label: 'Step 1 (0–3s)',
    time: 1.8,
    caption: 'The QR contains a link.',
  },
  {
    index: 1,
    label: 'Step 2 (3–7s)',
    time: 4.8,
    caption: 'Your browser asks the cloud for the page.',
  },
  {
    index: 2,
    label: 'Step 3 (7–12s)',
    time: 11.2,
    caption: 'The page opens on your phone.',
  },
];

function getStepIndexForTime(t: number): number {
  if (t < 3.0) return 0;
  if (t < 7.0) return 1;
  return 2;
}

export function DemoSection() {
  const register = getRegisterLinkState();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | 'static'>('3d');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const showStaticFallback = prefersReducedMotion || webglUnavailable || viewMode === 'static';
  const activeStepIndex = getStepIndexForTime(currentTime);
  const activeStep = STEPS[activeStepIndex];

  const handlePlay = () => {
    if (currentTime >= DEMO_DURATION - 0.1) {
      setCurrentTime(0);
    }
    setViewMode('3d');
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleReplay = () => {
    setViewMode('3d');
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleSelectStep = (stepTime: number) => {
    setIsPlaying(false);
    setCurrentTime(stepTime);
  };

  return (
    <section id="demo" className="w-full bg-slate-50 py-12 sm:py-16 border-b border-slate-200">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-slate-600 mb-1.5">
              Built by students at RIT
              <span aria-hidden="true" className="mx-2 text-slate-400">·</span>
              Illustration
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-2">
              You just did this.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              An illustrative walkthrough of how scanning a campus poster opens this exact recruitment page.
            </p>
          </div>

          {!prefersReducedMotion && !webglUnavailable && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setViewMode(viewMode === '3d' ? 'static' : '3d');
                }}
                className="min-h-[44px] px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs sm:text-sm font-semibold text-[#161D26] whitespace-nowrap transition-colors"
              >
                {viewMode === '3d' ? 'Show static frames' : 'Show 3D view'}
              </button>
            </div>
          )}
        </div>

        {/* Demo Viewport or Accessible Static 3-Frame Version */}
        {showStaticFallback ? (
          <div>
            {(prefersReducedMotion || webglUnavailable) && (
              <p className="text-xs text-slate-600 mb-4" style={{ fontFamily: 'var(--font-mono)' }}>
                {prefersReducedMotion
                  ? 'Reduced motion preference detected — showing static three-frame sequence.'
                  : '3D view unavailable on this browser — showing static three-frame sequence.'}
              </p>
            )}
            <StaticQrStory
              activeStep={activeStepIndex}
              onSelectStep={(idx) => handleSelectStep(STEPS[idx].time)}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            {/* Reserved aspect container so layout never shifts */}
            <div className="w-full aspect-[4/3] sm:aspect-[16/9] min-h-[280px] max-h-[520px] bg-[#F4F6F9]">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center p-6 text-sm text-slate-600">
                    Loading 3D scene…
                  </div>
                }
              >
                <LazyQrWalkthroughScene
                  currentTime={currentTime}
                  isPlaying={isPlaying}
                  onTimeChange={setCurrentTime}
                  onPlaybackComplete={() => setIsPlaying(false)}
                  onWebglUnavailable={() => {
                    setIsPlaying(false);
                    setWebglUnavailable(true);
                  }}
                />
              </Suspense>
            </div>

            {/* HTML Controls & Readable Caption (Outside the canvas, zero overlap) */}
            <div className="border-t border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-1" style={{ fontFamily: 'var(--font-mono)' }}>
                    <span className="whitespace-nowrap">Illustration</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">{activeStep.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums whitespace-nowrap">
                      {currentTime.toFixed(1)}s / {DEMO_DURATION.toFixed(1)}s
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-bold text-[#161D26]" aria-live="polite">
                    {activeStep.caption}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isPlaying ? (
                    <button
                      type="button"
                      onClick={handlePlay}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#161D26] hover:bg-[#222D3A] text-white text-sm font-semibold whitespace-nowrap transition-colors"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>Play</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#161D26] hover:bg-[#222D3A] text-white text-sm font-semibold whitespace-nowrap transition-colors"
                    >
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>Pause</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[#161D26] text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Replay</span>
                  </button>

                  <div className="flex items-center gap-1.5" role="group" aria-label="Walkthrough steps">
                    {STEPS.map((step) => {
                      const active = activeStepIndex === step.index;
                      return (
                        <button
                          key={step.index}
                          type="button"
                          onClick={() => handleSelectStep(step.time)}
                          aria-pressed={active}
                          className={`min-h-[44px] px-3 py-2 rounded-md text-xs sm:text-sm font-semibold border whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#FF9900] text-[#161D26] border-[#FF9900]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          Step {step.index + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Separate educational note & post-demo Register CTA */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-slate-600 space-y-1">
            <p>
              <strong className="font-semibold text-[#161D26]">Note:</strong> This illustration uses a generic “Cloud host” and a non-scannable sample QR.
            </p>
            <p>
              AWS example: CloudFront can deliver content from a cache or fetch it from S3.
            </p>
          </div>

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
        </div>
      </div>
    </section>
  );
}
