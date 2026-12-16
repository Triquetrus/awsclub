import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  DEMO_CHAPTERS,
  DEMO_DURATION_SEC,
  getChapterIndexForTime,
} from '../lib/posterQr';
import { useRevealOnScroll } from '../lib/useRevealOnScroll';
import { StaticQrStory } from './StaticQrStory';

const LazyQrWalkthroughScene = lazy(() => import('./QrWalkthroughScene'));

function probeWebglSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function DemoSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { ref: revealRef, revealClass } = useRevealOnScroll<HTMLDivElement>();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [shouldLoad3d, setShouldLoad3d] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekVersion, setSeekVersion] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!probeWebglSupport()) {
      setWebglUnavailable(true);
    }
  }, []);

  // Lazy-load Three.js only once the demo approaches the viewport or user interacts
  useEffect(() => {
    if (shouldLoad3d || prefersReducedMotion || webglUnavailable) return;
    const node = sectionRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad3d(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad3d(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad3d, prefersReducedMotion, webglUnavailable]);

  // Fallback animation loop for the lightweight SVG scene when WebGL is unavailable (and motion allowed)
  useEffect(() => {
    if (!webglUnavailable || prefersReducedMotion || !isPlaying) return;

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      if (document.hidden) {
        last = now;
        rafId = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= DEMO_DURATION_SEC) {
          setIsPlaying(false);
          return DEMO_DURATION_SEC;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [webglUnavailable, prefersReducedMotion, isPlaying]);

  const activeChapterIndex = getChapterIndexForTime(currentTime);
  const activeChapter = DEMO_CHAPTERS[activeChapterIndex];

  const handlePlay = () => {
    setShouldLoad3d(true);
    if (currentTime >= DEMO_DURATION_SEC - 0.1) {
      setCurrentTime(0);
      setSeekVersion((v) => v + 1);
    }
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleReplay = () => {
    setShouldLoad3d(true);
    setCurrentTime(0);
    setSeekVersion((v) => v + 1);
    setIsPlaying(true);
  };

  const handleSeek = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(DEMO_DURATION_SEC, nextTime));
    setShouldLoad3d(true);
    setIsPlaying(false);
    setCurrentTime(clamped);
    setSeekVersion((v) => v + 1);
  };

  const handleSelectChapter = (chapterIndex: number) => {
    const target = DEMO_CHAPTERS[chapterIndex];
    if (!target) return;
    handleSeek(target.jumpTime);
  };

  return (
    <section
      id="demo"
      ref={sectionRef}
      className="scroll-mt-20 w-full bg-slate-50 py-12 sm:py-16 border-b border-slate-200"
    >
      <div ref={revealRef} className={`mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 ${revealClass}`}>
        <div className="max-w-2xl mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              CLOUD CONCEPT DEMO
            </p>
            <span aria-hidden="true" className="text-slate-400 text-xs">
              ·
            </span>
            <span
              className="text-xs font-medium text-slate-500"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Illustration
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161D26] mb-2">
            From QR code to web page
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            This demo follows the request from the moment you open the poster’s QR link to the moment this site appears on your phone.
          </p>
        </div>

        {prefersReducedMotion ? (
          <div>
            <p
              className="text-xs text-slate-600 mb-4"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Reduced motion enabled — showing three selected stills.
            </p>
            <StaticQrStory
              mode="reduced-motion"
              currentTime={currentTime}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-[0_1px_3px_rgba(22,29,38,0.05)]">
            {/* Matte navy stage matching renderer background (#161D26) so there is never a white flash */}
            <div className="w-full h-[330px] sm:h-[400px] md:h-[460px] lg:h-[520px] bg-[#161D26] relative">
              {webglUnavailable ? (
                <StaticQrStory
                  mode="animated"
                  currentTime={currentTime}
                />
              ) : shouldLoad3d ? (
                <Suspense
                  fallback={<div className="w-full h-full bg-[#161D26]" aria-hidden="true" />}
                >
                  <LazyQrWalkthroughScene
                    currentTime={currentTime}
                    isPlaying={isPlaying}
                    seekVersion={seekVersion}
                    onTimeChange={setCurrentTime}
                    onPlaybackComplete={() => setIsPlaying(false)}
                    onWebglUnavailable={() => setWebglUnavailable(true)}
                  />
                </Suspense>
              ) : (
                <div className="w-full h-full bg-[#161D26]" aria-hidden="true" />
              )}
            </div>

            {/* Captions, playback controls, seek slider & chapters in normal page flow below the stage */}
            <div className="border-t border-slate-200 bg-white p-4 sm:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div
                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 mb-1"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    <span className="font-semibold text-[#161D26] whitespace-nowrap">
                      {activeChapter.label} ({activeChapter.timeRange})
                    </span>
                  </div>
                  <p
                    className="text-base sm:text-lg font-bold text-[#161D26]"
                    aria-live="polite"
                  >
                    {activeChapter.caption}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isPlaying ? (
                    <button
                      type="button"
                      onClick={handlePlay}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#FF9900] hover:bg-[#E68A00] text-[#161D26] text-sm font-bold whitespace-nowrap btn-interactive"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>Play demo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#161D26] hover:bg-[#222D3A] text-white text-sm font-semibold whitespace-nowrap btn-interactive"
                    >
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>Pause</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[#161D26] text-sm font-semibold whitespace-nowrap btn-interactive"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Replay</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-100">
                <div className="flex-1 flex items-center gap-3 min-w-0">
                  <label htmlFor="walkthrough-seek" className="sr-only">
                    Seek demo timeline
                  </label>
                  <input
                    id="walkthrough-seek"
                    type="range"
                    min={0}
                    max={DEMO_DURATION_SEC}
                    step={0.05}
                    value={currentTime}
                    aria-valuetext={`${activeChapter.label}: ${activeChapter.caption}`}
                    onChange={(e) => handleSeek(parseFloat(e.target.value))}
                    className="w-full h-2 accent-[#FF9900] bg-slate-200 rounded-md cursor-pointer"
                  />
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 shrink-0"
                  role="group"
                  aria-label="Demo chapters"
                >
                  {DEMO_CHAPTERS.map((chapter) => {
                    const active = activeChapterIndex === chapter.index;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => handleSelectChapter(chapter.index)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold border whitespace-nowrap btn-interactive ${
                          active
                            ? 'bg-[#161D26] text-white border-[#161D26]'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {chapter.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="mt-5 text-sm sm:text-base text-slate-600 leading-relaxed">
          Explore cloud concepts like this through hands-on projects and workshops at RIT.
        </p>
      </div>
    </section>
  );
}
